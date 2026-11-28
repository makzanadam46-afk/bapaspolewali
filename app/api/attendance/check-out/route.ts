import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyGeofence } from "@/lib/geofence";
import { determineCheckOutStatus } from "@/lib/utils";
import { saveBase64Image } from "@/lib/storage";
import { BAPAS_LOCATIONS, getOfficeById } from "@/lib/offices";

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json(
        { error: "Silakan login terlebih dahulu" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { latitude, longitude, photo, locationType = "POLEWALI", dutyNotes } = body;

    if (latitude === undefined || longitude === undefined) {
      return NextResponse.json(
        { error: "Koordinat lokasi GPS tidak terdeteksi" },
        { status: 400 }
      );
    }

    if (!photo) {
      return NextResponse.json(
        { error: "Foto selfie presensi pulang wajib diambil" },
        { status: 400 }
      );
    }

    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    // Cek apakah user sudah absen masuk
    const existingAttendance = await prisma.attendance.findFirst({
      where: {
        userId: session.user.id,
        date: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
    });

    if (!existingAttendance || !existingAttendance.timeIn) {
      return NextResponse.json(
        { error: "Anda belum melakukan absen masuk hari ini. Silakan absen masuk terlebih dahulu." },
        { status: 400 }
      );
    }

    if (existingAttendance.timeOut) {
      return NextResponse.json(
        { error: "Anda sudah melakukan absen pulang untuk hari ini." },
        { status: 400 }
      );
    }

    let finalStatus = existingAttendance.status;
    let distanceRecorded = 0;

    // KASUS 1: DINAS LUAR / LITMAS / LAPANGAN
    if (
      locationType === "DINAS_LUAR" ||
      dutyNotes ||
      existingAttendance.status.includes("DINAS LUAR")
    ) {
      const taskReason = dutyNotes
        ? `Dinas Luar / Litmas: ${dutyNotes}`
        : "Tugas Luar Kantor / Litmas saat Jam Pulang";

      if (!existingAttendance.status.includes("DINAS LUAR")) {
        finalStatus = `${existingAttendance.status} (DINAS LUAR)`;
      }

      // Izin otomatis jika belum tercatat di leaveRequest
      const existingLeave = await prisma.leaveRequest.findFirst({
        where: {
          userId: session.user.id,
          startDate: { lte: todayEnd },
          endDate: { gte: todayStart },
        },
      });

      if (!existingLeave) {
        await prisma.leaveRequest.create({
          data: {
            userId: session.user.id,
            type: "DINAS_LUAR",
            startDate: todayStart,
            endDate: todayEnd,
            reason: taskReason,
            status: "APPROVED",
            approvedBy: "SISTEM (OTOMATIS)",
          },
        });
      }
    } else {
      // KASUS 2: ABSEN DI KANTOR INDUK ATAU POS BAPAS (MAMUJU / PASANGKAYU / MAMASA)
      const selectedOffice = getOfficeById(locationType) || BAPAS_LOCATIONS[0];

      let officeLat = selectedOffice.latitude;
      let officeLng = selectedOffice.longitude;
      let radiusMeters = selectedOffice.radiusMeters;

      if (locationType === "POLEWALI") {
        const dbOffice = await prisma.officeLocation.findFirst({
          where: { isPrimary: true },
        });
        if (dbOffice) {
          officeLat = dbOffice.latitude;
          officeLng = dbOffice.longitude;
          radiusMeters = dbOffice.radiusMeters;
        }
      }

      const geofenceResult = verifyGeofence(
        Number(latitude),
        Number(longitude),
        officeLat,
        officeLng,
        radiusMeters
      );

      distanceRecorded = geofenceResult.distance;

      if (!geofenceResult.isInside) {
        return NextResponse.json(
          {
            error: `Anda berada di luar area ${selectedOffice.name}. Jarak Anda saat ini ${geofenceResult.distance} meter (Maksimal radius: ${radiusMeters} meter).`,
            distance: geofenceResult.distance,
            allowedRadius: radiusMeters,
          },
          { status: 400 }
        );
      }

      const checkOutStatus = determineCheckOutStatus(now);
      if (existingAttendance.status === "HADIR" && checkOutStatus === "PULANG_CEPAT") {
        finalStatus = "PULANG_CEPAT";
      }
    }

    // Simpan foto selfie pulang
    let photoUrl = "";
    try {
      photoUrl = await saveBase64Image(photo, "selfies");
    } catch (saveErr) {
      console.error("Gagal menyimpan foto selfie pulang:", saveErr);
      return NextResponse.json(
        { error: "Gagal memproses dan menyimpan foto selfie pulang" },
        { status: 500 }
      );
    }

    const updatedAttendance = await prisma.attendance.update({
      where: { id: existingAttendance.id },
      data: {
        timeOut: now,
        latOut: Number(latitude),
        longOut: Number(longitude),
        photoOut: photoUrl,
        status: finalStatus,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Presensi pulang berhasil dicatat. Status: ${finalStatus}`,
      attendance: updatedAttendance,
      distance: distanceRecorded,
    });
  } catch (error) {
    console.error("Error check-out:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan internal server saat absen pulang" },
      { status: 500 }
    );
  }
}

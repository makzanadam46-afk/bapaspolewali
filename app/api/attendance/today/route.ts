import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // Ambil data absensi hari ini untuk user
    const attendance = await prisma.attendance.findFirst({
      where: {
        userId: session.user.id,
        date: {
          gte: todayStart,
          lte: todayEnd,
        },
      },
    });

    // Ambil lokasi kantor aktif
    const office = await prisma.officeLocation.findFirst({
      where: { isPrimary: true },
    });

    return NextResponse.json({
      attendance,
      office: office || {
        name: "Kantor BAPAS Kelas II Polewali",
        latitude: -3.4328,
        longitude: 119.3421,
        radiusMeters: 50.0,
      },
    });
  } catch (error) {
    console.error("Error fetching today attendance:", error);
    return NextResponse.json(
      { error: "Gagal memuat status kehadiran hari ini" },
      { status: 500 }
    );
  }
}

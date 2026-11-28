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

    let office = await prisma.officeLocation.findFirst({
      where: { isPrimary: true },
    });

    if (!office) {
      office = await prisma.officeLocation.create({
        data: {
          name: "Kantor BAPAS Kelas II Polewali",
          latitude: -3.4328,
          longitude: 119.3421,
          radiusMeters: 50.0,
          isPrimary: true,
        },
      });
    }

    return NextResponse.json({ office });
  } catch (error) {
    console.error("Error getting office location:", error);
    return NextResponse.json(
      { error: "Gagal memuat konfigurasi lokasi kantor" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya Admin yang berwenang mengubah lokasi kantor" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { name, latitude, longitude, radiusMeters } = body;

    if (!latitude || !longitude || !radiusMeters) {
      return NextResponse.json(
        { error: "Latitude, Longitude, dan Radius wajib diisi" },
        { status: 400 }
      );
    }

    let office = await prisma.officeLocation.findFirst({
      where: { isPrimary: true },
    });

    if (office) {
      office = await prisma.officeLocation.update({
        where: { id: office.id },
        data: {
          name: name || office.name,
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          radiusMeters: parseFloat(radiusMeters),
        },
      });
    } else {
      office = await prisma.officeLocation.create({
        data: {
          name: name || "Kantor BAPAS Kelas II Polewali",
          latitude: parseFloat(latitude),
          longitude: parseFloat(longitude),
          radiusMeters: parseFloat(radiusMeters),
          isPrimary: true,
        },
      });
    }

    return NextResponse.json({
      success: true,
      message: "Konfigurasi lokasi kantor & radius geofencing berhasil diperbarui",
      office,
    });
  } catch (error) {
    console.error("Error updating office location:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui konfigurasi lokasi kantor" },
      { status: 500 }
    );
  }
}

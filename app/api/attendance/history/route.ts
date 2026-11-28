import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const monthParam = searchParams.get("month");
    const yearParam = searchParams.get("year");
    const requestedUserId = searchParams.get("userId");

    const now = new Date();
    const month = monthParam ? parseInt(monthParam, 10) - 1 : now.getMonth();
    const year = yearParam ? parseInt(yearParam, 10) : now.getFullYear();

    const startDate = new Date(year, month, 1);
    const endDate = new Date(year, month + 1, 0, 23, 59, 59, 999);

    const whereClause: any = {
      date: {
        gte: startDate,
        lte: endDate,
      },
    };

    // Employee hanya boleh melihat riwayat sendiri
    if (session.user.role === "EMPLOYEE") {
      whereClause.userId = session.user.id;
    } else if (requestedUserId) {
      // Admin atau Kepala memilih filter user tertentu
      whereClause.userId = requestedUserId;
    }

    const attendances = await prisma.attendance.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            nip: true,
            name: true,
            department: true,
            email: true,
          },
        },
      },
      orderBy: {
        date: "desc",
      },
    });

    return NextResponse.json({
      month: month + 1,
      year,
      total: attendances.length,
      attendances,
    });
  } catch (error) {
    console.error("Error fetching attendance history:", error);
    return NextResponse.json(
      { error: "Gagal memuat riwayat absensi" },
      { status: 500 }
    );
  }
}

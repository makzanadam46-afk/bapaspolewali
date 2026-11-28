import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LeaveType } from "@/types/schema";

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get("status");

    const whereClause: any = {};

    if (session.user.role === "EMPLOYEE") {
      whereClause.userId = session.user.id;
    }

    if (statusParam) {
      whereClause.status = statusParam;
    }

    const leaves = await prisma.leaveRequest.findMany({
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
        createdAt: "desc",
      },
    });

    return NextResponse.json({ leaves });
  } catch (error) {
    console.error("Error fetching leaves:", error);
    return NextResponse.json(
      { error: "Gagal memuat daftar pengajuan izin" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { type, startDate, endDate, reason, attachmentUrl } = body;

    if (!type || !startDate || !endDate || !reason) {
      return NextResponse.json(
        { error: "Tipe izin, tanggal mulai, tanggal selesai, dan alasan wajib diisi" },
        { status: 400 }
      );
    }

    // Validasi LeaveType enum
    if (!Object.values(LeaveType).includes(type)) {
      return NextResponse.json(
        { error: "Tipe pengajuan tidak valid (harus IZIN, SAKIT, CUTI, atau DINAS_LUAR)" },
        { status: 400 }
      );
    }

    const leave = await prisma.leaveRequest.create({
      data: {
        userId: session.user.id,
        type,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        reason,
        attachmentUrl: attachmentUrl || null,
        status: "PENDING",
      },
    });

    return NextResponse.json({
      success: true,
      message: "Pengajuan izin berhasil dikirimkan dan menunggu verifikasi pimpinan/admin",
      leave,
    });
  } catch (error) {
    console.error("Error creating leave:", error);
    return NextResponse.json(
      { error: "Gagal membuat pengajuan izin" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LeaveStatus } from "@/types/schema";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.user.role !== "ADMIN" && session.user.role !== "HEAD") {
      return NextResponse.json(
        { error: "Hanya Admin dan Pimpinan yang berhak memverifikasi izin" },
        { status: 403 }
      );
    }

    const { id } = params;
    const body = await req.json();
    const { status } = body;

    if (!status || !Object.values(LeaveStatus).includes(status)) {
      return NextResponse.json(
        { error: "Status verifikasi harus APPROVED atau REJECTED" },
        { status: 400 }
      );
    }

    const existing = await prisma.leaveRequest.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Data pengajuan izin tidak ditemukan" },
        { status: 404 }
      );
    }

    const updated = await prisma.leaveRequest.update({
      where: { id },
      data: {
        status,
        approvedBy: `${session.user.name} (${session.user.role})`,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Status izin berhasil diperbarui menjadi ${status}`,
      leave: updated,
    });
  } catch (error) {
    console.error("Error updating leave request:", error);
    return NextResponse.json(
      { error: "Gagal memproses verifikasi izin" },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveBase64Image, deleteStoredFile } from "@/lib/storage";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const limitParam = searchParams.get("limit");
    const limit = limitParam ? parseInt(limitParam, 10) : 50;

    const whereClause: any = {};

    // Jika pegawai biasa, hanya tampilkan laporannya sendiri
    if (session.user.role === "EMPLOYEE") {
      whereClause.userId = session.user.id;
    }

    if (category && category !== "ALL") {
      whereClause.category = category;
    }

    const reports = await prisma.activityReport.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      take: limit,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            nip: true,
            department: true,
            role: true,
            photo: true,
          },
        },
      },
    });

    return NextResponse.json({ reports });
  } catch (error: any) {
    console.error("Error fetching activity reports:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data laporan kegiatan" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Sesi tidak valid / belum masuk" }, { status: 401 });
    }

    const body = await request.json();
    const {
      title,
      category = "LITMAS",
      clientName,
      notes,
      photoBase64,
      latitude,
      longitude,
      address,
    } = body;

    if (!title || !photoBase64) {
      return NextResponse.json(
        { error: "Judul kegiatan dan foto laporan wajib diisi" },
        { status: 400 }
      );
    }

    // Simpan foto laporan (mendukung Supabase Storage di Cloud & local di dev)
    const photoUrl = await saveBase64Image(photoBase64, "reports");

    const report = await prisma.activityReport.create({
      data: {
        userId: session.user.id,
        title: title.trim(),
        category: category || "LITMAS",
        clientName: clientName?.trim() || null,
        notes: notes?.trim() || null,
        photoUrl,
        latitude: typeof latitude === "number" ? latitude : parseFloat(latitude) || 0,
        longitude: typeof longitude === "number" ? longitude : parseFloat(longitude) || 0,
        address: address?.trim() || "Area Luar Kantor BAPAS Polewali",
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            nip: true,
            department: true,
            role: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      message: "Laporan kegiatan luar kantor berhasil disimpan!",
      report,
    });
  } catch (error: any) {
    console.error("Error creating activity report:", error);
    return NextResponse.json(
      { error: error?.message || "Terjadi kesalahan saat menyimpan laporan" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "ID laporan diperlukan" }, { status: 400 });
    }

    const report = await prisma.activityReport.findUnique({
      where: { id },
    });

    if (!report) {
      return NextResponse.json({ error: "Laporan tidak ditemukan" }, { status: 404 });
    }

    // Hanya pembuat laporan atau Admin/Head yang bisa menghapus
    if (session.user.role === "EMPLOYEE" && report.userId !== session.user.id) {
      return NextResponse.json({ error: "Akses ditolak" }, { status: 403 });
    }

    // Hapus file foto fisik / cloud jika ada
    if (report.photoUrl) {
      await deleteStoredFile(report.photoUrl);
    }

    await prisma.activityReport.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Laporan kegiatan berhasil dihapus",
    });
  } catch (error: any) {
    console.error("Error deleting activity report:", error);
    return NextResponse.json(
      { error: "Gagal menghapus laporan kegiatan" },
      { status: 500 }
    );
  }
}

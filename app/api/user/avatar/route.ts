import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { saveBuffer, deleteStoredFile } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id && !session?.user?.email) {
      return NextResponse.json({ error: "Sesi tidak valid / belum masuk" }, { status: 401 });
    }

    const userId = session.user.id;
    const userEmail = session.user.email;

    const formData = await request.formData();
    const file = formData.get("avatar") as File | null;

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: "File foto tidak ditemukan" }, { status: 400 });
    }

    // Validasi tipe file
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Format file harus gambar (JPG, PNG, atau WEBP)" },
        { status: 400 }
      );
    }

    // Batas ukuran 5MB
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Ukuran file maksimal 5MB" },
        { status: 400 }
      );
    }

    // Cari user saat ini
    const currentUser = await prisma.user.findFirst({
      where: { OR: [{ id: userId }, { email: userEmail ?? "" }] },
    });

    // Hapus foto lama jika ada
    if (currentUser?.photo) {
      await deleteStoredFile(currentUser.photo);
    }

    const arrayBuffer = await file.arrayBuffer();
    const photoUrl = await saveBuffer(Buffer.from(arrayBuffer), file.name || "avatar.jpg", "avatars", file.type);

    await prisma.user.update({
      where: { id: currentUser?.id },
      data: { photo: photoUrl },
    });

    return NextResponse.json({
      success: true,
      message: "Foto profil berhasil diperbarui",
      photoUrl,
    });
  } catch (error: any) {
    console.error("Gagal mengunggah foto profil:", error);
    return NextResponse.json(
      { error: error?.message || "Terjadi kesalahan internal saat mengunggah foto" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id && !session?.user?.email) {
      return NextResponse.json({ error: "Sesi tidak valid" }, { status: 401 });
    }

    const currentUser = await prisma.user.findFirst({
      where: { OR: [{ id: session.user.id }, { email: session.user.email ?? "" }] },
    });

    if (currentUser?.photo) {
      await deleteStoredFile(currentUser.photo);
    }

    await prisma.user.update({
      where: { id: currentUser?.id },
      data: { photo: null },
    });

    return NextResponse.json({
      success: true,
      message: "Foto profil berhasil dihapus",
    });
  } catch (error: any) {
    console.error("Gagal menghapus foto profil:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan internal saat menghapus foto" },
      { status: 500 }
    );
  }
}

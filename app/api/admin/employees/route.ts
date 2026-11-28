import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { Role } from "@/types/schema";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "HEAD")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const employees = await prisma.user.findMany({
      select: {
        id: true,
        nip: true,
        name: true,
        email: true,
        role: true,
        department: true,
        createdAt: true,
        _count: {
          select: {
            attendances: true,
            leaveRequests: true,
          },
        },
      },
      orderBy: {
        name: "asc",
      },
    });

    return NextResponse.json({ employees });
  } catch (error) {
    console.error("Error fetching employees:", error);
    return NextResponse.json(
      { error: "Gagal memuat data pegawai" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || session.user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Hanya Admin yang berwenang menambah pegawai" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { nip, name, email, password, role, department } = body;

    if (!nip || !name || !email || !password) {
      return NextResponse.json(
        { error: "NIP, Nama, Email, dan Password wajib diisi" },
        { status: 400 }
      );
    }

    // Cek duplikasi NIP atau Email
    const existing = await prisma.user.findFirst({
      where: {
        OR: [
          { nip },
          { email },
        ],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "NIP atau Email sudah terdaftar dalam sistem" },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        nip,
        name,
        email,
        password: hashedPassword,
        role: (role as Role) || Role.EMPLOYEE,
        department: department || null,
      },
      select: {
        id: true,
        nip: true,
        name: true,
        email: true,
        role: true,
        department: true,
        createdAt: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Pegawai baru berhasil ditambahkan",
      user,
    });
  } catch (error) {
    console.error("Error adding employee:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan pegawai baru" },
      { status: 500 }
    );
  }
}

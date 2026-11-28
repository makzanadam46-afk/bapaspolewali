import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { Role } from "../types/schema";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Memulai seeding database BAPAS Polewali...");

  // Clear existing records if needed
  await prisma.attendance.deleteMany();
  await prisma.leaveRequest.deleteMany();
  await prisma.user.deleteMany();
  await prisma.officeLocation.deleteMany();

  // Hash default passwords
  const adminPassword = await bcrypt.hash("admin123", 10);
  const headPassword = await bcrypt.hash("kepala123", 10);
  const employeePassword = await bcrypt.hash("pegawai123", 10);

  // 1. Seed Users
  const admin = await prisma.user.create({
    data: {
      nip: "198501012010011001",
      name: "Administrator BAPAS",
      email: "admin@bapas.go.id",
      password: adminPassword,
      role: Role.ADMIN,
      department: "Sub Bagian Tata Usaha",
    },
  });





  console.log(`✅ Berhasil membuat akun admin:`);
  console.log(`   - Admin: ${admin.email} (Password: admin123)`);

  // 2. Seed Office Location: BAPAS Kelas II Polewali
  const office = await prisma.officeLocation.create({
    data: {
      name: "Kantor BAPAS Kelas II Polewali",
      latitude: -3.4328,
      longitude: 119.3421,
      radiusMeters: 50.0,
      isPrimary: true,
    },
  });

  console.log("✅ Berhasil membuat Lokasi Kantor BAPAS Polewali:");
  console.log(`   - ${office.name} (Lat: ${office.latitude}, Long: ${office.longitude}, Radius: ${office.radiusMeters}m)`);

  console.log("🎉 Seeding selesai dengan sukses!");
}

main()
  .catch((e) => {
    console.error("❌ Terjadi kesalahan saat seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

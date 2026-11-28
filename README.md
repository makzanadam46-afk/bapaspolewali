# Sistem Informasi Absensi Karyawan BAPAS Kelas II Polewali

Aplikasi web presensi pegawai modern berbasis **Next.js 14 (App Router)**, **TypeScript**, **PostgreSQL**, **Prisma ORM**, **NextAuth.js**, **Tailwind CSS**, **HTML5 Geolocation API (Geofencing Formula Haversine)**, dan **Web Camera API (Selfie Presensi)**.

---

## 🏛️ Fitur Utama

1. **Autentikasi & RBAC (Role-Based Access Control)**:
   - Login menggunakan **NIP** atau **Email** dinas + Password.
   - Proteksi Middleware NextAuth untuk 3 tingkat hak akses:
     - `ADMIN`: Akses penuh kelola pegawai, approval izin, ubah lokasi & radius kantor, dan ekspor rekap Excel.
     - `HEAD` (Pimpinan): Dashboard eksekutif persentase kehadiran harian, grafik monitoring, dan daftar staf dinas luar.
     - `EMPLOYEE` (Pegawai): Deteksi geofence real-time, tombol absen masuk/pulang berswafoto, pengajuan izin/cuti, dan riwayat presensi bulanan.

2. **Absensi Geofencing (Rumus Haversine)**:
   - Menghitung jarak pengguna secara akurat terhadap titik pusat kantor BAPAS Kelas II Polewali (Lat: `-3.4328`, Long: `119.3421`).
   - Toleransi radius standar: **50 meter** (dapat diubah dinamis oleh Administrator).
   - Penolakan otomatis jika jarak melebihi batas toleransi.

3. **Capture Foto Selfie (Web Camera API)**:
   - Pengambilan foto langsung melalui kamera laptop/smartphone dengan panduan posisi wajah.
   - Pilihan toggle kamera depan/belakang dan pratinjau sebelum konfirmasi presensi.
   - Foto selfie tersimpan rapi di server untuk bukti otentik kehadiran.

4. **Pengajuan Izin, Sakit, Cuti, & Dinas Luar**:
   - Pegawai dapat mengajukan izin dilengkapi unggahan berkas (surat dokter / surat tugas dinas luar).
   - Admin & Pimpinan dapat melakukan verifikasi (Setujui / Tolak).

5. **Ekspor Rekapitulasi Presensi**:
   - Ekspor rekapitulasi absensi bulanan ke format file Microsoft Excel (`.xlsx`) lengkap dengan jam, status, dan koordinat.

---

## 🔑 Akun Bawaan (Default Seeder)

| Role | Email | NIP | Password Default |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@bapas.go.id` | `198501012010011001` | `admin123` |
| **Kepala BAPAS** | `kepala@bapas.go.id` | `197501011998031002` | `kepala123` |
| **Pegawai** | `pegawai@bapas.go.id` | `199501012020121003` | `pegawai123` |

---

## 🚀 Panduan Instalasi & Menjalankan Aplikasi

### 1. Prasyarat
- **Node.js**: Versi 18.17+ atau 20+ ([Unduh Node.js](https://nodejs.org/))
- **PostgreSQL**: Database server lokal atau cloud (misalnya Supabase, Neon, Docker)

### 2. Instalasi Dependensi
```bash
npm install
```

### 3. Konfigurasi Database & Lingkungan
Pastikan file `.env` sudah sesuai dengan kredensial PostgreSQL Anda:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/bapas_absensi?schema=public"
NEXTAUTH_SECRET="bapas-polewali-secret-key-super-secure-2026"
NEXTAUTH_URL="http://localhost:3000"
```

### 4. Migrasi & Seeding Database
Jalankan perintah berikut untuk membuat tabel dan mengisi akun awal:
```bash
# Sinkronisasi skema Prisma ke PostgreSQL
npx prisma db push

# Menjalankan seeding data akun dan lokasi kantor
npx prisma db seed
```

### 5. Jalankan Server Pengembangan
```bash
npm run dev
```
Buka peramban di [http://localhost:3000](http://localhost:3000).

---

## 📁 Struktur Direktori Proyek

```
/app
  /(auth)/login              # Halaman login modern NIP/Email
  /(dashboard)/employee      # Dashboard pegawai (Geofence, Selfie, Izin, Riwayat)
  /(dashboard)/admin         # Dashboard admin (CRUD Pegawai, Approval, Setting Kantor, Ekspor)
  /(dashboard)/head          # Dashboard pimpinan (Statistik kehadiran, Dinas Luar)
  /api                       # Next.js Route Handlers
    /auth/[...nextauth]      # Autentikasi NextAuth
    /attendance              # Presensi masuk, pulang, hari ini, riwayat
    /leaves                  # Pengajuan dan approval izin/cuti
    /admin/employees         # Manajemen pegawai
    /admin/office            # Konfigurasi kantor & geofence
    /admin/export            # Generator file Excel (.xlsx)
    /upload                  # Pengunggah file berkas & foto
/components
  /attendance                # CameraModal & GeofenceIndicator
  /layout                    # AppNavbar
  /ui                        # Komponen tombol, card, badge, input
/lib
  /auth.ts                   # NextAuth Credentials & JWT
  /geofence.ts               # Rumus Haversine & validasi radius
  /prisma.ts                 # Prisma Client Singleton
  /storage.ts                # Pengelola penyimpanan berkas
  /utils.ts                  # Format tanggal Indonesia & status presensi
/prisma
  /schema.prisma             # Skema model basis data
  /seed.ts                   # Seeder akun BAPAS & titik koordinat
```

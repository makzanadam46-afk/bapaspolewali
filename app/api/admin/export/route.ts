import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import * as XLSX from "xlsx";
import { formatTime } from "@/lib/utils";

const getLocalDateString = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dateNum = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${dateNum}`;
};

export async function GET(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "HEAD")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const monthParam = searchParams.get("month");
    const yearParam = searchParams.get("year");

    const now = new Date();
    const month = monthParam ? parseInt(monthParam, 10) - 1 : now.getMonth();
    const year = yearParam ? parseInt(yearParam, 10) : now.getFullYear();

    const startDate = new Date(year, month, 1, 0, 0, 0, 0);
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const endDate = new Date(year, month, daysInMonth, 23, 59, 59, 999);

    // 1. Ambil seluruh data pegawai
    const employees = await prisma.user.findMany({
      where: {
        role: { in: ["EMPLOYEE", "HEAD", "ADMIN"] },
      },
      orderBy: { name: "asc" },
      select: {
        id: true,
        nip: true,
        name: true,
        department: true,
        role: true,
      },
    });

    // 2. Ambil data Kepala Balai untuk tanda tangan
    const headUser = await prisma.user.findFirst({
      where: { role: "HEAD" },
      select: { name: true, nip: true },
    });

    // 3. Ambil data presensi bulan tersebut
    const attendances = await prisma.attendance.findMany({
      where: {
        date: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    // 4. Ambil data izin/cuti yang telah disetujui bulan tersebut
    const leaves = await prisma.leaveRequest.findMany({
      where: {
        status: "APPROVED",
        OR: [
          {
            startDate: { lte: endDate },
            endDate: { gte: startDate },
          },
        ],
      },
    });

    // Pemetaan data presensi berdasarkan "userId_YYYY-MM-DD"
    const attMap = new Map<string, any>();
    attendances.forEach((att) => {
      const dateKey = getLocalDateString(new Date(att.timeIn || att.date));
      const key = `${att.userId}_${dateKey}`;
      attMap.set(key, att);
    });

    // Pemetaan data izin disetujui berdasarkan "userId_YYYY-MM-DD"
    const leaveMap = new Map<string, any>();
    leaves.forEach((leave) => {
      const start = new Date(leave.startDate);
      const end = new Date(leave.endDate);
      const cur = new Date(start);
      while (cur <= end) {
        const dateKey = getLocalDateString(cur);
        const key = `${leave.userId}_${dateKey}`;
        leaveMap.set(key, leave);
        cur.setDate(cur.getDate() + 1);
      }
    });

    const monthNames = [
      "Januari", "Februari", "Maret", "April", "Mei", "Juni",
      "Juli", "Agustus", "September", "Oktober", "November", "Desember"
    ];
    const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    const monthName = monthNames[month] || `${month + 1}`;

    // Bangun lembar kerja (Array of Arrays)
    const aoa: any[][] = [];

    // Header Kop Dokumen
    aoa.push(["KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN REPUBLIK INDONESIA"]);
    aoa.push(["KANTOR WILAYAH KEMENTERIAN HUKUM DAN HAM SULAWESI BARAT"]);
    aoa.push(["BALAI PEMASYARAKATAN (BAPAS) KELAS II POLEWALI"]);
    aoa.push(["DAFTAR HADIR & REKAPITULASI PRESENSI PEGAWAI"]);
    aoa.push([`PERIODE: BULAN ${monthName.toUpperCase()} ${year}`]);
    aoa.push([]); // Baris kosong pemisah

    // Baris Header Tabel
    const tableHeader: string[] = [
      "NO",
      "NIP",
      "NAMA PEGAWAI",
      "UNIT KERJA / JABATAN",
    ];

    for (let day = 1; day <= daysInMonth; day++) {
      const dayDate = new Date(year, month, day);
      const dayOfWeek = dayDate.getDay();
      const shortDay = dayNames[dayOfWeek];
      tableHeader.push(`${String(day).padStart(2, "0")} (${shortDay})`);
    }

    tableHeader.push(
      "TOTAL HADIR (H)",
      "TOTAL IZIN (I)",
      "TOTAL LIBUR (L)",
      "TOTAL ALFA (A)",
      "% KEHADIRAN"
    );

    aoa.push(tableHeader);

    // Baris Data Pegawai
    employees.forEach((emp, idx) => {
      let countHadir = 0;
      let countIzin = 0;
      let countLibur = 0;
      let countAlfa = 0;
      let countWorkdaysPast = 0;

      const row: any[] = [
        idx + 1,
        emp.nip,
        emp.name,
        emp.department || (emp.role === "HEAD" ? "Pimpinan Balai" : "Pelaksana Teknis"),
      ];

      for (let day = 1; day <= daysInMonth; day++) {
        const dayDate = new Date(year, month, day);
        const dayOfWeek = dayDate.getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6; // Minggu (0) atau Sabtu (6)
        const dateKey = getLocalDateString(dayDate);
        const lookupKey = `${emp.id}_${dateKey}`;

        const att = attMap.get(lookupKey);
        const leave = leaveMap.get(lookupKey);

        const isPastOrToday =
          year < now.getFullYear() ||
          (year === now.getFullYear() && month < now.getMonth()) ||
          (year === now.getFullYear() && month === now.getMonth() && day <= now.getDate());

        let cellValue = "";

        if (att) {
          const inTime = att.timeIn ? formatTime(att.timeIn) : "";
          const outTime = att.timeOut ? formatTime(att.timeOut) : "";
          const timeRange = inTime && outTime ? `${inTime} - ${outTime}` : inTime || outTime;
          cellValue = `✓ ${timeRange}`;
          countHadir++;
        } else if (leave) {
          const leaveTypeLabel =
            leave.type === "CUTI"
              ? "Cuti"
              : leave.type === "SAKIT"
              ? "Sakit"
              : "Izin";
          cellValue = `✓ ${leaveTypeLabel}`;
          countIzin++;
        } else if (isWeekend) {
          cellValue = "Libur";
          countLibur++;
        } else {
          // Hari kerja tanpa presensi dan tanpa izin
          if (isPastOrToday) {
            cellValue = "A"; // Alfa
            countAlfa++;
          } else {
            cellValue = ""; // Belum berjalan (masa depan)
          }
        }

        if (!isWeekend && isPastOrToday) {
          countWorkdaysPast++;
        }

        row.push(cellValue);
      }

      // Hitung % kehadiran kerja
      const totalEligible = countWorkdaysPast;
      let pct = 100;
      if (totalEligible > 0) {
        pct = Math.round((countHadir / totalEligible) * 100);
        if (pct > 100) pct = 100;
      }

      row.push(
        countHadir,
        countIzin,
        countLibur,
        countAlfa,
        `${pct}%`
      );

      aoa.push(row);
    });

    // Baris Kosong setelah tabel
    aoa.push([]);

    // Bagian Keterangan & Catatan
    aoa.push(["KETERANGAN SIMBOL & KODE:"]);
    aoa.push(["✓ [Jam Datang] - [Jam Pulang]", ": Hadir kerja (disertai jam masuk & jam pulang tercatat)"]);
    aoa.push(["✓ Izin / Cuti / Sakit", ": Tidak hadir dengan surat permohonan izin/cuti resmi disetujui"]);
    aoa.push(["Libur", ": Hari libur akhir pekan (Sabtu & Minggu)"]);
    aoa.push(["A", ": Tanpa keterangan / tidak melakukan presensi"]);

    // Baris Kosong sebelum tanda tangan
    aoa.push([]);

    // Kolom Tanda Tangan Pimpinan
    const totalCols = tableHeader.length;
    const sigCol = Math.max(4, totalCols - 5);

    const nowFormatted = now.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const createSigRow = (text: string) => {
      const r = new Array(totalCols).fill("");
      r[sigCol] = text;
      return r;
    };

    aoa.push(createSigRow(`Polewali, ${nowFormatted}`));
    aoa.push(createSigRow("Mengetahui,"));
    aoa.push(createSigRow("Kepala Balai Pemasyarakatan Kelas II Polewali"));
    aoa.push(createSigRow(""));
    aoa.push(createSigRow(""));
    aoa.push(createSigRow(""));
    aoa.push(createSigRow(headUser?.name || "ALFRED AWOAH"));
    aoa.push(createSigRow(`NIP. ${headUser?.nip || "197501011998031002"}`));

    // Konversi AOA ke Sheet
    const worksheet = XLSX.utils.aoa_to_sheet(aoa);

    // Pengaturan Lebar Kolom (Widths) agar tersusun rapi dan teks tidak terpotong
    const colWidths = [
      { wch: 6 },  // NO
      { wch: 24 }, // NIP
      { wch: 32 }, // NAMA PEGAWAI
      { wch: 28 }, // UNIT KERJA
    ];

    // Kolom harian
    for (let d = 1; d <= daysInMonth; d++) {
      colWidths.push({ wch: 17 }); // Muat untuk "✓ 07:30 - 16:30" atau "✓ Cuti"
    }

    // Kolom Ringkasan
    colWidths.push({ wch: 15 }); // TOTAL HADIR
    colWidths.push({ wch: 15 }); // TOTAL IZIN
    colWidths.push({ wch: 15 }); // TOTAL LIBUR
    colWidths.push({ wch: 15 }); // TOTAL ALFA
    colWidths.push({ wch: 15 }); // % KEHADIRAN

    worksheet["!cols"] = colWidths;

    // Merge baris judul (Baris 0 sampai 4 digabung selebar seluruh kolom tabel)
    worksheet["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } },
      { s: { r: 2, c: 0 }, e: { r: 2, c: totalCols - 1 } },
      { s: { r: 3, c: 0 }, e: { r: 3, c: totalCols - 1 } },
      { s: { r: 4, c: 0 }, e: { r: 4, c: totalCols - 1 } },
    ];

    // Tinggi baris (Row heights)
    const rowHeights: { hpt: number }[] = [
      { hpt: 22 }, // Kop 1
      { hpt: 18 }, // Kop 2
      { hpt: 20 }, // Kop 3
      { hpt: 22 }, // Judul
      { hpt: 18 }, // Periode
      { hpt: 12 }, // Spasi
      { hpt: 26 }, // Header Tabel
    ];

    for (let i = 0; i < employees.length; i++) {
      rowHeights.push({ hpt: 20 });
    }

    worksheet["!rows"] = rowHeights;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, `Rekap ${monthName} ${year}`);

    const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

    const filename = `Rekap-Presensi-BAPAS-Polewali-${monthName}-${year}.xlsx`;

    return new Response(buffer, {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("Error generating excel export:", error);
    return NextResponse.json(
      { error: "Gagal membuat berkas ekspor Excel" },
      { status: 500 }
    );
  }
}

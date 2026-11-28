"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  TrendingUp,
  Users,
  CheckCircle2,
  Clock,
  Briefcase,
  AlertTriangle,
  Calendar,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { formatDateID, formatShortDate, formatTime } from "@/lib/utils";

export default function HeadDashboard() {
  const { data: session } = useSession();

  const [isLoading, setIsLoading] = useState(true);
  const [todayAttendances, setTodayAttendances] = useState<any[]>([]);
  const [activeLeaves, setActiveLeaves] = useState<any[]>([]);
  const [totalEmployees, setTotalEmployees] = useState(0);

  const loadData = async () => {
    setIsLoading(true);
    try {
      // 1. Ambil daftar pegawai
      const empRes = await fetch("/api/admin/employees");
      const empData = await empRes.json();
      const emps = empData.employees || [];
      setTotalEmployees(emps.length);

      // 2. Ambil riwayat presensi hari ini
      const attRes = await fetch("/api/attendance/history");
      const attData = await attRes.json();
      const allAtts = attData.attendances || [];

      const isRecordToday = (rec: any) => {
        if (!rec) return false;
        const targetStr = rec.timeIn || rec.date;
        if (!targetStr) return false;
        const d = new Date(targetStr);
        const now = new Date();
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth() &&
          d.getDate() === now.getDate()
        );
      };

      const todayList = allAtts.filter((a: any) => isRecordToday(a));
      setTodayAttendances(todayList);

      // 3. Ambil pengajuan izin berstatus APPROVED untuk dinas luar / cuti / sakit
      const leaveRes = await fetch("/api/leaves?status=APPROVED");
      const leaveData = await leaveRes.json();
      const approvedLeaves = leaveData.leaves || [];

      // Cek apakah hari ini berada dalam range startDate - endDate
      const now = new Date();
      now.setHours(0, 0, 0, 0);

      const ongoingLeaves = approvedLeaves.filter((l: any) => {
        const start = new Date(l.startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(l.endDate);
        end.setHours(23, 59, 59, 999);
        return now >= start && now <= end;
      });
      setActiveLeaves(ongoingLeaves);
    } catch (err) {
      console.error("Gagal memuat analitik pimpinan:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Perhitungan metrik
  const presentCount = todayAttendances.length;
  const onTimeCount = todayAttendances.filter((a) => a.status === "HADIR").length;
  const lateCount = todayAttendances.filter((a) => a.status === "TERLAMBAT").length;
  const officialDutyCount = activeLeaves.filter((l) => l.type === "DINAS_LUAR").length;
  const otherLeaveCount = activeLeaves.filter((l) => l.type !== "DINAS_LUAR").length;

  const attendancePercentage =
    totalEmployees > 0 ? Math.round((presentCount / totalEmployees) * 100) : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Pimpinan */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Executive Dashboard Pimpinan BAPAS
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Pemantauan tingkat kehadiran pegawai, disiplin waktu, dan mobilitas dinas luar
          </p>
        </div>
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <Badge variant="purple" className="text-xs px-3 py-1 font-bold">
            KEPALA BAPAS
          </Badge>
          <Button
            size="sm"
            variant="outline"
            onClick={loadData}
            disabled={isLoading}
            className="text-xs"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            Perbarui
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Persentase Kehadiran */}
        <Card className="p-5 bg-gradient-to-br from-primary-900 to-primary-800 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-primary-200">
              Persentase Kehadiran
            </span>
            <TrendingUp className="h-5 w-5 text-amber-300" />
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-4xl font-black text-white">
              {attendancePercentage}%
            </span>
            <span className="text-xs text-primary-200">
              ({presentCount} dari {totalEmployees} pegawai)
            </span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-primary-950/40">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-amber-300 transition-all duration-500"
              style={{ width: `${attendancePercentage}%` }}
            />
          </div>
        </Card>

        {/* Tepat Waktu */}
        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Hadir Tepat Waktu
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-emerald-600">
              {onTimeCount}
            </span>
            <span className="text-xs text-slate-400 ml-2">Pegawai</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Masuk sebelum pukul 08:00 WITA
          </p>
        </Card>

        {/* Terlambat */}
        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Terlambat Masuk
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-black text-amber-600">
              {lateCount}
            </span>
            <span className="text-xs text-slate-400 ml-2">Pegawai</span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Masuk setelah pukul 08:00 WITA
          </p>
        </Card>

        {/* Dinas Luar & Izin */}
        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Dinas Luar & Cuti
            </span>
            <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
              <Briefcase className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black text-purple-700">
              {officialDutyCount}
            </span>
            <span className="text-xs text-purple-600 font-semibold">
              Dinas Luar
            </span>
            <span className="text-xs text-slate-400">
              • {otherLeaveCount} Cuti/Sakit
            </span>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Tugas bimbingan klien / persidangan
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Visualisasi Status Kehadiran */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Distribusi Kehadiran Hari Ini</CardTitle>
            <CardDescription>{formatDateID(new Date())}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-emerald-700">Tepat Waktu</span>
                  <span>{onTimeCount} Pegawai</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full"
                    style={{
                      width: `${totalEmployees > 0 ? (onTimeCount / totalEmployees) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-amber-700">Terlambat</span>
                  <span>{lateCount} Pegawai</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{
                      width: `${totalEmployees > 0 ? (lateCount / totalEmployees) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-purple-700">Dinas Luar</span>
                  <span>{officialDutyCount} Pegawai</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-purple-500 rounded-full"
                    style={{
                      width: `${totalEmployees > 0 ? (officialDutyCount / totalEmployees) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-slate-500">Belum / Tidak Hadir</span>
                  <span>
                    {Math.max(
                      0,
                      totalEmployees - presentCount - activeLeaves.length
                    )}{" "}
                    Pegawai
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-slate-400 rounded-full"
                    style={{
                      width: `${
                        totalEmployees > 0
                          ? (Math.max(
                              0,
                              totalEmployees - presentCount - activeLeaves.length
                            ) /
                              totalEmployees) *
                            100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
              <p className="font-bold text-slate-800 mb-1">Catatan Pimpinan:</p>
              <p>
                Tingkat kehadiran pegawai di atas 90% mencerminkan disiplin tinggi ASN BAPAS Kelas II Polewali dalam pelayanan kemasyarakatan.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Daftar Pegawai Dinas Luar & Cuti Hari Ini */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Pegawai Dinas Luar & Cuti Hari Ini</CardTitle>
            <CardDescription>
              Daftar staf yang sedang bertugas di lapangan, sidang, pengawasan klien, atau cuti
            </CardDescription>
          </CardHeader>
          <CardContent>
            {activeLeaves.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Tidak ada pegawai yang sedang dinas luar atau cuti hari ini. Seluruh personel bertugas di kantor.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-semibold">
                      <th className="pb-3">Pegawai</th>
                      <th className="pb-3">Jenis Tugas/Izin</th>
                      <th className="pb-3">Keperluan / Surat Tugas</th>
                      <th className="pb-3">Periode</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeLeaves.map((leave) => (
                      <tr key={leave.id} className="hover:bg-slate-50">
                        <td className="py-3">
                          <div className="font-bold text-slate-800">
                            {leave.user?.name}
                          </div>
                          <div className="text-xs text-slate-400">
                            NIP: {leave.user?.nip}
                          </div>
                        </td>
                        <td className="py-3">
                          <Badge
                            variant={
                              leave.type === "DINAS_LUAR" ? "purple" : "warning"
                            }
                          >
                            {leave.type}
                          </Badge>
                        </td>
                        <td className="py-3 text-slate-600 max-w-sm">
                          {leave.reason}
                          {leave.attachmentUrl && (
                            <a
                              href={leave.attachmentUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="ml-2 inline-flex items-center text-xs text-primary-600 underline"
                            >
                              Berkas Tugas <ExternalLink className="ml-1 h-3 w-3" />
                            </a>
                          )}
                        </td>
                        <td className="py-3 text-slate-600 whitespace-nowrap">
                          {formatShortDate(leave.startDate)} s/d{" "}
                          {formatShortDate(leave.endDate)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Log Presensi Real-Time Hari Ini */}
      <Card>
        <CardHeader>
          <CardTitle>Log Presensi Real-Time Hari Ini</CardTitle>
          <CardDescription>
            Rekap seluruh pegawai yang telah melakukan presensi masuk dan pulang hari ini
          </CardDescription>
        </CardHeader>
        <CardContent>
          {todayAttendances.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              Belum ada data presensi yang masuk hari ini.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-semibold">
                    <th className="pb-3">Pegawai</th>
                    <th className="pb-3">Divisi</th>
                    <th className="pb-3">Jam Masuk</th>
                    <th className="pb-3">Jam Pulang</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Foto Bukti</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {todayAttendances.map((att) => (
                    <tr key={att.id} className="hover:bg-slate-50">
                      <td className="py-3">
                        <div className="font-bold text-slate-800">
                          {att.user?.name}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          {att.user?.nip}
                        </div>
                      </td>
                      <td className="py-3 text-slate-600">
                        {att.user?.department || "-"}
                      </td>
                      <td className="py-3 font-mono text-slate-700">
                        {att.timeIn ? formatTime(att.timeIn) : "-"}
                      </td>
                      <td className="py-3 font-mono text-slate-700">
                        {att.timeOut ? formatTime(att.timeOut) : "-"}
                      </td>
                      <td className="py-3">
                        <Badge
                          variant={
                            att.status === "HADIR"
                              ? "success"
                              : att.status === "TERLAMBAT"
                              ? "warning"
                              : "destructive"
                          }
                        >
                          {att.status}
                        </Badge>
                      </td>
                      <td className="py-3">
                        <div className="flex gap-2">
                          {att.photoIn && (
                            <a
                              href={att.photoIn}
                              target="_blank"
                              rel="noreferrer"
                              title="Foto Masuk"
                            >
                              <img
                                src={att.photoIn}
                                alt="Selfie Masuk"
                                className="h-8 w-8 rounded-lg object-cover border border-slate-200 shadow-sm"
                              />
                            </a>
                          )}
                          {att.photoOut && (
                            <a
                              href={att.photoOut}
                              target="_blank"
                              rel="noreferrer"
                              title="Foto Pulang"
                            >
                              <img
                                src={att.photoOut}
                                alt="Selfie Pulang"
                                className="h-8 w-8 rounded-lg object-cover border border-slate-200 shadow-sm"
                              />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { GeofenceIndicator } from "@/components/attendance/GeofenceIndicator";
import { CameraModal } from "@/components/attendance/CameraModal";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Clock,
  Calendar,
  LogIn,
  LogOut,
  FileText,
  History,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Upload,
  Camera,
  MapPin,
  CalendarDays,
  Send,
  Sparkles,
  Briefcase,
  Building2,
  Navigation,
} from "lucide-react";
import { formatDateID, formatTime, formatShortDate } from "@/lib/utils";
import { BAPAS_LOCATIONS } from "@/lib/offices";

export default function EmployeeDashboard() {
  const { data: session } = useSession();

  // State Kehadiran Hari Ini
  const [todayAttendance, setTodayAttendance] = useState<any>(null);
  const [officeLocation, setOfficeLocation] = useState<any>({
    name: "Kantor BAPAS Kelas II Polewali",
    latitude: -3.4328,
    longitude: 119.3421,
    radiusMeters: 50.0,
  });

  // State Pilihan Lokasi Kantor & Tugas Luar (Polewali, Mamuju, Pasangkayu, Mamasa, atau Dinas Luar)
  const [selectedOfficeId, setSelectedOfficeId] = useState<string>("POLEWALI");
  const [dutyNotes, setDutyNotes] = useState<string>("Litmas Penelitian Kemasyarakatan");
  const [customDutyText, setCustomDutyText] = useState<string>("");

  useEffect(() => {
    if (selectedOfficeId !== "DINAS_LUAR") {
      const found = BAPAS_LOCATIONS.find((loc) => loc.id === selectedOfficeId);
      if (found) {
        setOfficeLocation({
          name: found.name,
          latitude: found.latitude,
          longitude: found.longitude,
          radiusMeters: found.radiusMeters,
        });
      }
    }
  }, [selectedOfficeId]);

  // State Koordinat Pengguna Realtime dari GeofenceIndicator
  const [currentCoords, setCurrentCoords] = useState<{
    latitude: number;
    longitude: number;
    isInside: boolean;
    distance: number;
  } | null>(null);

  const handleUseOfficeCoords = () => {
    setCurrentCoords({
      latitude: officeLocation.latitude,
      longitude: officeLocation.longitude,
      isInside: true,
      distance: 0,
    });
  };

  // State Modal Kamera Selfie
  const [cameraType, setCameraType] = useState<"check-in" | "check-out" | null>(null);
  const [isSubmittingAttendance, setIsSubmittingAttendance] = useState(false);
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Active Tab: "today" | "leave" | "history"
  const [activeTab, setActiveTab] = useState<"today" | "leave" | "history">("today");

  // State Riwayat Bulanan
  const [historyRecords, setHistoryRecords] = useState<any[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  // State Form Pengajuan Izin
  const [leaveForm, setLeaveForm] = useState({
    type: "IZIN",
    startDate: "",
    endDate: "",
    reason: "",
    attachmentUrl: "",
  });
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);
  const [myLeaves, setMyLeaves] = useState<any[]>([]);

  // Jam Digital WITA
  const [currentTime, setCurrentTime] = useState<string>("");

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const loadTodayData = async () => {
    try {
      const res = await fetch("/api/attendance/today");
      const data = await res.json();
      if (res.ok) {
        setTodayAttendance(data.attendance);
        if (data.office) setOfficeLocation(data.office);
      }
    } catch (err) {
      console.error("Gagal memuat absensi hari ini:", err);
    }
  };

  const loadHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const res = await fetch(
        `/api/attendance/history?month=${selectedMonth}&year=${selectedYear}`
      );
      const data = await res.json();
      if (res.ok) {
        setHistoryRecords(data.attendances || []);
      }
    } catch (err) {
      console.error("Gagal memuat riwayat:", err);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const loadMyLeaves = async () => {
    try {
      const res = await fetch("/api/leaves");
      const data = await res.json();
      if (res.ok) {
        setMyLeaves(data.leaves || []);
      }
    } catch (err) {
      console.error("Gagal memuat izin:", err);
    }
  };

  useEffect(() => {
    loadTodayData();
    loadMyLeaves();
  }, []);

  useEffect(() => {
    if (activeTab === "history") {
      loadHistory();
    }
  }, [activeTab, selectedMonth, selectedYear]);

  // Handle Absen Masuk / Pulang setelah foto selfie dijepret
  const handleCapturePhoto = async (photoBase64: string) => {
    if (!currentCoords) {
      setNotification({
        type: "error",
        message: "Koordinat lokasi GPS belum terdeteksi. Silakan aktifkan GPS Anda.",
      });
      setCameraType(null);
      return;
    }

    setIsSubmittingAttendance(true);
    setNotification(null);

    const endpoint =
      cameraType === "check-in"
        ? "/api/attendance/check-in"
        : "/api/attendance/check-out";

    try {
      const finalDutyNote =
        selectedOfficeId === "DINAS_LUAR"
          ? dutyNotes === "LAINNYA"
            ? customDutyText || "Tugas Luar Kantor / Litmas"
            : dutyNotes
          : undefined;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          latitude: currentCoords.latitude,
          longitude: currentCoords.longitude,
          photo: photoBase64,
          locationType: selectedOfficeId,
          dutyNotes: finalDutyNote,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setNotification({
          type: "error",
          message: data.error || "Gagal melakukan presensi",
        });
      } else {
        setNotification({
          type: "success",
          message: data.message || "Presensi berhasil dicatat!",
        });
        setTodayAttendance(data.attendance);
      }
    } catch (err) {
      setNotification({
        type: "error",
        message: "Terjadi gangguan jaringan saat memproses presensi.",
      });
    } finally {
      setIsSubmittingAttendance(false);
      setCameraType(null);
    }
  };

  // Upload file attachment
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingFile(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok) {
        setLeaveForm((prev) => ({ ...prev, attachmentUrl: data.url }));
        setNotification({
          type: "success",
          message: "Berkas lampiran berhasil diunggah!",
        });
      } else {
        setNotification({
          type: "error",
          message: data.error || "Gagal mengunggah berkas",
        });
      }
    } catch (err) {
      setNotification({
        type: "error",
        message: "Terjadi kesalahan saat mengunggah file.",
      });
    } finally {
      setIsUploadingFile(false);
    }
  };

  // Submit form izin/cuti
  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingLeave(true);
    setNotification(null);

    try {
      const res = await fetch("/api/leaves", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(leaveForm),
      });

      const data = await res.json();
      if (!res.ok) {
        setNotification({
          type: "error",
          message: data.error || "Gagal mengajukan izin",
        });
      } else {
        setNotification({
          type: "success",
          message: data.message,
        });
        setLeaveForm({
          type: "IZIN",
          startDate: "",
          endDate: "",
          reason: "",
          attachmentUrl: "",
        });
        loadMyLeaves();
      }
    } catch (err) {
      setNotification({
        type: "error",
        message: "Terjadi kesalahan saat mengirim pengajuan.",
      });
    } finally {
      setIsSubmittingLeave(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "HADIR":
        return <Badge variant="success">Hadir Tepat Waktu</Badge>;
      case "TERLAMBAT":
        return <Badge variant="warning">Terlambat</Badge>;
      case "PULANG_CEPAT":
        return <Badge variant="destructive">Pulang Cepat</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getLeaveStatusBadge = (status: string) => {
    switch (status) {
      case "APPROVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-700 shadow-sm">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Disetujui</span>
          </span>
        );
      case "REJECTED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-700 shadow-sm">
            <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span>Ditolak</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-700 shadow-sm">
            <Clock className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
            <span>Menunggu</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Banner Sambutan & Jam Digital */}
      <div className="flex flex-col gap-4 rounded-3xl bg-gradient-to-r from-primary-900 via-primary-800 to-primary-700 p-6 sm:p-8 text-white shadow-xl shadow-primary-950/15 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300 backdrop-blur mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Presensi Pegawai BAPAS Polewali</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black tracking-tight">
            Selamat Datang, {session?.user?.name || "Pegawai"}!
          </h2>
          <p className="text-xs sm:text-sm text-slate-200 mt-1">
            NIP: {session?.user?.nip} • Divisi: {session?.user?.department || "BAPAS Polewali"}
          </p>
        </div>

        <div className="flex items-center space-x-3 rounded-2xl bg-black/20 p-4 backdrop-blur border border-white/10 self-start sm:self-auto">
          <Clock className="h-8 w-8 text-amber-400" />
          <div>
            <div className="text-2xl font-black tracking-wider text-white">
              {currentTime || "--:--:--"} <span className="text-xs font-semibold text-amber-400">WITA</span>
            </div>
            <p className="text-[11px] text-slate-300">{formatDateID(new Date())}</p>
          </div>
        </div>
      </div>

      {/* Notifikasi Pop-up */}
      {notification && (
        <div
          className={`flex items-center justify-between rounded-2xl p-4 text-xs sm:text-sm font-medium border ${
            notification.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          <div className="flex items-center space-x-2.5">
            {notification.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-xs font-bold underline ml-3"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 gap-3 sm:gap-6 overflow-x-auto whitespace-nowrap pb-0.5">
        <button
          onClick={() => setActiveTab("today")}
          className={`pb-3 text-sm font-bold transition flex items-center gap-2 border-b-2 ${
            activeTab === "today"
              ? "border-primary-600 text-primary-600 dark:text-primary-400"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Clock className="h-4 w-4" />
          Presensi Hari Ini
        </button>
        <button
          onClick={() => setActiveTab("leave")}
          className={`pb-3 text-sm font-bold transition flex items-center gap-2 border-b-2 ${
            activeTab === "leave"
              ? "border-primary-600 text-primary-700 dark:text-primary-300 font-extrabold"
              : "border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          }`}
        >
          <FileText className="h-4 w-4" />
          Pengajuan Izin / Cuti
        </button>
        <button
          onClick={() => setActiveTab("history")}
          className={`pb-3 text-sm font-bold transition flex items-center gap-2 border-b-2 ${
            activeTab === "history"
              ? "border-primary-600 text-primary-600 dark:text-primary-400"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <History className="h-4 w-4" />
          Riwayat Bulanan
        </button>

        <Link
          href="/laporan-kegiatan"
          className="pb-3 text-sm font-bold text-amber-600 hover:text-amber-700 dark:text-amber-400 flex items-center gap-2 border-b-2 border-transparent hover:border-amber-500 transition"
        >
          <Camera className="h-4 w-4" />
          <span>Foto Laporan Litmas</span>
          <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[9px] font-black text-slate-950">
            GPS
          </span>
        </Link>
      </div>

      {/* Quick Action Banner Foto Laporan Lapangan */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-amber-500/5 border border-amber-500/30 p-5 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20 font-bold">
            <Camera className="h-6 w-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Tugas Litmas atau Bekerja di Luar Kantor?
              </h3>
              <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                Fitur Baru
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Ambil foto laporan kegiatan lapangan ber-watermark resmi: Logo Kemenimipas, Koordinat GPS, Waktu, & Klien.
            </p>
          </div>
        </div>
        <Link
          href="/laporan-kegiatan"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 px-5 py-2.5 text-xs font-bold shadow-md shadow-amber-500/20 transition active:scale-95"
        >
          <Camera className="h-4 w-4" />
          <span>Buka Kamera Laporan</span>
        </Link>
      </div>

      {/* TAB 1: PRESENSI HARI INI */}
      {activeTab === "today" && (
        <div className="space-y-6">
          {/* KARTU PILIHAN LOKASI & PENUGASAN PRESENSI */}
          <Card className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md">
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <div className="p-2 rounded-xl bg-primary-100 text-primary-800 dark:bg-primary-950/80 dark:text-primary-300">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle className="text-base font-black text-slate-900 dark:text-white">
                      Lokasi & Jenis Penugasan Presensi
                    </CardTitle>
                    <CardDescription className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Pilih pos penempatan kerja atau mode tugas luar / litmas
                    </CardDescription>
                  </div>
                </div>

                {selectedOfficeId === "DINAS_LUAR" ? (
                  <span className="self-start sm:self-auto text-xs font-extrabold px-3 py-1 rounded-full bg-sky-100 text-sky-800 border border-sky-300 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-700">
                    ● Izin Otomatis Aktif
                  </span>
                ) : (
                  <span className="self-start sm:self-auto text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-700">
                    ● Radius Geofence Aktif
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-1">
              {/* Opsi Radio / Tombol Lokasi */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {[
                  { id: "POLEWALI", label: "Kantor Induk Polewali", desc: "Polewali Mandar", icon: Building2 },
                  { id: "MAMUJU", label: "Pos BAPAS Mamuju", desc: "Kab. Mamuju", icon: Building2 },
                  { id: "PASANGKAYU", label: "Pos BAPAS Pasangkayu", desc: "Kab. Pasangkayu", icon: Building2 },
                  { id: "MAMASA", label: "Pos BAPAS Mamasa", desc: "Kab. Mamasa", icon: Building2 },
                  { id: "DINAS_LUAR", label: "Tugas Luar / Litmas", desc: "Di Luar Kantor", icon: Briefcase },
                ].map((item) => {
                  const IconComp = item.icon;
                  const isSelected = selectedOfficeId === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedOfficeId(item.id)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                        item.id === "DINAS_LUAR" ? "col-span-2 sm:col-span-1" : "col-span-1"
                      } ${
                        isSelected
                          ? item.id === "DINAS_LUAR"
                            ? "bg-sky-50 dark:bg-sky-950/60 border-sky-500 ring-2 ring-sky-500/30 text-sky-900 dark:text-sky-200 font-black shadow"
                            : "bg-emerald-50 dark:bg-emerald-950/60 border-emerald-500 ring-2 ring-emerald-500/30 text-emerald-900 dark:text-emerald-200 font-black shadow"
                          : "bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                      }`}
                    >
                      <IconComp className={`h-5 w-5 mb-1.5 ${
                        isSelected
                          ? item.id === "DINAS_LUAR" ? "text-sky-600 dark:text-sky-400" : "text-emerald-600 dark:text-emerald-400"
                          : "text-slate-400"
                      }`} />
                      <span className="text-xs leading-tight">{item.label}</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</span>
                    </button>
                  );
                })}
              </div>

              {/* Sub-Panel jika Tugas Luar / Litmas dipilih */}
              {selectedOfficeId === "DINAS_LUAR" && (
                <div className="p-4 rounded-2xl bg-sky-50/80 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 space-y-3 animate-in fade-in duration-200">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <span className="text-xs font-black text-sky-900 dark:text-sky-200">
                      PILIH KETERANGAN TUGAS DI LUAR KANTOR (LITMAS / SIDANG / LAPANGAN)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-extrabold text-slate-800 dark:text-slate-200 mb-1">
                        Kategori Kegiatan Tugas Luar
                      </label>
                      <select
                        value={dutyNotes}
                        onChange={(e) => setDutyNotes(e.target.value)}
                        className="w-full rounded-xl border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white px-3 py-2 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-sm"
                      >
                        <option value="Litmas Penelitian Kemasyarakatan">Litmas Penelitian Kemasyarakatan</option>
                        <option value="Pendampingan Klien / Anak Berhadapan Hukum (ABH)">Pendampingan Klien / Anak (ABH)</option>
                        <option value="Sidang Pengadilan / Sidang TPP">Sidang Pengadilan / Sidang TPP</option>
                        <option value="Kunjungan Rumah / Home Visit Klien">Kunjungan Rumah / Home Visit Klien</option>
                        <option value="Pengawasan Klien Pemasyarakatan">Pengawasan Klien Pemasyarakatan</option>
                        <option value="Koordinasi APH / Instansi Terkait">Koordinasi APH / Instansi Terkait</option>
                        <option value="Tugas di Pos BAPAS Mamuju / Pasangkayu / Mamasa">Tugas di Pos BAPAS</option>
                        <option value="LAINNYA">Lainnya (Ketik Manual)...</option>
                      </select>
                    </div>

                    {dutyNotes === "LAINNYA" && (
                      <div>
                        <label className="block text-[11px] font-extrabold text-slate-800 dark:text-slate-200 mb-1">
                          Tuliskan Keterangan Tugas Luar
                        </label>
                        <Input
                          type="text"
                          placeholder="Misal: Litmas di Rutan Mamuju / Lapas..."
                          value={customDutyText}
                          onChange={(e) => setCustomDutyText(e.target.value)}
                          className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-sky-300 dark:border-sky-700 text-xs font-medium"
                        />
                      </div>
                    )}
                  </div>

                  <p className="text-[11px] text-sky-800 dark:text-sky-300 font-medium">
                    ✨ <strong>Izin Otomatis:</strong> Anda dapat langsung melakukan presensi masuk & pulang di lokasi tugas luar. Sistem secara otomatis mencatat izin Dinas Luar yang sah beserta titik koordinat GPS dan foto selfie Anda.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Komponen Geofencing Realtime */}
          <GeofenceIndicator
            office={officeLocation}
            isDutyOutside={selectedOfficeId === "DINAS_LUAR"}
            dutyNotes={selectedOfficeId === "DINAS_LUAR" ? (dutyNotes === "LAINNYA" ? customDutyText : dutyNotes) : ""}
            onLocationUpdate={(coords) => setCurrentCoords(coords)}
          />

          {/* Kartu Tombol Cepat Presensi */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Absen Masuk */}
            <Card className="relative overflow-hidden border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-emerald-500" />
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <LogIn className="h-5 w-5 text-emerald-600" />
                    <CardTitle className="text-slate-900 dark:text-white font-bold">
                      {selectedOfficeId === "DINAS_LUAR" ? "Absen Masuk (Tugas Luar / Litmas)" : "Absen Masuk"}
                    </CardTitle>
                  </div>
                  {todayAttendance?.timeIn ? (
                    <Badge variant="success">Sudah Absen</Badge>
                  ) : (
                    <Badge variant="secondary">Belum Absen</Badge>
                  )}
                </div>
                <CardDescription className="text-slate-600 dark:text-slate-400 font-medium">
                  {selectedOfficeId === "DINAS_LUAR"
                    ? "Presensi dinas luar / litmas dari lokasi lapangan"
                    : `Jadwal masuk kantor maksimal pukul 08:00 WITA (${officeLocation.name})`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {todayAttendance?.timeIn ? (
                  <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 p-4 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                        Waktu Masuk:
                      </span>
                      <div className="text-2xl font-black text-emerald-900 dark:text-emerald-100">
                        {formatTime(todayAttendance.timeIn)} WITA
                      </div>
                      <div className="mt-1">
                        {getStatusBadge(todayAttendance.status)}
                      </div>
                    </div>
                    {todayAttendance.photoIn && (
                      <img
                        src={todayAttendance.photoIn}
                        alt="Foto Selfie Masuk"
                        className="h-16 w-16 rounded-xl object-cover border-2 border-emerald-300 dark:border-emerald-700 shadow-sm"
                      />
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      {selectedOfficeId === "DINAS_LUAR"
                        ? "Pastikan GPS aktif dan wajah terlihat jelas saat mengambil foto selfie tugas lapangan."
                        : `Pastikan Anda berada di area ${officeLocation.name} dan izinkan akses kamera selfie sebelum menekan tombol.`}
                    </p>
                    <Button
                      className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-md transition active:scale-95"
                      onClick={() => setCameraType("check-in")}
                      disabled={!currentCoords || (!currentCoords.isInside && selectedOfficeId !== "DINAS_LUAR")}
                    >
                      <Camera className="mr-2 h-5 w-5" />
                      {selectedOfficeId === "DINAS_LUAR"
                        ? "Ambil Selfie & Absen Masuk (Tugas Luar)"
                        : "Ambil Selfie & Absen Masuk"}
                    </Button>
                    {(!currentCoords || !currentCoords.isInside) && selectedOfficeId !== "DINAS_LUAR" && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center dark:border-amber-900 dark:bg-amber-950/40">
                        <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                          {currentCoords
                            ? `* Berada di luar radius kantor (${currentCoords.distance}m > ${officeLocation.radiusMeters}m).`
                            : "* GPS belum mendeteksi lokasi atau izin akses ditolak."}
                        </p>
                        <button
                          type="button"
                          onClick={handleUseOfficeCoords}
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline dark:text-emerald-400"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          Set Lokasi ke Area Kantor (Aktifkan Tombol Selfie)
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Absen Pulang */}
            <Card className="relative overflow-hidden border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-sky-500" />
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <LogOut className="h-5 w-5 text-sky-600" />
                    <CardTitle className="text-slate-900 dark:text-white font-bold">
                      {selectedOfficeId === "DINAS_LUAR" ? "Absen Pulang (Tugas Luar / Litmas)" : "Absen Pulang"}
                    </CardTitle>
                  </div>
                  {todayAttendance?.timeOut ? (
                    <Badge variant="info">Sudah Pulang</Badge>
                  ) : todayAttendance?.timeIn ? (
                    <Badge variant="secondary">Siap Pulang</Badge>
                  ) : (
                    <Badge variant="outline">Menunggu Masuk</Badge>
                  )}
                </div>
                <CardDescription className="text-slate-600 dark:text-slate-400 font-medium">
                  {selectedOfficeId === "DINAS_LUAR"
                    ? "Presensi kepulangan dari lokasi tugas lapangan / litmas"
                    : `Jadwal kepulangan kantor mulai pukul 16:30 WITA (${officeLocation.name})`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {todayAttendance?.timeOut ? (
                  <div className="rounded-2xl bg-sky-50/70 dark:bg-sky-950/40 p-4 border border-sky-200 dark:border-sky-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-semibold text-sky-800 dark:text-sky-300">
                        Waktu Pulang:
                      </span>
                      <div className="text-2xl font-black text-sky-900 dark:text-sky-100">
                        {formatTime(todayAttendance.timeOut)} WITA
                      </div>
                      <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 block font-medium">
                        Presensi hari ini telah lengkap.
                      </span>
                    </div>
                    {todayAttendance.photoOut && (
                      <img
                        src={todayAttendance.photoOut}
                        alt="Foto Selfie Pulang"
                        className="h-16 w-16 rounded-xl object-cover border-2 border-sky-300 dark:border-sky-700 shadow-sm"
                      />
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      {todayAttendance?.timeIn
                        ? "Ambil foto selfie di lokasi untuk menyelesaikan presensi pulang hari ini."
                        : "Absen pulang hanya dapat dilakukan apabila Anda telah melakukan absen masuk hari ini."}
                    </p>
                    <Button
                      className="w-full h-12 bg-sky-600 hover:bg-sky-700 text-white font-black text-sm shadow-md transition active:scale-95"
                      onClick={() => setCameraType("check-out")}
                      disabled={
                        !todayAttendance?.timeIn ||
                        !currentCoords ||
                        (!currentCoords.isInside && selectedOfficeId !== "DINAS_LUAR")
                      }
                    >
                      <Camera className="mr-2 h-5 w-5" />
                      {selectedOfficeId === "DINAS_LUAR"
                        ? "Ambil Selfie & Absen Pulang (Tugas Luar)"
                        : "Ambil Selfie & Absen Pulang"}
                    </Button>
                    {!todayAttendance?.timeIn && (
                      <p className="text-[11px] text-center text-slate-500 dark:text-slate-400 font-medium">
                        * Anda belum melakukan absen masuk hari ini.
                      </p>
                    )}
                    {todayAttendance?.timeIn && (!currentCoords || !currentCoords.isInside) && selectedOfficeId !== "DINAS_LUAR" && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-center dark:border-amber-900 dark:bg-amber-950/40">
                        <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                          {currentCoords
                            ? `* Berada di luar radius kantor (${currentCoords.distance}m > ${officeLocation.radiusMeters}m).`
                            : "* GPS belum mendeteksi lokasi atau izin akses ditolak."}
                        </p>
                        <button
                          type="button"
                          onClick={handleUseOfficeCoords}
                          className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-sky-700 hover:text-sky-800 hover:underline dark:text-sky-400"
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          Set Lokasi ke Area Kantor (Aktifkan Tombol Selfie)
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: PENGAJUAN IZIN / CUTI */}
      {activeTab === "leave" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Pengajuan */}
          <Card className="lg:col-span-1 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md">
            <CardHeader>
              <CardTitle className="text-lg font-black text-slate-900 dark:text-white">
                Form Permohonan Izin
              </CardTitle>
              <CardDescription className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Ajukan izin, cuti, sakit, atau tugas dinas luar kantor
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitLeave} className="space-y-4">
                <div>
                  <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-100 mb-1.5">
                    Jenis Pengajuan
                  </label>
                  <select
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                    value={leaveForm.type}
                    onChange={(e) =>
                      setLeaveForm((prev) => ({ ...prev, type: e.target.value }))
                    }
                  >
                    <option value="IZIN" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Izin Pribadi</option>
                    <option value="SAKIT" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Sakit (Keterangan Dokter)</option>
                    <option value="CUTI" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Cuti Tahunan / Alasan Penting</option>
                    <option value="DINAS_LUAR" className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">Dinas Luar / Tugas Lapangan</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-100 mb-1.5">
                      Mulai Tanggal
                    </label>
                    <Input
                      type="date"
                      className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-300 dark:border-slate-700 font-semibold"
                      value={leaveForm.startDate}
                      onChange={(e) =>
                        setLeaveForm((prev) => ({
                          ...prev,
                          startDate: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-100 mb-1.5">
                      Sampai Tanggal
                    </label>
                    <Input
                      type="date"
                      className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-300 dark:border-slate-700 font-semibold"
                      value={leaveForm.endDate}
                      onChange={(e) =>
                        setLeaveForm((prev) => ({
                          ...prev,
                          endDate: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-100 mb-1.5">
                    Alasan / Keperluan
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Tuliskan keterangan dan alasan pengajuan secara jelas..."
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 p-3.5 text-sm font-medium focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 shadow-sm"
                    value={leaveForm.reason}
                    onChange={(e) =>
                      setLeaveForm((prev) => ({
                        ...prev,
                        reason: e.target.value,
                      }))
                    }
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-100 mb-1.5">
                    Lampiran Bukti (Surat Dokter/Surat Tugas)
                  </label>
                  <Input
                    type="file"
                    accept="image/*,.pdf"
                    className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-300 dark:border-slate-700"
                    onChange={handleFileUpload}
                  />
                  {isUploadingFile && (
                    <p className="mt-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Mengunggah file bukti...
                    </p>
                  )}
                  {leaveForm.attachmentUrl && (
                    <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400 font-bold">
                      ✓ File terlampir berhasil diunggah
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={isSubmittingLeave || isUploadingFile}
                  className="w-full font-bold shadow-md"
                >
                  <Send className="mr-2 h-4 w-4" />
                  {isSubmittingLeave ? "Mengirim Pengajuan..." : "Kirim Pengajuan Izin"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Daftar Riwayat Pengajuan Izin */}
          <Card className="lg:col-span-2 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md">
            <CardHeader>
              <CardTitle className="text-lg font-black text-slate-900 dark:text-white">
                Riwayat Pengajuan Saya
              </CardTitle>
              <CardDescription className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Daftar permohonan izin yang pernah Anda ajukan dan status verifikasinya
              </CardDescription>
            </CardHeader>
            <CardContent>
              {myLeaves.length === 0 ? (
                <div className="text-center py-12 text-slate-500 dark:text-slate-400 text-sm font-semibold">
                  Belum ada riwayat pengajuan izin.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-bold bg-slate-50 dark:bg-slate-800/80">
                        <th className="py-3 px-3 rounded-l-lg">Tipe</th>
                        <th className="py-3 px-3">Periode</th>
                        <th className="py-3 px-3">Alasan</th>
                        <th className="py-3 px-3">Bukti</th>
                        <th className="py-3 px-3 rounded-r-lg">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {myLeaves.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                          <td className="py-3 px-3 font-extrabold text-slate-900 dark:text-white">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700">
                              {item.type}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-slate-800 dark:text-slate-200 font-semibold whitespace-nowrap">
                            {formatShortDate(item.startDate)} s/d {formatShortDate(item.endDate)}
                          </td>
                          <td className="py-3 px-3 text-slate-800 dark:text-slate-200 font-medium max-w-xs break-words">
                            {item.reason}
                          </td>
                          <td className="py-3 px-3">
                            {item.attachmentUrl ? (
                              <a
                                href={item.attachmentUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-primary-600 dark:text-primary-400 underline font-bold hover:text-primary-800"
                              >
                                Lihat File
                              </a>
                            ) : (
                              <span className="text-slate-400 dark:text-slate-500 italic">-</span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            {getLeaveStatusBadge(item.status)}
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
      )}

      {/* TAB 3: RIWAYAT BULANAN */}
      {activeTab === "history" && (
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <CardTitle>Riwayat Presensi Bulanan</CardTitle>
                <CardDescription>
                  Rekapitulasi kehadiran dan kedisiplinan kerja per bulan
                </CardDescription>
              </div>

              {/* Filter Bulan dan Tahun */}
              <div className="flex items-center gap-2">
                <select
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-1.5 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                >
                  {[
                    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
                    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
                  ].map((monthName, idx) => (
                    <option key={idx + 1} value={idx + 1} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">
                      {monthName}
                    </option>
                  ))}
                </select>

                <select
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white px-3 py-1.5 text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary-500 shadow-sm"
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                >
                  {[2024, 2025, 2026, 2027].map((yr) => (
                    <option key={yr} value={yr} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">
                      {yr}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoadingHistory ? (
              <div className="py-12 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
                Memuat riwayat kehadiran...
              </div>
            ) : historyRecords.length === 0 ? (
              <div className="py-12 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
                Tidak ada catatan presensi pada bulan yang dipilih.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold bg-slate-50 dark:bg-slate-800/80">
                      <th className="py-3 px-3 rounded-l-lg">Tanggal</th>
                      <th className="py-3 px-3">Jam Masuk</th>
                      <th className="py-3 px-3">Jam Pulang</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 rounded-r-lg">Foto Presensi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {historyRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                        <td className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                          {formatDateID(rec.date)}
                        </td>
                        <td className="py-3 px-3 text-slate-800 dark:text-slate-200 font-mono font-medium">
                          {rec.timeIn ? formatTime(rec.timeIn) : "-"}
                        </td>
                        <td className="py-3 px-3 text-slate-800 dark:text-slate-200 font-mono font-medium">
                          {rec.timeOut ? formatTime(rec.timeOut) : "-"}
                        </td>
                        <td className="py-3 px-3">{getStatusBadge(rec.status)}</td>
                        <td className="py-3 px-3">
                          <div className="flex gap-2">
                            {rec.photoIn && (
                              <a
                                href={rec.photoIn}
                                target="_blank"
                                rel="noreferrer"
                                title="Foto Masuk"
                              >
                                <img
                                  src={rec.photoIn}
                                  alt="Foto Masuk"
                                  className="h-9 w-9 rounded-lg object-cover border border-slate-200"
                                />
                              </a>
                            )}
                            {rec.photoOut && (
                              <a
                                href={rec.photoOut}
                                target="_blank"
                                rel="noreferrer"
                                title="Foto Pulang"
                              >
                                <img
                                  src={rec.photoOut}
                                  alt="Foto Pulang"
                                  className="h-9 w-9 rounded-lg object-cover border border-slate-200"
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
      )}

      {/* Modal Kamera Selfie */}
      <CameraModal
        isOpen={cameraType !== null}
        onClose={() => setCameraType(null)}
        onCapture={handleCapturePhoto}
        title={
          cameraType === "check-in"
            ? "Selfie Presensi Masuk BAPAS"
            : "Selfie Presensi Pulang BAPAS"
        }
        isSubmitting={isSubmittingAttendance}
        userInfo={{
          name: session?.user?.name || "",
          nip: session?.user?.nip || "",
          department: session?.user?.department || "",
        }}
        locationInfo={{
          latitude: currentCoords?.latitude || officeLocation.latitude,
          longitude: currentCoords?.longitude || officeLocation.longitude,
          address: officeLocation.name || "Kantor BAPAS Kelas II Polewali",
        }}
        attendanceType={cameraType === "check-in" ? "MASUK" : "PULANG"}
      />
    </div>
  );
}

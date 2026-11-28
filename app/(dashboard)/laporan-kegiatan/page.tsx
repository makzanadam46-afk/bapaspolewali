"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { useSession } from "next-auth/react";
import {
  Camera,
  MapPin,
  Calendar,
  Clock,
  User,
  Download,
  Trash2,
  ExternalLink,
  Search,
  Filter,
  FileCheck,
  Building,
  RefreshCw,
  PlusCircle,
  Eye,
  AlertCircle,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { FieldCameraModal } from "@/components/reports/FieldCameraModal";

export default function LaporanKegiatanPage() {
  const { data: session } = useSession();
  const [reports, setReports] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);

  const fetchReports = async () => {
    setIsLoading(true);
    try {
      const url =
        selectedCategory !== "ALL"
          ? `/api/activity-reports?category=${selectedCategory}`
          : `/api/activity-reports`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) {
        setReports(data.reports || []);
      }
    } catch (err) {
      console.error("Gagal mengambil data laporan:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (session?.user) {
      fetchReports();
    }
  }, [session, selectedCategory]);

  const handleDelete = async (id: string) => {
    if (!confirm("Apakah Anda yakin ingin menghapus foto laporan ini?")) return;

    try {
      const res = await fetch(`/api/activity-reports?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setReports((prev) => prev.filter((r) => r.id !== id));
      } else {
        const data = await res.json();
        alert(data.error || "Gagal menghapus laporan");
      }
    } catch (err) {
      alert("Terjadi kesalahan saat menghapus");
    }
  };

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case "LITMAS":
        return <Badge variant="warning" className="font-bold">LITMAS</Badge>;
      case "PENDAMPINGAN":
        return <Badge variant="purple" className="font-bold">PENDAMPINGAN ABH</Badge>;
      case "PENGAWASAN":
        return <Badge variant="info" className="font-bold">PENGAWASAN</Badge>;
      default:
        return <Badge variant="secondary" className="font-bold">DINAS LUAR</Badge>;
    }
  };

  const filteredReports = reports.filter((r) => {
    const query = searchQuery.toLowerCase();
    const titleMatch = r.title.toLowerCase().includes(query);
    const clientMatch = r.clientName?.toLowerCase().includes(query);
    const officerMatch = r.user?.name?.toLowerCase().includes(query);
    const addressMatch = r.address?.toLowerCase().includes(query);
    return titleMatch || clientMatch || officerMatch || addressMatch;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="rounded-lg bg-amber-100 p-1.5 text-amber-800 font-bold dark:bg-amber-950/60 dark:text-amber-300">
              <Camera className="h-4 w-4" />
            </span>
            <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Laporan Foto Lapangan (Litmas & Luar Kantor)
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Dokumentasi tugas luar kantor ber-watermark resmi: Logo Kemenimipas, Titik Koordinat GPS, Waktu, & Keterangan
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setIsCameraOpen(true)}
          className="w-full sm:w-auto rounded-2xl h-12 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold px-6 shadow-lg shadow-amber-500/20 active:scale-95 transition"
        >
          <Camera className="mr-2 h-5 w-5" />
          <span>Ambil Foto Laporan</span>
        </Button>
      </div>

      {/* Filter & Search Bar - Horizontally Scrollable on Mobile */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 w-full sm:w-auto no-scrollbar">
          <button
            onClick={() => setSelectedCategory("ALL")}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              selectedCategory === "ALL"
                ? "bg-primary-900 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300"
            }`}
          >
            Semua ({reports.length})
          </button>
          <button
            onClick={() => setSelectedCategory("LITMAS")}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              selectedCategory === "LITMAS"
                ? "bg-amber-500 text-slate-950 shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300"
            }`}
          >
            Litmas
          </button>
          <button
            onClick={() => setSelectedCategory("PENDAMPINGAN")}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              selectedCategory === "PENDAMPINGAN"
                ? "bg-purple-600 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300"
            }`}
          >
            Pendampingan ABH
          </button>
          <button
            onClick={() => setSelectedCategory("PENGAWASAN")}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              selectedCategory === "PENGAWASAN"
                ? "bg-sky-600 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300"
            }`}
          >
            Pengawasan Klien
          </button>
          <button
            onClick={() => setSelectedCategory("DINAS_LUAR")}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
              selectedCategory === "DINAS_LUAR"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300"
            }`}
          >
            Dinas Luar
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Cari tugas, klien, petugas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-white border border-slate-200 dark:bg-slate-900 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Gallery Cards */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center p-12 text-slate-400">
          <RefreshCw className="h-8 w-8 animate-spin mb-3 text-primary-600" />
          <p className="text-xs">Memuat galeri laporan lapangan...</p>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/50 p-12 text-center dark:border-slate-800 dark:bg-slate-900/50">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 mb-4 dark:bg-amber-950/40">
            <Camera className="h-8 w-8" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-white">
            Belum Ada Laporan Lapangan
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1 mb-5 dark:text-slate-400">
            Gunakan tombol di bawah untuk mengambil foto ber-watermark saat melakukan Litmas atau tugas luar kantor.
          </p>
          <Button
            type="button"
            onClick={() => setIsCameraOpen(true)}
            className="rounded-xl bg-primary-700 hover:bg-primary-800 text-white font-bold text-xs"
          >
            <Camera className="mr-1.5 h-4 w-4" />
            <span>Mulai Foto Laporan Lapangan</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredReports.map((report) => (
            <div
              key={report.id}
              className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900 flex flex-col"
            >
              {/* Image Preview with Watermark */}
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-950 cursor-pointer" onClick={() => setPreviewPhoto(report.photoUrl)}>
                <img
                  src={report.photoUrl}
                  alt={report.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <div className="absolute top-3 left-3">
                  {getCategoryBadge(report.category)}
                </div>
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition backdrop-blur-[2px]">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-xs font-bold text-slate-900 shadow">
                    <Eye className="h-3.5 w-3.5" />
                    <span>Lihat Ukuran Penuh</span>
                  </span>
                </div>
              </div>

              {/* Report Information */}
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    {report.title}
                  </h4>
                  {report.clientName && (
                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 mt-0.5">
                      Klien / Sasaran: {report.clientName}
                    </p>
                  )}
                  {report.notes && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 line-clamp-2 bg-slate-50 dark:bg-slate-800/50 p-2 rounded-xl">
                      "{report.notes}"
                    </p>
                  )}
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-primary-600 shrink-0" />
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {report.user?.name}
                    </span>
                    <span>• NIP: {report.user?.nip || "-"}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span>
                      {new Date(report.createdAt).toLocaleString("id-ID", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      WITA
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 truncate">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{report.address || "Area Lapangan"}</span>
                    </div>
                    <a
                      href={`https://www.google.com/maps?q=${report.latitude},${report.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-emerald-600 hover:text-emerald-700 font-bold flex items-center gap-0.5 hover:underline"
                      title="Buka titik koordinat di Google Maps"
                    >
                      <span>Maps</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                  <a
                    href={report.photoUrl}
                    download={`Foto_Laporan_${report.id}.jpg`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary-700 hover:text-primary-800 dark:text-primary-400"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Unduh Foto</span>
                  </a>

                  {(session?.user?.role === "ADMIN" ||
                    session?.user?.role === "HEAD" ||
                    session?.user?.id === report.userId) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(report.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Hapus</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Kamera Lapangan */}
      <FieldCameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onSuccess={() => fetchReports()}
        userInfo={{
          id: session?.user?.id,
          name: session?.user?.name || undefined,
          nip: session?.user?.nip,
          department: session?.user?.department || undefined,
        }}
      />

      {/* Lightbox / Preview Full Size */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setPreviewPhoto(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl">
            <img
              src={previewPhoto}
              alt="Preview Penuh Laporan Litmas"
              className="max-h-[85vh] w-auto object-contain rounded-xl shadow-2xl"
            />
            <button
              onClick={() => setPreviewPhoto(null)}
              className="absolute top-3 right-3 rounded-full bg-black/60 p-2 text-white hover:bg-black/80 transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

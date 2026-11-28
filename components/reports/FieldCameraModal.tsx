"use client";

import React, { useRef, useState, useEffect } from "react";
import Image from "next/image";
import {
  Camera,
  RefreshCw,
  X,
  Check,
  FlipHorizontal,
  MapPin,
  Clock,
  User,
  FileText,
  Download,
  Upload,
  AlertCircle,
  Loader2,
  Send,
  Navigation,
  Image as ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface FieldCameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  userInfo: {
    id?: string;
    name?: string;
    nip?: string;
    department?: string;
  };
}

const loadImg = (src: string): Promise<HTMLImageElement | null> => {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
};

export function FieldCameraModal({
  isOpen,
  onClose,
  onSuccess,
  userInfo,
}: FieldCameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [stream, setStream] = useState<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<"environment" | "user">("environment");
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState("Litmas Kunjungan Rumah (Home Visit)");
  const [category, setCategory] = useState("LITMAS");
  const [clientName, setClientName] = useState("");
  const [notes, setNotes] = useState("");
  const [address, setAddress] = useState("Polewali Mandar, Sulawesi Barat");

  // GPS Coordinates
  const [coords, setCoords] = useState<{
    latitude: number;
    longitude: number;
    accuracy?: number;
  }>({
    latitude: -3.4328,
    longitude: 119.3421,
  });
  const [isLocating, setIsLocating] = useState(false);

  // Geolocation fetching
  const fetchLocation = () => {
    if (!navigator.geolocation) return;
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCoords({
          latitude: lat,
          longitude: lng,
          accuracy: pos.coords.accuracy,
        });
        setIsLocating(false);

        // Reverse geocoding via OpenStreetMap
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
            { headers: { "Accept-Language": "id" } }
          );
          if (res.ok) {
            const data = await res.json();
            if (data.display_name) {
              const parts = data.display_name.split(",");
              const shortAddr = parts.slice(0, 4).join(",").trim();
              setAddress(shortAddr || data.display_name);
            }
          }
        } catch {
          // Tetap gunakan default jika offline
        }
      },
      (err) => {
        console.warn("Geolocation warning:", err.message);
        setIsLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      });

      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err: any) {
      console.error("Camera access error:", err);
      setCameraError(
        "Kamera tidak dapat diakses langsung. Anda dapat memilih foto dari galeri HP di bawah."
      );
    }
  };

  useEffect(() => {
    if (isOpen) {
      setCapturedImage(null);
      fetchLocation();
      startCamera();
    } else {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
        setStream(null);
      }
    }

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [isOpen, facingMode]);

  // Fungsi menggambar Watermark Resmi pada Canvas
  const drawWatermark = async (sourceImage: HTMLVideoElement | HTMLImageElement, isVideo: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    let width = isVideo
      ? (sourceImage as HTMLVideoElement).videoWidth || 1280
      : (sourceImage as HTMLImageElement).naturalWidth || 1280;
    let height = isVideo
      ? (sourceImage as HTMLVideoElement).videoHeight || 960
      : (sourceImage as HTMLImageElement).naturalHeight || 960;

    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Load Logos
    const [logo1, logo2] = await Promise.all([
      loadImg("/logo-kemenimipas.jpg"),
      loadImg("/logo-pemasyarakatan.png"),
    ]);

    ctx.save();
    if (isVideo && facingMode === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(sourceImage, 0, 0, width, height);
    ctx.restore();

    // Responsive scaling based on dimensions
    const minDim = Math.min(width, height);
    const isPortrait = height > width;

    // 1. TOP HEADER BANNER (KOP RESMI)
    const headerHeight = Math.max(76, Math.round(height * (isPortrait ? 0.10 : 0.13)));
    ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
    ctx.fillRect(0, 0, width, headerHeight);

    // Border Emas Bawah Kop
    ctx.fillStyle = "#EAB308";
    ctx.fillRect(0, headerHeight - 4, width, 4);

    // Render Logo 1 (Kiri)
    const logoSize = Math.max(42, Math.round(headerHeight * 0.70));
    const logoY = Math.round((headerHeight - logoSize) / 2);

    if (logo1 && logo1.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(16 + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(logo1, 16, logoY, logoSize, logoSize);
      ctx.restore();
    }

    // Render Logo 2 (Kanan)
    if (logo2 && logo2.naturalWidth > 0) {
      ctx.drawImage(logo2, width - 16 - logoSize, logoY, logoSize, logoSize);
    }

    // Teks Header Kop (Center)
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const titleFont = Math.max(10, Math.round(minDim * 0.026));
    ctx.font = `bold ${titleFont}px sans-serif`;
    ctx.fillStyle = "#FEF08A";
    ctx.fillText("KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN RI", width / 2, headerHeight * 0.28);

    ctx.font = `bold ${titleFont + 4}px sans-serif`;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText("BAPAS KELAS II POLEWALI", width / 2, headerHeight * 0.58);

    ctx.font = `bold ${titleFont - 1}px sans-serif`;
    ctx.fillStyle = "#38BDF8";
    ctx.fillText("LAPORAN KEGIATAN LUAR KANTOR / LITMAS", width / 2, headerHeight * 0.84);

    // 2. BOTTOM INFO PANEL (WATERMARK KOORDINAT, WAKTU & DATA LAPANGAN)
    const footerHeight = Math.max(140, Math.round(height * (isPortrait ? 0.20 : 0.24)));
    const footerY = height - footerHeight;

    ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
    ctx.fillRect(0, footerY, width, footerHeight);

    // Garis Emas Pembatas Footer
    ctx.fillStyle = "#EAB308";
    ctx.fillRect(0, footerY, width, 3);

    // Data Teks Footer
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    const paddingX = Math.max(18, Math.round(width * 0.035));
    let textY = footerY + 14;
    const lineHeight = Math.max(18, Math.round(footerHeight * 0.165));
    const fontSize = Math.max(11, Math.round(minDim * 0.026));

    // Judul Kegiatan
    ctx.font = `bold ${fontSize + 2}px sans-serif`;
    ctx.fillStyle = "#FEF08A";
    const activityDisplay = clientName
      ? `📌 ${title.toUpperCase()} (Klien: ${clientName})`
      : `📌 ${title.toUpperCase()}`;
    ctx.fillText(activityDisplay, paddingX, textY);
    textY += lineHeight + 2;

    // Petugas & NIP
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText(
      `👤 Petugas: ${userInfo.name || "Petugas BAPAS"} | NIP: ${userInfo.nip || "-"}`,
      paddingX,
      textY
    );
    textY += lineHeight;

    // Tanggal & Waktu WITA
    const now = new Date();
    const formattedDate = now.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
    const formattedTime = now.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.fillStyle = "#38BDF8";
    ctx.fillText(`🕒 Waktu: ${formattedDate} | ${formattedTime} WITA`, paddingX, textY);
    textY += lineHeight;

    // Titik Koordinat GPS
    ctx.font = `bold ${fontSize}px monospace`;
    ctx.fillStyle = "#4ADE80";
    const coordString = `📍 Koordinat: Lat ${coords.latitude.toFixed(6)}, Long ${coords.longitude.toFixed(6)}`;
    ctx.fillText(coordString, paddingX, textY);
    textY += lineHeight;

    // Alamat / Keterangan Lokasi
    ctx.font = `normal ${fontSize - 1}px sans-serif`;
    ctx.fillStyle = "#CBD5E1";
    ctx.fillText(`🏢 Lokasi: ${address || "Polewali Mandar, Sulawesi Barat"}`, paddingX, textY);

    return canvas.toDataURL("image/jpeg", 0.92);
  };

  const handleCaptureFromCamera = async () => {
    if (!videoRef.current) return;
    setIsCapturing(true);
    try {
      const dataUrl = await drawWatermark(videoRef.current, true);
      if (dataUrl) {
        setCapturedImage(dataUrl);
      }
    } catch (err) {
      console.error("Watermark generation error:", err);
    } finally {
      setIsCapturing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const result = event.target?.result as string;
      if (result) {
        const img = await loadImg(result);
        if (img) {
          const stampedUrl = await drawWatermark(img, false);
          if (stampedUrl) {
            setCapturedImage(stampedUrl);
          }
        }
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownload = () => {
    if (!capturedImage) return;
    const link = document.createElement("a");
    link.href = capturedImage;
    link.download = `Foto_Laporan_Litmas_${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSubmit = async () => {
    if (!capturedImage) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/activity-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          clientName,
          notes,
          photoBase64: capturedImage,
          latitude: coords.latitude,
          longitude: coords.longitude,
          address,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan laporan kegiatan");
      }

      alert("Laporan kegiatan luar kantor berhasil disimpan!");
      onSuccess?.();
      onClose();
    } catch (err: any) {
      alert(err.message || "Terjadi kesalahan saat menyimpan laporan");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-0 sm:p-4 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative flex h-full sm:h-auto sm:max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-none sm:rounded-3xl bg-slate-900 border-0 sm:border sm:border-slate-700 shadow-2xl text-white">
        {/* Header Modal - Optimized for Mobile */}
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3 sm:px-6 sm:py-4 bg-slate-950">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <Camera className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white sm:text-base leading-tight">
                Kamera Laporan Lapangan
              </h2>
              <p className="text-[10px] sm:text-xs text-slate-400">
                Watermark GPS & Logo Resmi BAPAS
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content Area - Scrollable on mobile */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 space-y-3">
          {/* Metadata Form: Jenis Kegiatan & Klien */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 rounded-2xl bg-slate-800/80 p-3 sm:p-4 border border-slate-700 text-xs">
            <div>
              <label className="mb-1 block font-bold text-amber-300 text-[11px]">
                Kategori Kegiatan
              </label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  if (e.target.value === "LITMAS") setTitle("Litmas Kunjungan Rumah (Home Visit)");
                  else if (e.target.value === "PENDAMPINGAN") setTitle("Pendampingan Sidang / Diversi ABH");
                  else if (e.target.value === "PENGAWASAN") setTitle("Pengawasan Klien Pemasyarakatan");
                  else setTitle("Tugas Dinas Luar / Koordinasi");
                }}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-white font-medium focus:border-amber-400 focus:outline-none text-xs"
              >
                <option value="LITMAS">Penelitian Kemasyarakatan (Litmas)</option>
                <option value="PENDAMPINGAN">Pendampingan ABH (Sidang/Diversi)</option>
                <option value="PENGAWASAN">Pengawasan & Bimbingan Klien</option>
                <option value="DINAS_LUAR">Tugas Dinas Luar Kantor</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-200 text-[11px]">
                Judul Tugas Lapangan
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Litmas Kunjungan Rumah"
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-white font-medium focus:border-amber-400 focus:outline-none text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block font-bold text-slate-200 text-[11px]">
                Nama Klien / Target (Opsional)
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Contoh: Klien M. Faisal"
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-white font-medium focus:border-amber-400 focus:outline-none text-xs"
              />
            </div>
          </div>

          {/* GPS Info Banner */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-950/40 border border-emerald-800/60 p-2.5 text-[11px] text-emerald-300">
            <div className="flex items-center gap-1.5 truncate">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span className="truncate">
                <strong>GPS:</strong> {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)} • {address}
              </span>
            </div>
            <button
              type="button"
              onClick={fetchLocation}
              disabled={isLocating}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-900/70 px-2 py-0.5 text-[10px] font-bold text-emerald-200 hover:bg-emerald-800 transition shrink-0"
            >
              <RefreshCw className={`h-3 w-3 ${isLocating ? "animate-spin" : ""}`} />
              <span>Perbarui</span>
            </button>
          </div>

          {/* Camera Viewport or Captured Stamped Preview */}
          <div className="relative flex min-h-[300px] sm:min-h-[380px] w-full items-center justify-center overflow-hidden rounded-2xl bg-black border border-slate-800">
            {capturedImage ? (
              // Foto Hasil Watermark
              <div className="relative h-full w-full max-h-[460px] flex items-center justify-center p-2">
                <img
                  src={capturedImage}
                  alt="Laporan Litmas Watermarked"
                  className="max-h-[440px] w-auto rounded-lg object-contain shadow-2xl"
                />
              </div>
            ) : (
              // Live Camera View
              <div className="relative h-full w-full flex items-center justify-center min-h-[300px]">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`max-h-[460px] w-full object-cover ${
                    facingMode === "user" ? "-scale-x-100" : ""
                  }`}
                />

                {/* Grid Overlay */}
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 border border-white/10 opacity-30">
                  <div className="border border-white/10"></div>
                  <div className="border border-white/10"></div>
                  <div className="border border-white/10"></div>
                  <div className="border border-white/10"></div>
                  <div className="border border-white/10"></div>
                  <div className="border border-white/10"></div>
                </div>

                {/* Camera Flip Button (Top Right) */}
                <button
                  type="button"
                  onClick={() =>
                    setFacingMode((prev) =>
                      prev === "environment" ? "user" : "environment"
                    )
                  }
                  className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80 transition shadow-lg active:scale-95"
                  title="Putar Kamera Depan / Belakang"
                >
                  <FlipHorizontal className="h-5 w-5" />
                </button>

                {cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 p-5 text-center text-xs">
                    <AlertCircle className="h-8 w-8 text-amber-400 mb-2" />
                    <p className="text-slate-300 max-w-sm">{cameraError}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Hidden Canvas & File Input */}
          <canvas ref={canvasRef} className="hidden" />
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Catatan Lapangan Saat Foto Terambil */}
          {capturedImage && (
            <div className="rounded-xl bg-slate-800/60 p-2.5 border border-slate-700/80 text-xs">
              <label className="mb-1 block font-bold text-slate-300 text-[11px]">
                Catatan / Keterangan Lapangan:
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tuliskan ringkasan situasi atau hasil Litmas..."
                rows={2}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 p-2 text-white text-xs focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}
        </div>

        {/* Footer Actions - Optimized for Mobile Thumb Navigation */}
        <div className="border-t border-slate-800 bg-slate-950 p-3 sm:px-6">
          {!capturedImage ? (
            <div className="flex items-center justify-between sm:justify-center gap-4 sm:gap-8 px-4">
              {/* Left: Gallery upload */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center text-slate-400 hover:text-white transition active:scale-95"
                title="Pilih dari Galeri HP"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-800 border border-slate-700">
                  <ImageIcon className="h-5 w-5 text-slate-200" />
                </div>
                <span className="text-[10px] mt-1 text-slate-400">Galeri</span>
              </button>

              {/* Center: Large Mobile Camera Shutter Button */}
              <button
                type="button"
                onClick={handleCaptureFromCamera}
                disabled={isCapturing}
                className="group relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-white/80 bg-amber-500 shadow-xl shadow-amber-500/30 transition-transform active:scale-90 hover:scale-105"
                title="Tekan untuk Ambil Foto"
              >
                <div className="h-12 w-12 rounded-full border-2 border-slate-950/20 bg-amber-400 flex items-center justify-center text-slate-950">
                  {isCapturing ? (
                    <Loader2 className="h-6 w-6 animate-spin" />
                  ) : (
                    <Camera className="h-6 w-6" />
                  )}
                </div>
              </button>

              {/* Right: Camera Flip */}
              <button
                type="button"
                onClick={() =>
                  setFacingMode((prev) =>
                    prev === "environment" ? "user" : "environment"
                  )
                }
                className="flex flex-col items-center justify-center text-slate-400 hover:text-white transition active:scale-95"
                title="Ganti Kamera Depan/Belakang"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-800 border border-slate-700">
                  <FlipHorizontal className="h-5 w-5 text-slate-200" />
                </div>
                <span className="text-[10px] mt-1 text-slate-400">Putar</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCapturedImage(null)}
                className="w-full sm:w-auto rounded-xl text-xs bg-slate-800 border-slate-700 hover:bg-slate-700 text-slate-200 h-10"
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                <span>Foto Ulang</span>
              </Button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleDownload}
                  className="flex-1 sm:flex-none rounded-xl text-xs border-amber-500/50 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-semibold h-10"
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  <span>Unduh (.jpg)</span>
                </Button>

                <Button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-1 sm:flex-none rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-10 shadow-lg shadow-emerald-600/20"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <>
                      <Send className="mr-1.5 h-4 w-4" />
                      <span>Kirim Laporan</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

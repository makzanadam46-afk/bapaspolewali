"use client";

import React, { useRef, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Camera, RefreshCw, X, Check, FlipHorizontal, AlertCircle } from "lucide-react";

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCapture: (photoBase64: string) => void;
  title?: string;
  isSubmitting?: boolean;
  userInfo?: {
    name?: string;
    nip?: string;
    department?: string;
  };
  locationInfo?: {
    latitude?: number;
    longitude?: number;
    address?: string;
  };
  attendanceType?: "MASUK" | "PULANG";
}

const loadImg = (src: string): Promise<HTMLImageElement | null> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
};

export function CameraModal({
  isOpen,
  onClose,
  onCapture,
  title = "Ambil Foto Selfie Presensi",
  isSubmitting = false,
  userInfo,
  locationInfo,
  attendanceType = "MASUK",
}: CameraModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [cameraError, setCameraError] = useState<string | null>(null);

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: facingMode,
          width: { ideal: 640 },
          height: { ideal: 640 },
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
        "Gagal mengakses kamera. Pastikan izin kamera telah diberikan di peramban Anda."
      );
    }
  };

  useEffect(() => {
    if (isOpen) {
      setCapturedImage(null);
      startCamera();
    } else {
      // Stop camera tracks when closed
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

  const handleTakeSnapshot = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Preload standard logo assets
    const [logo1, logo2] = await Promise.all([
      loadImg("/logo-kemenimipas.jpg"),
      loadImg("/logo-pemasyarakatan.png"),
    ]);

    ctx.save();
    // Mirror front camera
    if (facingMode === "user") {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    const width = canvas.width;
    const height = canvas.height;

    // --- 1. TOP HEADER BANNER WITH LOGOS ---
    const headerHeight = Math.max(72, Math.round(height * 0.15));
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.fillRect(0, 0, width, headerHeight);

    // Header Gold Border Line
    ctx.fillStyle = "#EAB308";
    ctx.fillRect(0, headerHeight - 3, width, 3);

    // Draw Logo 1 (Kemenimipas) Left
    const logoSize = Math.max(38, Math.round(headerHeight * 0.65));
    const logoY = Math.round((headerHeight - logoSize) / 2);

    if (logo1 && logo1.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(14 + logoSize / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(logo1, 14, logoY, logoSize, logoSize);
      ctx.restore();
    }

    // Draw Logo 2 (Pemasyarakatan) Right
    if (logo2 && logo2.naturalWidth > 0) {
      ctx.drawImage(logo2, width - 14 - logoSize, logoY, logoSize, logoSize);
    }

    // Header Text (Centered)
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = `bold ${Math.max(10, Math.round(width * 0.024))}px sans-serif`;
    ctx.fillStyle = "#FEF08A";
    ctx.fillText("KEMENTERIAN IMIGRASI DAN PEMASYARAKATAN RI", width / 2, headerHeight * 0.28);

    ctx.font = `bold ${Math.max(12, Math.round(width * 0.032))}px sans-serif`;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillText("BAPAS KELAS II POLEWALI", width / 2, headerHeight * 0.58);

    ctx.font = `bold ${Math.max(9, Math.round(width * 0.02))}px sans-serif`;
    ctx.fillStyle = "#94A3B8";
    ctx.fillText("SISTEM PRESENSI GEOFENCING & SELFIE", width / 2, headerHeight * 0.82);

    // --- 2. BOTTOM INFO PANEL BANNER ---
    const footerHeight = Math.max(105, Math.round(height * 0.23));
    const footerY = height - footerHeight;

    ctx.fillStyle = "rgba(15, 23, 42, 0.90)";
    ctx.fillRect(0, footerY, width, footerHeight);

    // Footer Gold Accent Line
    ctx.fillStyle = "#EAB308";
    ctx.fillRect(0, footerY, width, 3);

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    const paddingLeft = 14;
    let currentY = footerY + 10;

    // Line 1: Status Badge & Timestamp
    const typeLabel = attendanceType === "PULANG" ? "● ABSEN PULANG" : "● ABSEN MASUK";
    const badgeColor = attendanceType === "PULANG" ? "#38BDF8" : "#34D399";

    ctx.font = `bold ${Math.max(11, Math.round(width * 0.025))}px sans-serif`;
    ctx.fillStyle = badgeColor;
    ctx.fillText(typeLabel, paddingLeft, currentY);

    // Right-aligned Timestamp
    ctx.textAlign = "right";
    const now = new Date();
    const timeStr = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }) + " WITA";
    const dateStr = now.toLocaleDateString("id-ID", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });
    ctx.fillStyle = "#FEF08A";
    ctx.fillText(`${dateStr} • ${timeStr}`, width - paddingLeft, currentY);

    currentY += Math.max(18, Math.round(height * 0.038));

    // Line 2: Employee Name & NIP
    ctx.textAlign = "left";
    ctx.font = `bold ${Math.max(11, Math.round(width * 0.025))}px sans-serif`;
    ctx.fillStyle = "#FFFFFF";
    const empName = userInfo?.name ? `👤 ${userInfo.name}` : "👤 Pegawai BAPAS";
    const empNip = userInfo?.nip ? `(NIP: ${userInfo.nip})` : "";
    ctx.fillText(`${empName} ${empNip}`, paddingLeft, currentY);

    currentY += Math.max(18, Math.round(height * 0.038));

    // Line 3: Location Name & GPS Coordinates
    ctx.font = `bold ${Math.max(10, Math.round(width * 0.022))}px sans-serif`;
    ctx.fillStyle = "#38BDF8";
    const locName = locationInfo?.address || "Kantor BAPAS Kelas II Polewali";
    const lat = locationInfo?.latitude ? Number(locationInfo.latitude).toFixed(5) : "-3.43280";
    const lng = locationInfo?.longitude ? Number(locationInfo.longitude).toFixed(5) : "119.34210";
    ctx.fillText(`📍 ${locName} [Lat: ${lat}, Long: ${lng}]`, paddingLeft, currentY);

    const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
    setCapturedImage(dataUrl);
  };

  const handleRetake = () => {
    setCapturedImage(null);
  };

  const handleConfirm = () => {
    if (capturedImage) {
      onCapture(capturedImage);
    }
  };

  const toggleFacingMode = () => {
    setFacingMode((prev) => (prev === "user" ? "environment" : "user"));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-2.5 sm:p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl sm:rounded-3xl bg-white shadow-2xl dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
          <div className="flex items-center space-x-2">
            <Camera className="h-5 w-5 text-primary-600" />
            <h3 className="font-bold text-slate-800 dark:text-slate-100">{title}</h3>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Camera Container */}
        <div className="relative aspect-square w-full bg-slate-950 flex items-center justify-center overflow-hidden">
          {cameraError ? (
            <div className="p-6 text-center text-white">
              <AlertCircle className="mx-auto h-12 w-12 text-rose-500 mb-2" />
              <p className="text-sm font-medium">{cameraError}</p>
              <Button
                size="sm"
                variant="outline"
                className="mt-4 text-xs"
                onClick={startCamera}
              >
                Coba Akses Lagi
              </Button>
            </div>
          ) : capturedImage ? (
            <img
              src={capturedImage}
              alt="Hasil Selfie"
              className="h-full w-full object-cover"
            />
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover ${
                  facingMode === "user" ? "scale-x-[-1]" : ""
                }`}
              />
              {/* Selfie Frame Guide Overlay */}
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-64 w-52 rounded-[45%] border-2 border-dashed border-white/60 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
              </div>
              <div className="absolute bottom-3 left-0 right-0 text-center text-xs font-medium text-white/90 drop-shadow-md">
                Posisikan wajah Anda di dalam lingkaran
              </div>
            </>
          )}

          <canvas ref={canvasRef} className="hidden" />
        </div>

        {/* Footer Actions */}
        <div className="border-t border-slate-100 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/50">
          {capturedImage ? (
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleRetake}
                disabled={isSubmitting}
              >
                <RefreshCw className="mr-2 h-4 w-4" />
                Foto Ulang
              </Button>
              <Button
                variant="default"
                className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                onClick={handleConfirm}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Check className="mr-2 h-4 w-4" />
                )}
                Konfirmasi Absen
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between px-2">
              <button
                type="button"
                onClick={toggleFacingMode}
                disabled={!!cameraError}
                className="rounded-full p-2.5 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800 transition"
                title="Ganti Kamera Depan/Belakang"
              >
                <FlipHorizontal className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={handleTakeSnapshot}
                disabled={!!cameraError}
                className="group relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-primary-600 bg-white shadow-lg transition active:scale-95"
              >
                <div className="h-12 w-12 rounded-full bg-primary group-hover:scale-95 transition" />
              </button>

              <div className="w-10" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

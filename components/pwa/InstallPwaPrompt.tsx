"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Download, X, Share, PlusSquare, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";

export function InstallPwaPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    // Cek apakah aplikasi sudah diinstall (berjalan dalam standalone mode)
    const isRunningStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true;

    setIsStandalone(isRunningStandalone);
    if (isRunningStandalone) return;

    // Cek apakah sudah pernah ditutup baru-baru ini
    const dismissedAt = localStorage.getItem("pwa_dismissed_at");
    if (dismissedAt) {
      const daysSinceDismissed =
        (Date.now() - parseInt(dismissedAt, 10)) / (1000 * 60 * 60 * 24);
      if (daysSinceDismissed < 3) return; // Jangan ganggu selama 3 hari
    }

    // Deteksi iOS (Safari)
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIosDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIosDevice);

    if (isIosDevice) {
      // Tunggu 3 detik sebelum menampilkan prompt di iOS
      const timer = setTimeout(() => setShowPrompt(true), 3000);
      return () => clearTimeout(timer);
    }

    // Handler untuk Android / Chrome (beforeinstallprompt)
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setShowPrompt(false);
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem("pwa_dismissed_at", Date.now().toString());
  };

  if (!showPrompt || isStandalone) return null;

  return (
    <div className="fixed bottom-20 left-3 right-3 sm:bottom-6 sm:left-auto sm:right-6 z-50 max-w-sm rounded-3xl bg-slate-900/95 p-4 text-white shadow-2xl backdrop-blur-md border border-amber-500/30 animate-in slide-in-from-bottom-5 duration-300">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-0.5 shadow-md">
            <Image
              src="/logo-kemenimipas.jpg"
              alt="Logo BAPAS Polewali"
              width={44}
              height={44}
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <h4 className="text-xs font-black text-amber-300 uppercase tracking-wider">
              Aplikasi BAPAS Polewali
            </h4>
            <p className="text-[11px] text-slate-300 leading-snug">
              Pasang di layar utama HP Anda agar lebih cepat & tanpa browser!
            </p>
          </div>
        </div>

        <button
          onClick={handleDismiss}
          className="text-slate-400 hover:text-white p-1 rounded-full transition"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {isIOS ? (
        <div className="mt-3 rounded-2xl bg-slate-800/80 p-2.5 text-[11px] text-slate-300 space-y-1 border border-slate-700">
          <p className="font-semibold text-white flex items-center gap-1.5">
            <Smartphone className="h-3.5 w-3.5 text-amber-400" />
            <span>Cara Pasang di iPhone:</span>
          </p>
          <p>
            1. Ketuk ikon <Share className="inline h-3.5 w-3.5 text-sky-400 mx-0.5" /> <strong>Bagikan (Share)</strong> di bar Safari.
          </p>
          <p>
            2. Gulir ke bawah, pilih <PlusSquare className="inline h-3.5 w-3.5 text-emerald-400 mx-0.5" /> <strong>"Tambahkan ke Layar Utama"</strong>.
          </p>
        </div>
      ) : (
        <div className="mt-3 flex items-center gap-2">
          <Button
            type="button"
            onClick={handleInstallClick}
            className="w-full rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold h-9 shadow-md shadow-amber-500/20"
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            <span>Pasang Aplikasi Sekarang</span>
          </Button>
        </div>
      )}
    </div>
  );
}

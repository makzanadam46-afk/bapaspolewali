"use client";

import React, { useState } from "react";
import Image from "next/image";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Building2,
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
  MapPin,
  CheckCircle2,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const res = await signIn("credentials", {
        identifier: identifier.trim(),
        password,
        redirect: false,
      });

      if (res?.error) {
        setErrorMessage(res.error);
        setIsLoading(false);
      } else {
        // Berhasil login, arahkan ke router refresh
        router.refresh();
        router.push("/");
      }
    } catch (err: any) {
      setErrorMessage("Terjadi kesalahan pada sistem saat mencoba masuk.");
      setIsLoading(false);
    }
  };

  const handleQuickFill = (emailVal: string, passVal: string) => {
    setIdentifier(emailVal);
    setPassword(passVal);
    setErrorMessage(null);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-primary-900 to-slate-950 p-4 sm:p-6">
      <div className="w-full max-w-md">
        {/* Header Logo & Title */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex items-center justify-center space-x-3">
            <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-slate-950 p-0.5 shadow-2xl shadow-amber-500/20 ring-4 ring-amber-400/40">
              <Image
                src="/logo-kemenimipas.jpg"
                alt="Logo Kementerian Imigrasi dan Pemasyarakatan"
                width={80}
                height={80}
                className="h-full w-full object-cover"
                priority
              />
            </div>
            <div className="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-2xl border border-white/20 ring-4 ring-white/10">
              <Image
                src="/logo-pemasyarakatan.png"
                alt="Logo Pemasyarakatan"
                width={80}
                height={80}
                className="h-full w-full object-contain"
                priority
              />
            </div>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">
            BAPAS KELAS II POLEWALI
          </h1>
          <p className="mt-1.5 text-xs font-medium text-amber-200/90 sm:text-sm">
            Kementerian Imigrasi dan Pemasyarakatan RI
          </p>
          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-300 backdrop-blur">
            <MapPin className="h-3.5 w-3.5" />
            <span>Presensi Geofencing & Selfie</span>
          </div>
        </div>

        {/* Login Card */}
        <div className="rounded-3xl border border-white/15 bg-white/95 p-6 sm:p-8 shadow-2xl backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Masuk ke Akun Anda
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gunakan NIP atau Email dinas yang telah didaftarkan
            </p>
          </div>

          {errorMessage && (
            <div className="mb-5 flex items-center space-x-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                NIP atau Email
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type="text"
                  placeholder="Contoh: 19850101... atau admin@bapas.go.id"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="pl-10 text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Masukkan kata sandi..."
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10 text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 rounded-xl text-sm font-bold bg-primary-700 hover:bg-primary-800 text-white shadow-lg shadow-primary-950/20 mt-2"
            >
              {isLoading ? "Memproses Autentikasi..." : "Masuk Sistem"}
            </Button>
          </form>

          {/* Quick Demo Fill Buttons */}
          <div className="mt-8 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className="mb-3 text-center text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Akses Cepat Pengujian (Demo Accounts)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleQuickFill("admin@bapas.go.id", "admin123")}
                className="rounded-xl border border-rose-200 bg-rose-50/70 p-2 text-center text-xs font-semibold text-rose-700 transition hover:bg-rose-100 active:scale-95"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill("kepala@bapas.go.id", "kepala123")}
                className="rounded-xl border border-purple-200 bg-purple-50/70 p-2 text-center text-xs font-semibold text-purple-700 transition hover:bg-purple-100 active:scale-95"
              >
                Kepala
              </button>
              <button
                type="button"
                onClick={() => handleQuickFill("pegawai@bapas.go.id", "pegawai123")}
                className="rounded-xl border border-sky-200 bg-sky-50/70 p-2 text-center text-xs font-semibold text-sky-700 transition hover:bg-sky-100 active:scale-95"
              >
                Pegawai
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-slate-400">
          Balai Pemasyarakatan (BAPAS) Kelas II Polewali • &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}

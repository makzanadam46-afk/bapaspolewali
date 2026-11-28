"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import {
  LogOut,
  User as UserIcon,
  Shield,
  Building2,
  UserCheck,
  Camera,
  CalendarCheck,
  BarChart2,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import AvatarMenu from "@/app/components/UserAvatar/AvatarMenu";

export function AppNavbar() {
  const { data: session } = useSession();

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case "ADMIN":
        return <Badge variant="destructive" className="font-semibold">ADMINISTRATOR</Badge>;
      case "HEAD":
        return <Badge variant="purple" className="font-semibold">PIMPINAN / KEPALA</Badge>;
      default:
        return <Badge variant="info" className="font-semibold">PEGAWAI</Badge>;
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 sm:px-8 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95 shadow-sm">
      {/* Brand Identity */}
      <Link href="/" className="flex items-center space-x-3 transition hover:opacity-90">
        <div className="flex items-center space-x-2">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-950 shadow-md ring-1 ring-amber-400/40">
            <Image
              src="/logo-kemenimipas.jpg"
              alt="Logo Kementerian Imigrasi dan Pemasyarakatan"
              width={40}
              height={40}
              className="h-full w-full object-cover"
              priority
            />
          </div>
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-0.5 shadow-sm border border-slate-200 dark:bg-slate-900 dark:border-slate-700">
            <Image
              src="/logo-pemasyarakatan.png"
              alt="Logo Pemasyarakatan"
              width={40}
              height={40}
              className="h-full w-full object-contain"
              priority
            />
          </div>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-extrabold tracking-tight text-primary-900 dark:text-white sm:text-base text-sm">
              BAPAS POLEWALI
            </span>
            <span className="hidden rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 sm:inline-block dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300">
              Kemenimipas RI
            </span>
          </div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-none">
            Kementerian Imigrasi dan Pemasyarakatan RI
          </p>
        </div>
      </Link>

      {/* Navigation Menu */}
      {session?.user && (
        <nav className="hidden md:flex items-center space-x-1.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 transition"
          >
            <CalendarCheck className="h-4 w-4 text-primary-600 dark:text-primary-400" />
            <span>Presensi</span>
          </Link>

          <Link
            href="/laporan-kegiatan"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/10 px-3.5 py-1.5 text-xs font-bold text-amber-900 border border-amber-500/30 hover:bg-amber-500/20 dark:text-amber-300 dark:bg-amber-950/40 dark:border-amber-700/50 transition shadow-sm"
          >
            <Camera className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>Foto Laporan Litmas</span>
            <span className="rounded-full bg-amber-500 px-1.5 py-0.2 text-[9px] font-black text-slate-950 uppercase">
              GPS
            </span>
          </Link>
          <Link
            href="/laporan-kinerja"
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-900 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-blue-800 transition shadow-sm"
          >
            <BarChart2 className="h-4 w-4 text-white" />
            <span>Data Base</span>
          </Link>
        </nav>
      )}

      {/* User Info & Actions */}
      <div className="flex items-center space-x-2 sm:space-x-3">
        {session?.user && (
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Quick Mobile Link to Foto Laporan */}
            <Link
              href="/laporan-kegiatan"
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-800 border border-amber-500/30 hover:bg-amber-500/20 dark:text-amber-300"
              title="Foto Laporan Litmas & Luar Kantor"
            >
              <Camera className="h-4 w-4" />
            </Link>

            {/* Quick Mobile Link to Database Pegawai */}
            <Link
              href="/laporan-kinerja"
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-xl bg-blue-900 text-white hover:bg-blue-800 shadow-sm"
              title="Database Pegawai"
            >
              <Users className="h-4 w-4" />
            </Link>

            <div className="hidden text-right md:block">
              <div className="flex items-center justify-end gap-1.5">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
                  {session.user.name}
                </span>
                {getRoleBadge(session.user.role)}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                NIP: {session.user.nip} {session.user.department ? `• ${session.user.department}` : ""}
              </p>
            </div>

            {/* Profile Avatar with Photo Upload & Replace */}
            <AvatarMenu />

            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="inline-flex h-9 items-center justify-center rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-rose-600 shadow-sm transition hover:bg-rose-50 hover:border-rose-200 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400"
              title="Keluar dari Aplikasi"
            >
              <LogOut className="h-3.5 w-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
}

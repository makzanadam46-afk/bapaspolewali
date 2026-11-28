"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  CalendarCheck,
  Camera,
  FileText,
  ShieldAlert,
  Users,
  Compass,
} from "lucide-react";

export function MobileBottomNav() {
  const pathname = usePathname();
  const { data: session } = useSession();

  if (!session?.user) return null;

  const isHome = pathname === "/" || pathname === "/employee";
  const isDatabase = pathname === "/laporan-kinerja" || pathname === "/database-pegawai";
  const isAdmin = pathname === "/admin";
  const isHead = pathname === "/head";

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 block md:hidden bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] dark:bg-slate-900/95 dark:border-slate-800">
      <div className="flex h-16 items-center justify-around px-1 max-w-lg mx-auto">
        {/* 1. Presensi */}
        <Link
          href="/"
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-all ${
            isHome
              ? "text-primary-800 font-extrabold dark:text-primary-400"
              : "text-slate-500 font-medium hover:text-slate-700 dark:text-slate-400"
          }`}
        >
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
              isHome
                ? "bg-primary-100 text-primary-800 dark:bg-primary-950/80 dark:text-primary-400"
                : ""
            }`}
          >
            <CalendarCheck className="h-5 w-5" />
          </div>
          <span className="text-[10px] tracking-tight mt-0.5 font-bold">Presensi</span>
        </Link>

        {/* 2. Database Pegawai */}
        <Link
          href="/laporan-kinerja"
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-all ${
            isDatabase
              ? "text-blue-900 font-extrabold dark:text-blue-400"
              : "text-slate-500 font-medium hover:text-slate-700 dark:text-slate-400"
          }`}
        >
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
              isDatabase
                ? "bg-blue-100 text-blue-900 dark:bg-blue-950/80 dark:text-blue-400"
                : ""
            }`}
          >
            <Users className="h-5 w-5" />
          </div>
          <span className="text-[10px] tracking-tight mt-0.5 font-bold">Database</span>
        </Link>

        {/* 3. Tombol Center: Foto Laporan Litmas */}
        <Link
          href="/laporan-kegiatan"
          className="relative -top-3.5 flex flex-col items-center justify-center px-1 group"
        >
          <div className="flex h-13 w-13 items-center justify-center rounded-full bg-gradient-to-tr from-amber-600 via-amber-500 to-amber-400 text-slate-950 shadow-xl shadow-amber-500/30 border-4 border-white dark:border-slate-900 transition-transform active:scale-95 group-hover:scale-105 p-3">
            <Camera className="h-6 w-6" />
          </div>
          <span className="text-[9px] font-black tracking-tight text-amber-700 dark:text-amber-400 mt-0.5">
            Foto Litmas
          </span>
        </Link>

        {/* 4. Izin / Cuti */}
        <Link
          href="/employee"
          className={`flex flex-col items-center justify-center flex-1 py-1 transition-all ${
            pathname === "/employee"
              ? "text-primary-800 font-extrabold dark:text-primary-400"
              : "text-slate-500 font-medium hover:text-slate-700 dark:text-slate-400"
          }`}
        >
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
              pathname === "/employee"
                ? "bg-primary-100 text-primary-800 dark:bg-primary-950 dark:text-primary-400"
                : ""
            }`}
          >
            <FileText className="h-5 w-5" />
          </div>
          <span className="text-[10px] tracking-tight mt-0.5 font-bold">Izin/Cuti</span>
        </Link>

        {/* 5. Peran Khusus: Admin / Pimpinan */}
        {session.user.role === "ADMIN" && (
          <Link
            href="/admin"
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-all ${
              isAdmin
                ? "text-rose-600 font-extrabold"
                : "text-slate-500 font-medium hover:text-slate-700 dark:text-slate-400"
            }`}
          >
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
                isAdmin
                  ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-400"
                  : ""
              }`}
            >
              <ShieldAlert className="h-5 w-5" />
            </div>
            <span className="text-[10px] tracking-tight mt-0.5 font-bold">Admin</span>
          </Link>
        )}

        {session.user.role === "HEAD" && (
          <Link
            href="/head"
            className={`flex flex-col items-center justify-center flex-1 py-1 transition-all ${
              isHead
                ? "text-purple-600 font-extrabold"
                : "text-slate-500 font-medium hover:text-slate-700 dark:text-slate-400"
            }`}
          >
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-xl transition ${
                isHead
                  ? "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-400"
                  : ""
              }`}
            >
              <Compass className="h-5 w-5" />
            </div>
            <span className="text-[10px] tracking-tight mt-0.5 font-bold">Pimpinan</span>
          </Link>
        )}
      </div>
    </div>
  );
}

import { AppNavbar } from "@/components/layout/AppNavbar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { InstallPwaPrompt } from "@/components/pwa/InstallPwaPrompt";
import React from "react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950 flex flex-col">
      <AppNavbar />
      <main className="flex-1 p-3.5 sm:p-6 md:p-8 max-w-7xl mx-auto w-full pb-28 md:pb-8">
        {children}
      </main>
      <footer className="border-t border-slate-200/80 bg-white py-4 text-center text-xs text-slate-400 dark:border-slate-800 dark:bg-slate-900 hidden md:block">
        &copy; {new Date().getFullYear()} Balai Pemasyarakatan Kelas II Polewali • Kementerian Imigrasi dan Pemasyarakatan RI
      </footer>
      {/* Bottom Navigation Khusus Layar HP / Mobile */}
      <MobileBottomNav />

      {/* Floating Prompt Pasang Aplikasi di HP */}
      <InstallPwaPrompt />
    </div>
  );
}

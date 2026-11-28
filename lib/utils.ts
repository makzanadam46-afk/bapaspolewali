import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parseISO } from "date-fns";
import { id } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateID(dateInput: Date | string): string {
  if (!dateInput) return "-";
  const date = typeof dateInput === "string" ? parseISO(dateInput) : dateInput;
  return format(date, "EEEE, dd MMMM yyyy", { locale: id });
}

export function formatTime(dateInput: Date | string | null): string {
  if (!dateInput) return "--:--";
  const date = typeof dateInput === "string" ? parseISO(dateInput) : dateInput;
  return format(date, "HH:mm");
}

export function formatShortDate(dateInput: Date | string): string {
  if (!dateInput) return "-";
  const date = typeof dateInput === "string" ? parseISO(dateInput) : dateInput;
  return format(date, "dd/MM/yyyy");
}

/**
 * Menentukan status absensi masuk berdasarkan jam (WITA)
 * Standar masuk BAPAS: Maksimal jam 08:00
 */
export function determineCheckInStatus(date: Date): "HADIR" | "TERLAMBAT" {
  const hours = date.getHours();
  const minutes = date.getMinutes();

  // Jika lewat jam 08:00 (misal 08:01 ke atas) dianggap terlambat
  if (hours > 8 || (hours === 8 && minutes > 0)) {
    return "TERLAMBAT";
  }
  return "HADIR";
}

/**
 * Menentukan status absensi pulang berdasarkan jam (WITA)
 * Standar jam pulang BAPAS: Minimal jam 16:30
 */
export function determineCheckOutStatus(date: Date): "HADIR" | "PULANG_CEPAT" {
  const hours = date.getHours();
  const minutes = date.getMinutes();

  if (hours < 16 || (hours === 16 && minutes < 30)) {
    return "PULANG_CEPAT";
  }
  return "HADIR";
}

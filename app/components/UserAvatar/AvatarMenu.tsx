"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import { useSession } from "next-auth/react";
import {
  Camera,
  Upload,
  Trash2,
  X,
  CheckCircle2,
  AlertCircle,
  Loader2,
  User as UserIcon,
  Shield,
  Briefcase,
  Mail,
  Fingerprint,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AvatarMenu() {
  const { data: session, update } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!session?.user) return null;

  const user = session.user as any;
  const currentPhoto = user.photo || null;

  const handleOpen = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setNotification(null);
    setIsOpen(true);
  };

  const handleClose = () => {
    if (isUploading || isDeleting) return;
    setIsOpen(false);
    setSelectedFile(null);
    setPreviewUrl(null);
    setNotification(null);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setNotification({
        type: "error",
        message: "File yang dipilih harus berupa gambar (JPG, PNG, WEBP).",
      });
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setNotification({
        type: "error",
        message: "Ukuran file maksimal adalah 5MB.",
      });
      return;
    }

    setNotification(null);
    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setNotification(null);

    try {
      const formData = new FormData();
      formData.append("avatar", selectedFile);

      const res = await fetch("/api/user/avatar", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Gagal mengunggah foto profil.");
      }

      // Update NextAuth session with the new photo
      await update({ photo: data.photoUrl });

      setNotification({
        type: "success",
        message: "Foto profil berhasil diperbarui!",
      });

      setSelectedFile(null);
      setPreviewUrl(null);

      // Otomatis tutup modal setelah 1.5 detik
      setTimeout(() => {
        setIsOpen(false);
        setNotification(null);
      }, 1500);
    } catch (err: any) {
      setNotification({
        type: "error",
        message: err.message || "Terjadi kesalahan saat mengunggah foto.",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeletePhoto = async () => {
    if (!confirm("Apakah Anda yakin ingin menghapus foto profil?")) return;

    setIsDeleting(true);
    setNotification(null);

    try {
      const res = await fetch("/api/user/avatar", {
        method: "DELETE",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Gagal menghapus foto profil.");
      }

      await update({ photo: null });

      setNotification({
        type: "success",
        message: "Foto profil berhasil dihapus.",
      });

      setSelectedFile(null);
      setPreviewUrl(null);

      setTimeout(() => {
        setIsOpen(false);
        setNotification(null);
      }, 1500);
    } catch (err: any) {
      setNotification({
        type: "error",
        message: err.message || "Terjadi kesalahan saat menghapus foto.",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  // Inisial nama jika tidak ada foto
  const getInitials = (name?: string) => {
    if (!name) return "U";
    return name
      .split(" ")
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  };

  return (
    <>
      {/* Trigger Button di Navbar */}
      <button
        type="button"
        onClick={handleOpen}
        className="group relative flex items-center gap-2 rounded-full p-0.5 transition-all hover:ring-2 hover:ring-primary-500/50 focus:outline-none focus:ring-2 focus:ring-primary-600"
        title="Menu Profil & Ubah Foto"
      >
        <div className="relative h-10 w-10 overflow-hidden rounded-full border-2 border-primary-600 bg-slate-100 shadow-sm transition group-hover:scale-105 dark:border-primary-500 dark:bg-slate-800">
          {currentPhoto ? (
            <Image
              src={currentPhoto}
              alt={user.name || "Foto Profil"}
              fill
              className="object-cover"
              sizes="40px"
              unoptimized
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary-600 to-primary-800 font-bold text-xs text-white">
              {getInitials(user.name)}
            </div>
          )}
        </div>
        <div className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary-600 text-white shadow ring-1 ring-white dark:ring-slate-900">
          <Camera className="h-2.5 w-2.5" />
        </div>
      </button>

      {/* Modal Dialog Ubah Foto Profil */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div
            className="relative w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl transition-all dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-100 text-primary-700 dark:bg-primary-950/60 dark:text-primary-400">
                  <UserIcon className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Foto Profil Saya
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Kelola dan perbarui foto akun Anda
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                disabled={isUploading || isDeleting}
                className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Notification alert */}
            {notification && (
              <div
                className={`mx-6 mt-4 flex items-center gap-2.5 rounded-xl p-3 text-xs font-semibold ${
                  notification.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                    : "bg-rose-50 text-rose-800 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
                }`}
              >
                {notification.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                )}
                <span>{notification.message}</span>
              </div>
            )}

            {/* Konten Foto */}
            <div className="p-6">
              <div className="flex flex-col items-center">
                {/* Circle Avatar Preview */}
                <div className="relative group mb-4">
                  <div className="relative h-32 w-32 overflow-hidden rounded-full border-4 border-primary-500/20 shadow-xl ring-4 ring-primary-500/10 dark:border-primary-400/20">
                    {previewUrl ? (
                      <Image
                        src={previewUrl}
                        alt="Preview Foto Baru"
                        fill
                        className="object-cover"
                        sizes="128px"
                        unoptimized
                      />
                    ) : currentPhoto ? (
                      <Image
                        src={currentPhoto}
                        alt={user.name || "Foto Profil"}
                        fill
                        className="object-cover"
                        sizes="128px"
                        unoptimized
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-tr from-primary-600 to-primary-800 text-3xl font-black text-white">
                        {getInitials(user.name)}
                      </div>
                    )}
                  </div>

                  {/* Overlay Action Button on Avatar */}
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading || isDeleting}
                    className="absolute bottom-0 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-primary-600 text-white shadow-lg ring-4 ring-white transition hover:bg-primary-700 active:scale-95 dark:ring-slate-900"
                    title="Pilih gambar baru"
                  >
                    <Camera className="h-5 w-5" />
                  </button>
                </div>

                {/* Hidden File Input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/jpg"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                {/* Info File Terpilih */}
                {selectedFile ? (
                  <div className="mb-4 text-center">
                    <span className="inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                      Foto baru dipilih: {selectedFile.name}
                    </span>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Klik tombol <strong>Simpan Foto</strong> di bawah untuk menerapkan perubahan.
                    </p>
                  </div>
                ) : (
                  <div className="mb-4 text-center">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-600 hover:text-primary-700 dark:text-primary-400"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>Unggah atau Ganti Foto</span>
                    </button>
                    <p className="mt-1 text-[11px] text-slate-400">
                      Format: JPG, PNG, atau WEBP (Maksimal 5MB)
                    </p>
                  </div>
                )}

                {/* Ringkasan Data Akun */}
                <div className="w-full rounded-2xl bg-slate-50 p-3.5 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300 border border-slate-100 dark:border-slate-800/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium">Nama:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-100">{user.name}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium">NIP:</span>
                    <span className="font-semibold">{user.nip || "-"}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium">Role:</span>
                    <span className="font-semibold text-primary-700 dark:text-primary-400">{user.role}</span>
                  </div>
                  {user.department && (
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400 font-medium">Divisi / Bagian:</span>
                      <span className="font-semibold">{user.department}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Modal Actions */}
            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/50">
              <div>
                {currentPhoto && (
                  <button
                    type="button"
                    onClick={handleDeletePhoto}
                    disabled={isUploading || isDeleting}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-700 transition disabled:opacity-50"
                  >
                    {isDeleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    <span>Hapus Foto</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={isUploading || isDeleting}
                  className="rounded-xl text-xs h-9"
                >
                  Batal
                </Button>

                {selectedFile && (
                  <Button
                    type="button"
                    onClick={handleUpload}
                    disabled={isUploading || isDeleting}
                    className="rounded-xl text-xs h-9 bg-primary-700 hover:bg-primary-800 text-white font-bold shadow-md shadow-primary-950/20"
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="mr-1.5 h-3.5 w-3.5" />
                        <span>Simpan Foto</span>
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

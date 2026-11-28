import fs from "fs";
import path from "path";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const BUCKET_NAME = process.env.SUPABASE_STORAGE_BUCKET || "bapas-uploads";

const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

/**
 * Cek apakah penyimpanan menggunakan Supabase Cloud Storage
 */
export function isUsingSupabaseStorage(): boolean {
  return Boolean(
    process.env.STORAGE_TYPE === "supabase" ||
    (supabase && process.env.STORAGE_TYPE !== "local")
  );
}

/**
 * Menyimpan base64 image (foto selfie dari kamera presensi)
 * - Di Vercel / Cloud: Mengunggah ke Supabase Storage bucket
 * - Di Lokal: Menyimpan ke public/uploads/{subfolder}
 */
export async function saveBase64Image(
  base64Data: string,
  subfolder: string = "selfies"
): Promise<string> {
  const matches = base64Data.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
  let ext = "jpg";
  let mimeType = "image/jpeg";
  let buffer: Buffer;

  if (matches && matches.length === 3) {
    mimeType = matches[1];
    if (mimeType.includes("png")) ext = "png";
    if (mimeType.includes("webp")) ext = "webp";
    buffer = Buffer.from(matches[2], "base64");
  } else {
    buffer = Buffer.from(base64Data, "base64");
  }

  const filename = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`;
  const relativePath = `${subfolder}/${filename}`;

  // Mode Supabase Storage (Produksi di Vercel)
  if (isUsingSupabaseStorage() && supabase) {
    try {
      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(relativePath, buffer, {
          contentType: mimeType,
          upsert: true,
        });

      if (error) {
        console.error("Supabase Storage upload error:", error);
        throw error;
      }

      const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(relativePath);
      return data.publicUrl;
    } catch (err) {
      console.error("Gagal upload foto ke Supabase Storage, mencoba fallback lokal:", err);
    }
  }

  // Fallback Mode Lokal (Development)
  const uploadDir = path.join(process.cwd(), "public", "uploads", subfolder);
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const filePath = path.join(uploadDir, filename);
  await fs.promises.writeFile(filePath, buffer);
  return `/uploads/${subfolder}/${filename}`;
}

/**
 * Menyimpan file Buffer (berkas dokumen pegawai, lampiran cuti, arsip kinerja)
 * - Di Vercel / Cloud: Mengunggah ke Supabase Storage bucket
 * - Di Lokal: Menyimpan ke public/uploads/{subfolder}
 */
export async function saveBuffer(
  buffer: Buffer,
  originalFilename: string,
  subfolder: string = "attachments",
  mimeType?: string
): Promise<string> {
  const ext = path.extname(originalFilename) || ".bin";
  const cleanBase = path
    .basename(originalFilename, ext)
    .replace(/[^a-zA-Z0-9_-]/g, "_");
  const filename = `${Date.now()}_${cleanBase}${ext}`;
  const relativePath = `${subfolder}/${filename}`;

  // Tentukan MIME Type sederhana jika belum ada
  let determinedMime = mimeType || "application/octet-stream";
  if (ext === ".pdf") determinedMime = "application/pdf";
  else if (ext === ".jpg" || ext === ".jpeg") determinedMime = "image/jpeg";
  else if (ext === ".png") determinedMime = "image/png";
  else if (ext === ".xlsx" || ext === ".xls")
    determinedMime = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  else if (ext === ".docx" || ext === ".doc")
    determinedMime = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

  // Mode Supabase Storage (Produksi di Vercel)
  if (isUsingSupabaseStorage() && supabase) {
    try {
      const { error } = await supabase.storage
        .from(BUCKET_NAME)
        .upload(relativePath, buffer, {
          contentType: determinedMime,
          upsert: true,
        });

      if (error) {
        console.error("Supabase Storage upload error:", error);
        throw error;
      }

      const { data } = supabase.storage.from(BUCKET_NAME).getPublicUrl(relativePath);
      return data.publicUrl;
    } catch (err) {
      console.error("Gagal upload buffer ke Supabase Storage, mencoba fallback lokal:", err);
    }
  }

  // Fallback Mode Lokal (Development)
  const uploadDir = path.join(process.cwd(), "public", "uploads", subfolder);
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const filePath = path.join(uploadDir, filename);
  await fs.promises.writeFile(filePath, buffer);
  return `/uploads/${subfolder}/${filename}`;
}

/**
 * Menghapus file fisik dari Supabase Storage atau disk lokal
 */
export async function deleteStoredFile(fileUrl: string): Promise<boolean> {
  if (!fileUrl) return false;

  try {
    // Jika file tersimpan di Supabase Storage
    if (fileUrl.startsWith("http://") || fileUrl.startsWith("https://")) {
      if (supabase && fileUrl.includes(BUCKET_NAME)) {
        const parts = fileUrl.split(`${BUCKET_NAME}/`);
        if (parts.length > 1) {
          const storagePath = parts[1];
          await supabase.storage.from(BUCKET_NAME).remove([storagePath]);
          return true;
        }
      }
      return false;
    }

    // Jika file tersimpan di lokal /uploads/...
    if (fileUrl.startsWith("/uploads/")) {
      const localFilePath = path.join(process.cwd(), "public", fileUrl);
      if (fs.existsSync(localFilePath)) {
        await fs.promises.unlink(localFilePath);
        return true;
      }
    }
  } catch (err) {
    console.error("Gagal menghapus file:", err);
  }

  return false;
}

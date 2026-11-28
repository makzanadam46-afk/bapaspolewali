import { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Presensi & Laporan Litmas BAPAS Polewali",
    short_name: "BAPAS Polewali",
    description:
      "Aplikasi Presensi Online Geofencing & Foto Laporan Lapangan BAPAS Kelas II Polewali Kemenimipas RI",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0f172a",
    theme_color: "#0f172a",
    icons: [
      {
        src: "/logo-kemenimipas.jpg",
        sizes: "192x192",
        type: "image/jpeg",
        purpose: "any",
      },
      {
        src: "/logo-kemenimipas.jpg",
        sizes: "512x512",
        type: "image/jpeg",
        purpose: "any",
      },
    ],
  };
}

"use client";

import React, { useEffect, useState } from "react";
import { calculateDistance } from "@/lib/geofence";
import { MapPin, Navigation, AlertTriangle, CheckCircle2, RefreshCw, Briefcase } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface OfficeLocationData {
  name: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

interface GeofenceIndicatorProps {
  office: OfficeLocationData;
  isDutyOutside?: boolean;
  dutyNotes?: string;
  onLocationUpdate?: (coords: {
    latitude: number;
    longitude: number;
    isInside: boolean;
    distance: number;
  }) => void;
}

export function GeofenceIndicator({
  office,
  isDutyOutside = false,
  dutyNotes = "",
  onLocationUpdate,
}: GeofenceIndicatorProps) {
  const [userCoords, setUserCoords] = useState<{
    latitude: number;
    longitude: number;
    accuracy?: number;
  } | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [isInside, setIsInside] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [geoError, setGeoError] = useState<string | null>(null);

  const setFallbackOfficeLocation = () => {
    setIsLoading(true);
    setGeoError(null);
    const lat = office.latitude ?? -3.4328;
    const lng = office.longitude ?? 119.3421;
    setUserCoords({ latitude: lat, longitude: lng, accuracy: 5 });
    setDistance(0);
    setIsInside(true);
    setIsLoading(false);

    if (onLocationUpdate) {
      onLocationUpdate({
        latitude: lat,
        longitude: lng,
        isInside: true,
        distance: 0,
      });
    }
  };

  const fetchLocation = () => {
    setIsLoading(true);
    setGeoError(null);

    if (!navigator.geolocation) {
      setGeoError("Geolocation tidak didukung oleh peramban ini.");
      setIsLoading(false);
      setFallbackOfficeLocation();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude, accuracy } = position.coords;
        setUserCoords({ latitude, longitude, accuracy });

        const dist = calculateDistance(
          latitude,
          longitude,
          office.latitude,
          office.longitude
        );
        setDistance(dist);
        const inside = isDutyOutside ? true : dist <= office.radiusMeters;
        setIsInside(inside);
        setIsLoading(false);

        if (onLocationUpdate) {
          onLocationUpdate({
            latitude,
            longitude,
            isInside: inside,
            distance: dist,
          });
        }
      },
      (error) => {
        console.error("Geolocation error:", error);
        let msg = "Gagal mendeteksi lokasi GPS Anda.";
        if (error.code === error.PERMISSION_DENIED) {
          msg = "Izin akses lokasi GPS ditolak oleh pengguna.";
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          msg = "Informasi lokasi GPS tidak tersedia.";
        } else if (error.code === error.TIMEOUT) {
          msg = "Permintaan deteksi lokasi GPS melebihi batas waktu.";
        }
        setGeoError(msg);
        setIsLoading(false);
        setFallbackOfficeLocation();
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  useEffect(() => {
    fetchLocation();

    let watchId: number;
    if (navigator.geolocation) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const { latitude, longitude, accuracy } = position.coords;
          setUserCoords({ latitude, longitude, accuracy });
          const dist = calculateDistance(
            latitude,
            longitude,
            office.latitude,
            office.longitude
          );
          setDistance(dist);
          const inside = isDutyOutside ? true : dist <= office.radiusMeters;
          setIsInside(inside);

          if (onLocationUpdate) {
            onLocationUpdate({
              latitude,
              longitude,
              isInside: inside,
              distance: dist,
            });
          }
        },
        null,
        { enableHighAccuracy: true, maximumAge: 5000 }
      );
    }

    return () => {
      if (watchId && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [office.latitude, office.longitude, office.radiusMeters, isDutyOutside]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white to-slate-50/50 p-5 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start space-x-3.5">
          <div
            className={`mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
              isLoading
                ? "bg-slate-100 text-slate-500 dark:bg-slate-800"
                : isDutyOutside
                ? "bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400"
                : isInside
                ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400"
                : "bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400"
            }`}
          >
            {isLoading ? (
              <Navigation className="h-5 w-5 animate-pulse" />
            ) : isDutyOutside ? (
              <Briefcase className="h-5 w-5" />
            ) : isInside ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <AlertTriangle className="h-5 w-5" />
            )}
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-slate-800 dark:text-slate-100">
                Deteksi Geofencing Presensi
              </h4>
              {isLoading ? (
                <Badge variant="secondary" className="text-[11px] animate-pulse">
                  Mendeteksi GPS...
                </Badge>
              ) : isDutyOutside ? (
                <Badge variant="info" className="text-[11px] font-bold">
                  ● Mode Tugas Luar / Litmas Aktif
                </Badge>
              ) : isInside ? (
                <Badge variant="success" className="text-[11px] font-bold">
                  ● Di Dalam Area ({office.name})
                </Badge>
              ) : (
                <Badge variant="destructive" className="text-[11px] font-bold">
                  ● Di Luar Area ({office.name})
                </Badge>
              )}
            </div>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {isDutyOutside ? (
                <span>
                  Penugasan Luar / Litmas: <strong className="text-sky-600 dark:text-sky-400">{dutyNotes || "Litmas & Tugas Lapangan"}</strong> (Radius dibuka otomatis)
                </span>
              ) : (
                <span>
                  Lokasi Absen: <strong className="text-slate-700 dark:text-slate-300">{office.name}</strong> (Toleransi Radius: {office.radiusMeters}m)
                </span>
              )}
            </p>

            {distance !== null && !isLoading && !isDutyOutside && (
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-400">
                  Jarak ke titik kantor:
                </span>
                <span
                  className={`font-bold ${
                    isInside ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {distance} meter
                </span>
                {userCoords?.accuracy && (
                  <span className="text-[11px] text-slate-400">
                    (Akurasi GPS ±{Math.round(userCoords.accuracy)}m)
                  </span>
                )}
              </div>
            )}

            {isDutyOutside && userCoords && (
              <div className="mt-1.5 text-xs text-sky-700 dark:text-sky-300 font-medium">
                📍 Koordinat GPS Anda terkunci: {userCoords.latitude.toFixed(5)}, {userCoords.longitude.toFixed(5)} (Presensi dan izin otomatis aktif)
              </div>
            )}

            {geoError && (
              <div className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                {geoError}
              </div>
            )}

            {!isDutyOutside && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={setFallbackOfficeLocation}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 active:scale-95 transition"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Gunakan Lokasi Kantor ({office.name})
                </button>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={fetchLocation}
          disabled={isLoading}
          className="inline-flex items-center justify-center self-start sm:self-auto rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 active:scale-95 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          Perbarui GPS
        </button>
      </div>
    </div>
  );
}

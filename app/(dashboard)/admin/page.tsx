"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Users,
  CheckCircle2,
  XCircle,
  FileSpreadsheet,
  Settings,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  Clock,
  MapPin,
  FileCheck,
  AlertCircle,
  RefreshCw,
  Search,
  Download,
} from "lucide-react";
import { formatDateID, formatShortDate, formatTime } from "@/lib/utils";

export default function AdminDashboard() {
  const { data: session } = useSession();

  // Active Tab
  const [activeTab, setActiveTab] = useState<
    "today" | "employees" | "leaves" | "office" | "export"
  >("today");
  const [todayAttendances, setTodayAttendances] = useState<any[]>([]);

  // Notifications
  const [notification, setNotification] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Stats
  const [stats, setStats] = useState({
    totalEmployees: 0,
    presentToday: 0,
    pendingLeaves: 0,
    lateToday: 0,
  });

  // State: Employees Management
  const [employees, setEmployees] = useState<any[]>([]);
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<any | null>(null);
  const [employeeFormData, setEmployeeFormData] = useState({
    nip: "",
    name: "",
    email: "",
    password: "",
    role: "EMPLOYEE",
    department: "",
  });
  const [isSavingEmployee, setIsSavingEmployee] = useState(false);

  // State: Leave Approval Management
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [isProcessingLeave, setIsProcessingLeave] = useState<string | null>(null);

  // State: Office Location Settings
  const [officeSettings, setOfficeSettings] = useState({
    name: "Kantor BAPAS Kelas II Polewali",
    latitude: -3.4328,
    longitude: 119.3421,
    radiusMeters: 50.0,
  });
  const [isSavingOffice, setIsSavingOffice] = useState(false);

  // State: Export Excel
  const [exportMonth, setExportMonth] = useState(new Date().getMonth() + 1);
  const [exportYear, setExportYear] = useState(new Date().getFullYear());
  const [isExporting, setIsExporting] = useState(false);

  // Fetch initial data
  const loadEmployees = async () => {
    try {
      const res = await fetch("/api/admin/employees");
      const data = await res.json();
      if (res.ok) {
        setEmployees(data.employees || []);
        setStats((prev) => ({
          ...prev,
          totalEmployees: data.employees?.length || 0,
        }));
      }
    } catch (err) {
      console.error("Error loading employees:", err);
    }
  };

  const loadLeaves = async () => {
    try {
      const res = await fetch("/api/leaves");
      const data = await res.json();
      if (res.ok) {
        setLeaveRequests(data.leaves || []);
        const pendingCount = (data.leaves || []).filter(
          (l: any) => l.status === "PENDING"
        ).length;
        setStats((prev) => ({ ...prev, pendingLeaves: pendingCount }));
      }
    } catch (err) {
      console.error("Error loading leaves:", err);
    }
  };

  const loadOffice = async () => {
    try {
      const res = await fetch("/api/admin/office");
      const data = await res.json();
      if (res.ok && data.office) {
        setOfficeSettings({
          name: data.office.name,
          latitude: data.office.latitude,
          longitude: data.office.longitude,
          radiusMeters: data.office.radiusMeters,
        });
      }
    } catch (err) {
      console.error("Error loading office:", err);
    }
  };

  const loadTodayStats = async () => {
    try {
      const res = await fetch("/api/attendance/history");
      const data = await res.json();
      if (res.ok && data.attendances) {
        const isRecordToday = (rec: any) => {
          if (!rec) return false;
          const targetStr = rec.timeIn || rec.date;
          if (!targetStr) return false;
          const d = new Date(targetStr);
          const now = new Date();
          return (
            d.getFullYear() === now.getFullYear() &&
            d.getMonth() === now.getMonth() &&
            d.getDate() === now.getDate()
          );
        };

        const todayAtt = data.attendances.filter((a: any) => isRecordToday(a));
        setTodayAttendances(todayAtt);
        const lates = todayAtt.filter((a: any) => a.status === "TERLAMBAT").length;
        setStats((prev) => ({
          ...prev,
          presentToday: todayAtt.length,
          lateToday: lates,
        }));
      }
    } catch (err) {
      console.error("Error loading stats:", err);
    }
  };

  useEffect(() => {
    loadEmployees();
    loadLeaves();
    loadOffice();
    loadTodayStats();
  }, []);

  // CRUD Pegawai
  const handleOpenAddEmployee = () => {
    setEditingEmployee(null);
    setEmployeeFormData({
      nip: "",
      name: "",
      email: "",
      password: "",
      role: "EMPLOYEE",
      department: "Bimbingan Klien Pemasyarakatan",
    });
    setIsEmployeeModalOpen(true);
  };

  const handleOpenEditEmployee = (emp: any) => {
    setEditingEmployee(emp);
    setEmployeeFormData({
      nip: emp.nip,
      name: emp.name,
      email: emp.email,
      password: "", // Kosongkan kecuali ingin ganti
      role: emp.role,
      department: emp.department || "",
    });
    setIsEmployeeModalOpen(true);
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingEmployee(true);
    setNotification(null);

    const isEdit = !!editingEmployee;
    const url = isEdit
      ? `/api/admin/employees/${editingEmployee.id}`
      : "/api/admin/employees";
    const method = isEdit ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(employeeFormData),
      });

      const data = await res.json();
      if (!res.ok) {
        setNotification({
          type: "error",
          message: data.error || "Gagal menyimpan data pegawai",
        });
      } else {
        setNotification({
          type: "success",
          message: data.message || "Data pegawai berhasil disimpan!",
        });
        setIsEmployeeModalOpen(false);
        loadEmployees();
      }
    } catch (err) {
      setNotification({
        type: "error",
        message: "Terjadi gangguan jaringan saat menyimpan pegawai",
      });
    } finally {
      setIsSavingEmployee(false);
    }
  };

  const handleDeleteEmployee = async (id: string, name: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus data pegawai: ${name}?`))
      return;

    try {
      const res = await fetch(`/api/admin/employees/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setNotification({
          type: "error",
          message: data.error || "Gagal menghapus pegawai",
        });
      } else {
        setNotification({
          type: "success",
          message: data.message,
        });
        loadEmployees();
      }
    } catch (err) {
      setNotification({
        type: "error",
        message: "Gagal menghapus pegawai",
      });
    }
  };

  // Verifikasi Izin
  const handleVerifyLeave = async (
    leaveId: string,
    status: "APPROVED" | "REJECTED"
  ) => {
    setIsProcessingLeave(leaveId);
    try {
      const res = await fetch(`/api/leaves/${leaveId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (res.ok) {
        setNotification({
          type: "success",
          message: `Pengajuan izin berhasil ${status === "APPROVED" ? "disetujui" : "ditolak"}.`,
        });
        loadLeaves();
      } else {
        setNotification({
          type: "error",
          message: data.error || "Gagal memproses verifikasi izin",
        });
      }
    } catch (err) {
      setNotification({
        type: "error",
        message: "Terjadi kesalahan koneksi",
      });
    } finally {
      setIsProcessingLeave(null);
    }
  };

  // Simpan Pengaturan Kantor
  const handleSaveOffice = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingOffice(true);
    setNotification(null);

    try {
      const res = await fetch("/api/admin/office", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(officeSettings),
      });
      const data = await res.json();
      if (res.ok) {
        setNotification({
          type: "success",
          message: "Konfigurasi koordinat & radius kantor berhasil diperbarui!",
        });
      } else {
        setNotification({
          type: "error",
          message: data.error || "Gagal memperbarui pengaturan kantor",
        });
      }
    } catch (err) {
      setNotification({
        type: "error",
        message: "Terjadi kesalahan saat menyimpan pengaturan",
      });
    } finally {
      setIsSavingOffice(false);
    }
  };

  // Ekspor Excel
  const handleExportExcel = () => {
    setIsExporting(true);
    const downloadUrl = `/api/admin/export?month=${exportMonth}&year=${exportYear}`;
    window.location.href = downloadUrl;
    setTimeout(() => {
      setIsExporting(false);
    }, 1500);
  };

  const filteredEmployees = employees.filter(
    (e) =>
      e.name.toLowerCase().includes(employeeSearch.toLowerCase()) ||
      e.nip.includes(employeeSearch) ||
      (e.department &&
        e.department.toLowerCase().includes(employeeSearch.toLowerCase()))
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Admin */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            Panel Administrator BAPAS Polewali
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Kelola data pegawai, persetujuan izin, koordinat geofencing, dan rekapitulasi presensi
          </p>
        </div>
        <Badge variant="destructive" className="self-start sm:self-auto text-xs px-3 py-1">
          Role: ADMINISTRATOR
        </Badge>
      </div>

      {/* Notifikasi Pop-up */}
      {notification && (
        <div
          className={`flex items-center justify-between rounded-2xl p-4 text-xs sm:text-sm font-medium border ${
            notification.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-rose-50 text-rose-800 border-rose-200"
          }`}
        >
          <div className="flex items-center space-x-2.5">
            {notification.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="text-xs font-bold underline ml-3"
          >
            Tutup
          </button>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-primary-50 text-primary-700">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Total Pegawai</p>
              <h3 className="text-xl font-black text-slate-800">
                {stats.totalEmployees}
              </h3>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Hadir Hari Ini</p>
              <h3 className="text-xl font-black text-emerald-700">
                {stats.presentToday}
              </h3>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Terlambat</p>
              <h3 className="text-xl font-black text-amber-700">
                {stats.lateToday}
              </h3>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700">
              <FileCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Izin Menunggu</p>
              <h3 className="text-xl font-black text-rose-700">
                {stats.pendingLeaves}
              </h3>
            </div>
          </div>
        </Card>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-3 sm:gap-6 overflow-x-auto pb-0.5">
        <button
          onClick={() => setActiveTab("today")}
          className={`pb-3 text-sm font-bold transition flex items-center gap-2 border-b-2 whitespace-nowrap ${
            activeTab === "today"
              ? "border-primary-600 text-primary-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Clock className="h-4 w-4" />
          Log Presensi Hari Ini
          {stats.presentToday > 0 && (
            <Badge variant="success" className="ml-1 text-[10px] px-1.5 py-0 font-bold">
              {stats.presentToday}
            </Badge>
          )}
        </button>

        <button
          onClick={() => setActiveTab("employees")}
          className={`pb-3 text-sm font-bold transition flex items-center gap-2 border-b-2 whitespace-nowrap ${
            activeTab === "employees"
              ? "border-primary-600 text-primary-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <Users className="h-4 w-4" />
          Kelola Pegawai ({employees.length})
        </button>

        <button
          onClick={() => setActiveTab("leaves")}
          className={`pb-3 text-sm font-bold transition flex items-center gap-2 border-b-2 whitespace-nowrap ${
            activeTab === "leaves"
              ? "border-primary-600 text-primary-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <FileCheck className="h-4 w-4" />
          Verifikasi Izin & Cuti
          {stats.pendingLeaves > 0 && (
            <Badge variant="destructive" className="ml-1 text-[10px] px-1.5 py-0">
              {stats.pendingLeaves}
            </Badge>
          )}
        </button>

        <button
          onClick={() => setActiveTab("office")}
          className={`pb-3 text-sm font-bold transition flex items-center gap-2 border-b-2 whitespace-nowrap ${
            activeTab === "office"
              ? "border-primary-600 text-primary-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <MapPin className="h-4 w-4" />
          Setting Lokasi Kantor
        </button>

        <button
          onClick={() => setActiveTab("export")}
          className={`pb-3 text-sm font-bold transition flex items-center gap-2 border-b-2 whitespace-nowrap ${
            activeTab === "export"
              ? "border-emerald-600 text-emerald-700 dark:text-emerald-400 font-extrabold"
              : "border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          }`}
        >
          <FileSpreadsheet className="h-4 w-4" />
          Ekspor Rekap Excel
        </button>
      </div>

      {/* TAB: LOG PRESENSI REALTIME HARI INI */}
      {activeTab === "today" && (
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle>Log Presensi Real-Time Hari Ini</CardTitle>
                <CardDescription>
                  Rekap seluruh pegawai BAPAS yang telah melakukan presensi masuk dan pulang hari ini
                </CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={loadTodayStats}
                className="text-xs self-start sm:self-auto font-semibold"
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Perbarui Data
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {todayAttendances.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                Belum ada data presensi yang masuk untuk hari ini.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-semibold">
                      <th className="pb-3">Pegawai</th>
                      <th className="pb-3">Divisi / Unit Kerja</th>
                      <th className="pb-3">Jam Masuk</th>
                      <th className="pb-3">Jam Pulang</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3">Foto Bukti Selfie</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {todayAttendances.map((att) => (
                      <tr key={att.id} className="hover:bg-slate-50">
                        <td className="py-3">
                          <div className="font-bold text-slate-800">
                            {att.user?.name}
                          </div>
                          <div className="text-xs text-slate-400 font-mono">
                            NIP: {att.user?.nip}
                          </div>
                        </td>
                        <td className="py-3 text-slate-600">
                          {att.user?.department || "-"}
                        </td>
                        <td className="py-3 font-mono text-slate-700">
                          {att.timeIn ? formatTime(att.timeIn) : "-"}
                        </td>
                        <td className="py-3 font-mono text-slate-700">
                          {att.timeOut ? formatTime(att.timeOut) : "-"}
                        </td>
                        <td className="py-3">
                          <Badge
                            variant={
                              att.status === "HADIR"
                                ? "success"
                                : att.status === "TERLAMBAT"
                                ? "warning"
                                : "destructive"
                            }
                          >
                            {att.status}
                          </Badge>
                        </td>
                        <td className="py-3">
                          <div className="flex gap-2">
                            {att.photoIn && (
                              <a
                                href={att.photoIn}
                                target="_blank"
                                rel="noreferrer"
                                title="Foto Selfie Masuk"
                              >
                                <img
                                  src={att.photoIn}
                                  alt="Selfie Masuk"
                                  className="h-9 w-9 rounded-lg object-cover border border-slate-200 shadow-sm hover:scale-105 transition"
                                />
                              </a>
                            )}
                            {att.photoOut && (
                              <a
                                href={att.photoOut}
                                target="_blank"
                                rel="noreferrer"
                                title="Foto Selfie Pulang"
                              >
                                <img
                                  src={att.photoOut}
                                  alt="Selfie Pulang"
                                  className="h-9 w-9 rounded-lg object-cover border border-slate-200 shadow-sm hover:scale-105 transition"
                                />
                              </a>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 1: KELOLA PEGAWAI */}
      {activeTab === "employees" && (
        <Card>
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle>Data Pegawai BAPAS Polewali</CardTitle>
                <CardDescription>
                  Daftar seluruh staf, fungsional pembimbing kemasyarakatan, dan pimpinan
                </CardDescription>
              </div>

              <div className="flex items-center gap-3">
                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    type="text"
                    placeholder="Cari nama / NIP..."
                    className="pl-9 text-xs h-10"
                    value={employeeSearch}
                    onChange={(e) => setEmployeeSearch(e.target.value)}
                  />
                </div>
                <Button
                  onClick={handleOpenAddEmployee}
                  className="h-10 text-xs font-bold whitespace-nowrap"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Tambah Pegawai
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-semibold">
                    <th className="pb-3">Pegawai</th>
                    <th className="pb-3">NIP</th>
                    <th className="pb-3">Divisi / Unit Kerja</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredEmployees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50">
                      <td className="py-3">
                        <div className="font-bold text-slate-800">{emp.name}</div>
                        <div className="text-xs text-slate-400">{emp.email}</div>
                      </td>
                      <td className="py-3 font-mono text-slate-600">{emp.nip}</td>
                      <td className="py-3 text-slate-600">{emp.department || "-"}</td>
                      <td className="py-3">
                        <Badge
                          variant={
                            emp.role === "ADMIN"
                              ? "destructive"
                              : emp.role === "HEAD"
                              ? "purple"
                              : "info"
                          }
                        >
                          {emp.role}
                        </Badge>
                      </td>
                      <td className="py-3 text-right space-x-2">
                        <button
                          onClick={() => handleOpenEditEmployee(emp)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-primary-600"
                          title="Edit Pegawai"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        {emp.id !== session?.user?.id && (
                          <button
                            onClick={() =>
                              handleDeleteEmployee(emp.id, emp.name)
                            }
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            title="Hapus Pegawai"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 2: VERIFIKASI IZIN & CUTI */}
      {activeTab === "leaves" && (
        <Card>
          <CardHeader>
            <CardTitle>Verifikasi Pengajuan Izin & Cuti</CardTitle>
            <CardDescription>
              Tinjau dan proses permohonan izin sakit, cuti, dan tugas dinas luar pegawai
            </CardDescription>
          </CardHeader>
          <CardContent>
            {leaveRequests.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-400">
                Tidak ada pengajuan izin yang tercatat.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-bold bg-slate-50 dark:bg-slate-800/80">
                      <th className="py-3 px-3 rounded-l-lg">Pegawai</th>
                      <th className="py-3 px-3">Tipe</th>
                      <th className="py-3 px-3">Periode</th>
                      <th className="py-3 px-3">Alasan</th>
                      <th className="pb-3 px-3">Bukti</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 rounded-r-lg text-right">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {leaveRequests.map((leave) => (
                      <tr key={leave.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition">
                        <td className="py-3 px-3">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {leave.user?.name}
                          </div>
                          <div className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                            NIP: {leave.user?.nip}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700">
                            {leave.type}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-slate-800 dark:text-slate-200 font-semibold whitespace-nowrap">
                          {formatShortDate(leave.startDate)} s/d{" "}
                          {formatShortDate(leave.endDate)}
                        </td>
                        <td className="py-3 px-3 text-slate-800 dark:text-slate-200 font-medium max-w-xs break-words">
                          {leave.reason}
                        </td>
                        <td className="py-3 px-3">
                          {leave.attachmentUrl ? (
                            <a
                              href={leave.attachmentUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-primary-600 dark:text-primary-400 font-bold underline hover:text-primary-800"
                            >
                              Lihat Bukti
                            </a>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500 italic">-</span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <Badge
                            variant={
                              leave.status === "APPROVED"
                                ? "success"
                                : leave.status === "REJECTED"
                                ? "destructive"
                                : "warning"
                            }
                            className="font-bold text-xs px-2.5 py-0.5"
                          >
                            {leave.status === "APPROVED"
                              ? "✓ Disetujui"
                              : leave.status === "REJECTED"
                              ? "✕ Ditolak"
                              : "⏳ Menunggu"}
                          </Badge>
                          {leave.approvedBy && (
                            <span className="block text-[11px] text-slate-600 dark:text-slate-400 font-medium mt-1">
                              Oleh: {leave.approvedBy}
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          {leave.status === "PENDING" ? (
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="emerald"
                                onClick={() =>
                                  handleVerifyLeave(leave.id, "APPROVED")
                                }
                                disabled={isProcessingLeave === leave.id}
                              >
                                Setujui
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() =>
                                  handleVerifyLeave(leave.id, "REJECTED")
                                }
                                disabled={isProcessingLeave === leave.id}
                              >
                                Tolak
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 italic">
                              Selesai diverifikasi
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 3: SETTING LOKASI KANTOR */}
      {activeTab === "office" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Pengaturan Geofencing Kantor BAPAS</CardTitle>
              <CardDescription>
                Tentukan titik koordinat pusat kantor dan radius batas toleransi presensi dalam satuan meter
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveOffice} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Lokasi Kantor
                  </label>
                  <Input
                    type="text"
                    value={officeSettings.name}
                    onChange={(e) =>
                      setOfficeSettings((prev) => ({
                        ...prev,
                        name: e.target.value,
                      }))
                    }
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Latitude
                    </label>
                    <Input
                      type="number"
                      step="any"
                      value={officeSettings.latitude}
                      onChange={(e) =>
                        setOfficeSettings((prev) => ({
                          ...prev,
                          latitude: parseFloat(e.target.value),
                        }))
                      }
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Longitude
                    </label>
                    <Input
                      type="number"
                      step="any"
                      value={officeSettings.longitude}
                      onChange={(e) =>
                        setOfficeSettings((prev) => ({
                          ...prev,
                          longitude: parseFloat(e.target.value),
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Radius Toleransi (Meter)
                  </label>
                  <Input
                    type="number"
                    min="5"
                    max="1000"
                    value={officeSettings.radiusMeters}
                    onChange={(e) =>
                      setOfficeSettings((prev) => ({
                        ...prev,
                        radiusMeters: parseFloat(e.target.value),
                      }))
                    }
                    required
                  />
                  <span className="text-[11px] text-slate-400 mt-1 block">
                    Pegawai yang berjarak lebih dari nilai ini akan ditolak otomatis saat absensi.
                  </span>
                </div>

                <Button
                  type="submit"
                  disabled={isSavingOffice}
                  className="w-full font-bold"
                >
                  {isSavingOffice ? "Menyimpan..." : "Simpan Perubahan Koordinat"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="flex flex-col justify-between">
            <CardHeader>
              <CardTitle>Titik Acuan BAPAS Polewali</CardTitle>
              <CardDescription>
                Koordinat acuan bawaan BAPAS Kelas II Polewali, Sulawesi Barat
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Alamat Resmi:</span>
                  <span className="font-bold text-slate-800">Polewali Mandar, Sulbar</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Titik GPS Bawaan:</span>
                  <span className="font-mono text-slate-800">-3.4328, 119.3421</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Radius Standar:</span>
                  <span className="font-bold text-emerald-600">50 Meter</span>
                </div>
              </div>

              <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-xs text-sky-800">
                <p className="font-bold mb-1">Tips Kalibrasi Lokasi:</p>
                <p>
                  Jika pegawai sering mengalami kendala sinyal GPS saat di dalam gedung, naikkan radius toleransi menjadi 70 - 100 meter untuk mengakomodasi deviasi akurasi antena ponsel.
                </p>
              </div>

              <Button
                variant="outline"
                onClick={() =>
                  setOfficeSettings({
                    name: "Kantor BAPAS Kelas II Polewali",
                    latitude: -3.4328,
                    longitude: 119.3421,
                    radiusMeters: 50.0,
                  })
                }
                className="w-full text-xs"
              >
                Reset ke Koordinat Default BAPAS Polewali
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TAB 4: EKSPOR REKAP EXCEL */}
      {activeTab === "export" && (
        <Card className="max-w-xl mx-auto border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-md">
          <CardHeader>
            <div className="flex items-center space-x-3">
              <div className="p-3 rounded-2xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 shadow-sm">
                <FileSpreadsheet className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-lg font-black text-slate-900 dark:text-white">
                  Ekspor Rekapitulasi Presensi
                </CardTitle>
                <CardDescription className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Unduh lembar kerja Microsoft Excel (.xlsx) untuk laporan bulanan
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-100 mb-1.5">
                  Pilih Bulan
                </label>
                <select
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                  value={exportMonth}
                  onChange={(e) => setExportMonth(Number(e.target.value))}
                >
                  {[
                    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
                    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
                  ].map((m, idx) => (
                    <option key={idx + 1} value={idx + 1} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-extrabold text-slate-800 dark:text-slate-100 mb-1.5">
                  Pilih Tahun
                </label>
                <select
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white p-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-500 shadow-sm"
                  value={exportYear}
                  onChange={(e) => setExportYear(Number(e.target.value))}
                >
                  {[2024, 2025, 2026, 2027].map((y) => (
                    <option key={y} value={y} className="bg-white dark:bg-slate-800 text-slate-900 dark:text-white">
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 p-4 border border-slate-200 dark:border-slate-700 text-xs space-y-2">
              <p className="font-extrabold text-slate-900 dark:text-white text-sm">
                Isi Berkas Excel yang Diekspor:
              </p>
              <ul className="list-disc list-inside space-y-1 text-slate-700 dark:text-slate-200 font-medium">
                <li>Nomor Urut & Tanggal Kehadiran</li>
                <li>NIP & Nama Lengkap Pegawai</li>
                <li>Unit Kerja / Divisi</li>
                <li>Jam Masuk & Jam Pulang (WITA)</li>
                <li>Status (Hadir Tepat Waktu / Terlambat / Pulang Cepat)</li>
                <li>Koordinat GPS saat Presensi</li>
              </ul>
            </div>

            <Button
              onClick={handleExportExcel}
              disabled={isExporting}
              className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-lg shadow-emerald-900/20 active:scale-98 transition"
            >
              <Download className="mr-2 h-5 w-5 text-white" />
              {isExporting ? "Menyiapkan Berkas Excel..." : "Unduh Rekap Excel (.xlsx)"}
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Modal Tambah / Edit Pegawai */}
      {isEmployeeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl border border-slate-100">
            <h3 className="text-lg font-black text-slate-900 mb-1">
              {editingEmployee ? "Ubah Data Pegawai" : "Tambah Pegawai Baru"}
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Lengkapi formulir biodata dan hak akses pegawai BAPAS
            </p>

            <form onSubmit={handleSaveEmployee} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nomor Induk Pegawai (NIP)
                </label>
                <Input
                  type="text"
                  placeholder="Contoh: 199501012020121003"
                  value={employeeFormData.nip}
                  onChange={(e) =>
                    setEmployeeFormData((prev) => ({
                      ...prev,
                      nip: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Lengkap & Gelar
                </label>
                <Input
                  type="text"
                  placeholder="Contoh: Ahmad Fauzi, S.Tr.Pas"
                  value={employeeFormData.name}
                  onChange={(e) =>
                    setEmployeeFormData((prev) => ({
                      ...prev,
                      name: e.target.value,
                    }))
                  }
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Email Kedinasan
                  </label>
                  <Input
                    type="email"
                    placeholder="nama@bapas.go.id"
                    value={employeeFormData.email}
                    onChange={(e) =>
                      setEmployeeFormData((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Peran / Role Akses
                  </label>
                  <select
                    className="w-full rounded-xl border border-slate-300 p-2 text-sm"
                    value={employeeFormData.role}
                    onChange={(e) =>
                      setEmployeeFormData((prev) => ({
                        ...prev,
                        role: e.target.value,
                      }))
                    }
                  >
                    <option value="EMPLOYEE">PEGAWAI</option>
                    <option value="HEAD">PIMPINAN / KEPALA</option>
                    <option value="ADMIN">ADMINISTRATOR</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Unit Kerja / Divisi
                </label>
                <Input
                  type="text"
                  placeholder="Contoh: Bimbingan Klien Pemasyarakatan"
                  value={employeeFormData.department}
                  onChange={(e) =>
                    setEmployeeFormData((prev) => ({
                      ...prev,
                      department: e.target.value,
                    }))
                  }
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {editingEmployee
                    ? "Kata Sandi Baru (Kosongkan jika tidak diubah)"
                    : "Kata Sandi Default"}
                </label>
                <Input
                  type="password"
                  placeholder="Minimal 6 karakter..."
                  value={employeeFormData.password}
                  onChange={(e) =>
                    setEmployeeFormData((prev) => ({
                      ...prev,
                      password: e.target.value,
                    }))
                  }
                  required={!editingEmployee}
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEmployeeModalOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" disabled={isSavingEmployee}>
                  {isSavingEmployee ? "Menyimpan..." : "Simpan Data"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

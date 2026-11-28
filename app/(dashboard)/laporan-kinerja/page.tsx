"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useSession } from 'next-auth/react';
import {
  Search,
  Filter,
  RotateCcw,
  Upload,
  FileText,
  Trash2,
  Download,
  Users,
  PlusCircle,
  FileCheck,
  CheckCircle2,
  AlertCircle,
  FolderOpen,
  Eye,
  X,
  FileSpreadsheet,
  FileImage,
  FileCode
} from 'lucide-react';

type DocumentItem = {
  name: string;
  url: string;
  size?: number;
  uploadedAt?: string;
};

type Report = {
  id: string;
  title: string; // Nama Lengkap / NIP
  rank?: string | null; // Pangkat
  position?: string | null; // Jabatan
  documentUrl: string;
  createdAt: string;
};

export default function LaporanKinerjaPage() {
  const { data: session } = useSession();
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  // Form input states
  const [title, setTitle] = useState('');
  const [rank, setRank] = useState('');
  const [position, setPosition] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Search and Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRank, setSelectedRank] = useState('');
  const [selectedPosition, setSelectedPosition] = useState('');

  // Modal State for viewing documents
  const [selectedReportForModal, setSelectedReportForModal] = useState<Report | null>(null);
  const [additionalFiles, setAdditionalFiles] = useState<File[]>([]);
  const [isUploadingAdditional, setIsUploadingAdditional] = useState(false);
  const [modalMessage, setModalMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [deletingFileUrl, setDeletingFileUrl] = useState<string | null>(null);

  const isAdmin = session?.user?.role === 'ADMIN';

  // Helper to parse documentUrl into array of DocumentItem
  const parseDocuments = (docStr: string): DocumentItem[] => {
    if (!docStr) return [];
    if (docStr.trim().startsWith('[')) {
      try {
        const parsed = JSON.parse(docStr);
        if (Array.isArray(parsed)) {
          return parsed.map((item, idx) => {
            if (typeof item === 'string') {
              const name = item.split('/').pop() || `Dokumen ${idx + 1}`;
              return { name, url: item };
            }
            return {
              name: item.name || item.url?.split('/').pop() || `Dokumen ${idx + 1}`,
              url: item.url || '',
              size: item.size,
              uploadedAt: item.uploadedAt,
            };
          });
        }
      } catch {}
    }
    const fileName = docStr.split('/').pop() || 'Dokumen';
    return [{ name: fileName, url: docStr }];
  };

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/performance-reports');
      if (res.ok) {
        const data = await res.json();
        setReports(data);
      }
    } catch (err) {
      console.error('Gagal mengambil data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  // Handle multiple files selection (up to 10 files)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selected = Array.from(e.target.files);
      if (selected.length > 10) {
        alert('Maksimal 10 file dokumen yang dapat dipilih sekaligus');
        e.target.value = '';
        return;
      }
      setFiles(selected);
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setStatusMessage({ type: 'error', text: 'Nama Lengkap / NIP wajib diisi!' });
      return;
    }
    if (files.length === 0) {
      setStatusMessage({ type: 'error', text: 'Silakan pilih minimal 1 file dokumen!' });
      return;
    }

    try {
      setIsSubmitting(true);
      setStatusMessage(null);
      const form = new FormData();
      form.append('title', title.trim());
      if (rank.trim()) form.append('rank', rank.trim());
      if (position.trim()) form.append('position', position.trim());

      files.forEach(f => {
        form.append('document', f);
      });

      const res = await fetch('/api/performance-reports', {
        method: 'POST',
        body: form,
      });

      if (res.ok) {
        setStatusMessage({
          type: 'success',
          text: `Berhasil menambahkan data pegawai dengan ${files.length} dokumen tersimpan!`,
        });
        setTitle('');
        setRank('');
        setPosition('');
        setFiles([]);
        const fileInput = document.getElementById('file-upload-input') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
        fetchReports();
      } else {
        const errText = await res.text();
        setStatusMessage({ type: 'error', text: `Gagal mengunggah: ${errText}` });
      }
    } catch {
      setStatusMessage({ type: 'error', text: 'Terjadi kesalahan saat mengunggah.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, titleStr: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus data "${titleStr}" beserta seluruh dokumennya?`)) return;
    try {
      const res = await fetch(`/api/performance-reports?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        if (selectedReportForModal?.id === id) {
          setSelectedReportForModal(null);
        }
        fetchReports();
      } else {
        alert('Gagal menghapus data.');
      }
    } catch {
      alert('Terjadi kesalahan saat menghapus data.');
    }
  };

  const openModal = (report: Report) => {
    setSelectedReportForModal(report);
    setAdditionalFiles([]);
    setModalMessage(null);
  };

  const closeModal = () => {
    setSelectedReportForModal(null);
    setAdditionalFiles([]);
    setModalMessage(null);
  };

  const handleUploadAdditional = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReportForModal) return;
    if (additionalFiles.length === 0) {
      setModalMessage({ type: 'error', text: 'Pilih minimal 1 file dokumen untuk ditambahkan!' });
      return;
    }

    try {
      setIsUploadingAdditional(true);
      setModalMessage(null);
      const form = new FormData();
      form.append('id', selectedReportForModal.id);
      form.append('action', 'add_files');
      additionalFiles.forEach(f => {
        form.append('document', f);
      });

      const res = await fetch('/api/performance-reports', {
        method: 'PATCH',
        body: form,
      });

      if (res.ok) {
        const updatedReport: Report = await res.json();
        setSelectedReportForModal(updatedReport);
        setReports(prev => prev.map(r => (r.id === updatedReport.id ? updatedReport : r)));
        setAdditionalFiles([]);
        const fileInput = document.getElementById('modal-file-upload-input') as HTMLInputElement;
        if (fileInput) fileInput.value = '';
        setModalMessage({
          type: 'success',
          text: `Berhasil menambahkan ${additionalFiles.length} berkas dokumen ke arsip pegawai!`,
        });
      } else {
        const errText = await res.text();
        setModalMessage({ type: 'error', text: `Gagal menambah dokumen: ${errText}` });
      }
    } catch {
      setModalMessage({ type: 'error', text: 'Terjadi kesalahan saat mengunggah dokumen tambahan.' });
    } finally {
      setIsUploadingAdditional(false);
    }
  };

  const handleDeleteSingleFile = async (fileUrl: string, fileName: string) => {
    if (!selectedReportForModal) return;
    if (!confirm(`Apakah Anda yakin ingin menghapus berkas "${fileName}" dari arsip dokumen pegawai ini?`)) return;

    try {
      setDeletingFileUrl(fileUrl);
      setModalMessage(null);
      const res = await fetch('/api/performance-reports', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedReportForModal.id,
          action: 'delete_file',
          fileUrl,
        }),
      });

      if (res.ok) {
        const updatedReport: Report = await res.json();
        setSelectedReportForModal(updatedReport);
        setReports(prev => prev.map(r => (r.id === updatedReport.id ? updatedReport : r)));
        setModalMessage({
          type: 'success',
          text: `Berkas "${fileName}" berhasil dihapus.`,
        });
      } else {
        const errText = await res.text();
        setModalMessage({ type: 'error', text: `Gagal menghapus berkas: ${errText}` });
      }
    } catch {
      setModalMessage({ type: 'error', text: 'Terjadi kesalahan saat menghapus berkas.' });
    } finally {
      setDeletingFileUrl(null);
    }
  };

  // Distinct options for dropdowns
  const rankOptions = useMemo(() => {
    const list = reports.map(r => r.rank).filter((r): r is string => Boolean(r && r.trim()));
    return Array.from(new Set(list));
  }, [reports]);

  const positionOptions = useMemo(() => {
    const list = reports.map(r => r.position).filter((p): p is string => Boolean(p && p.trim()));
    return Array.from(new Set(list));
  }, [reports]);

  // Filtered reports
  const filteredReports = useMemo(() => {
    return reports.filter(item => {
      const matchSearch =
        !searchTerm.trim() ||
        (item.title && item.title.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.rank && item.rank.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.position && item.position.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (item.documentUrl && item.documentUrl.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchRank = !selectedRank || item.rank === selectedRank;
      const matchPosition = !selectedPosition || item.position === selectedPosition;

      return matchSearch && matchRank && matchPosition;
    });
  }, [reports, searchTerm, selectedRank, selectedPosition]);

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedRank('');
    setSelectedPosition('');
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (ext === 'pdf') return <FileText className="w-5 h-5 text-rose-400" />;
    if (['jpg', 'jpeg', 'png'].includes(ext || '')) return <FileImage className="w-5 h-5 text-emerald-400" />;
    if (['xls', 'xlsx'].includes(ext || '')) return <FileSpreadsheet className="w-5 h-5 text-green-400" />;
    return <FileCode className="w-5 h-5 text-blue-400" />;
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 sm:p-8 space-y-6">
      {/* Header Halaman */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-blue-900 pb-5">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-900 text-white shadow-lg shadow-blue-950">
              <Users className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                DATABASE PEGAWAI
              </h1>
              <p className="text-xs sm:text-sm text-blue-200 font-medium">
                Pencarian dan Pengelolaan Berkas Arsip Dokumen Pegawai BAPAS Polewali
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold px-3.5 py-1.5 rounded-xl bg-blue-900 text-white border border-blue-800 shadow">
            Total Data Pegawai: {reports.length}
          </span>
        </div>
      </div>

      {/* Kolom Pencarian Data dan Filter */}
      <div className="rounded-2xl bg-blue-950 border border-blue-900/80 p-5 shadow-xl space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-blue-900/60">
          <Search className="w-5 h-5 text-blue-400" />
          <h2 className="text-base font-bold text-white tracking-wide">
            KOLOM PENCARIAN DATA PEGAWAI
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Input Pencarian Nama Lengkap / NIP */}
          <div className="md:col-span-5 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-blue-300">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Cari berdasarkan Nama Lengkap atau NIP..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-blue-800 text-white placeholder-blue-300/70 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm transition"
            />
          </div>

          {/* Filter Pangkat */}
          <div className="md:col-span-3 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-blue-300">
              <Filter className="w-3.5 h-3.5" />
            </div>
            <select
              value={selectedRank}
              onChange={e => setSelectedRank(e.target.value)}
              className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-slate-900 border border-blue-800 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm appearance-none transition cursor-pointer"
            >
              <option value="" className="bg-slate-900 text-white">
                -- Semua Pangkat --
              </option>
              {rankOptions.map(r => (
                <option key={r} value={r} className="bg-slate-900 text-white">
                  {r}
                </option>
              ))}
            </select>
          </div>

          {/* Filter Jabatan */}
          <div className="md:col-span-3 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-blue-300">
              <Filter className="w-3.5 h-3.5" />
            </div>
            <select
              value={selectedPosition}
              onChange={e => setSelectedPosition(e.target.value)}
              className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-slate-900 border border-blue-800 text-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm appearance-none transition cursor-pointer"
            >
              <option value="" className="bg-slate-900 text-white">
                -- Semua Jabatan --
              </option>
              {positionOptions.map(p => (
                <option key={p} value={p} className="bg-slate-900 text-white">
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Tombol Reset Filter */}
          <div className="md:col-span-1">
            <button
              onClick={resetFilters}
              title="Reset Pencarian"
              className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-blue-900 hover:bg-blue-800 border border-blue-700 text-white font-semibold text-xs shadow transition active:scale-95"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Indikator Hasil Pencarian */}
        <div className="flex items-center justify-between text-xs text-blue-200 pt-1">
          <span>
            Menampilkan <strong className="text-white">{filteredReports.length}</strong> dari{' '}
            <strong className="text-white">{reports.length}</strong> pegawai
          </span>
          {(searchTerm || selectedRank || selectedPosition) && (
            <span className="text-amber-300 font-medium">
              * Filter pencarian sedang aktif
            </span>
          )}
        </div>
      </div>

      {/* Form Tambah Pegawai & Upload Dokumen (Khusus Admin) */}
      {isAdmin && (
        <div className="rounded-2xl bg-blue-950 border border-blue-900 p-5 shadow-xl space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-blue-900/60">
            <PlusCircle className="w-5 h-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white tracking-wide">
              TAMBAH PEGAWAI & UNGGAH BERKAS DOKUMEN (HINGGA 10 DOKUMEN)
            </h2>
          </div>

          {statusMessage && (
            <div
              className={`p-3 rounded-xl flex items-center gap-2 text-sm font-semibold ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-950 border border-emerald-700 text-emerald-200'
                  : 'bg-rose-950 border border-rose-700 text-rose-200'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-blue-200 mb-1">
                  Nama Lengkap / NIP <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Ahmad Yani / 198501012010011002"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-blue-800 px-3.5 py-2.5 text-white placeholder-blue-300/60 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-200 mb-1">
                  Pangkat / Golongan
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Penata Muda (III/a)"
                  value={rank}
                  onChange={e => setRank(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-blue-800 px-3.5 py-2.5 text-white placeholder-blue-300/60 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-blue-200 mb-1">
                  Jabatan
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Pembimbing Kemasyarakatan"
                  value={position}
                  onChange={e => setPosition(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-blue-800 px-3.5 py-2.5 text-white placeholder-blue-300/60 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                />
              </div>
            </div>

            {/* Input Berkas File */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-blue-200">
                Pilih Berkas Dokumen (Bisa langsung memilih hingga 10 file sekaligus - PDF, Foto, Word, Excel)
              </label>
              <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                <input
                  id="file-upload-input"
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                  onChange={handleFileChange}
                  className="w-full rounded-xl bg-slate-900 border border-blue-800 px-3 py-2 text-sm text-blue-200 file:mr-3 file:py-1.5 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-900 file:text-white hover:file:bg-blue-800 cursor-pointer"
                />

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full sm:w-auto shrink-0 flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-5 py-2.5 shadow-lg transition active:scale-95 disabled:opacity-50 text-sm"
                >
                  <Upload className="w-4 h-4 text-white" />
                  <span>{isSubmitting ? 'Menyimpan...' : 'Unggah & Simpan'}</span>
                </button>
              </div>

              {files.length > 0 && (
                <div className="p-3 rounded-xl bg-slate-900 border border-blue-900 text-xs text-blue-200 space-y-1">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <FileCheck className="w-4 h-4 text-emerald-400" />
                    {files.length} dokumen dipilih untuk diunggah:
                  </span>
                  <ul className="list-disc pl-5 max-h-24 overflow-y-auto space-y-0.5">
                    {files.map((f, idx) => (
                      <li key={idx}>
                        {f.name} ({(f.size / 1024).toFixed(1)} KB)
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Tabel Database Pegawai */}
      <div className="rounded-2xl bg-blue-950 border border-blue-900 overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 bg-blue-900/60 border-b border-blue-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-300" />
            <h3 className="text-sm font-bold text-white tracking-wider uppercase">
              TABEL DATABASE PEGAWAI
            </h3>
          </div>
          <span className="text-xs text-blue-200">
            Total Tampil: {filteredReports.length} pegawai
          </span>
        </div>

        <div className="overflow-x-auto pb-2 scrollbar-thin">
          <table className="w-full text-left text-sm border-collapse min-w-[680px]">
            <thead>
              <tr className="bg-blue-900/90 text-white border-b border-blue-800 text-xs uppercase font-extrabold tracking-wider">
                <th className="py-3.5 px-4 w-12 text-center text-white">No.</th>
                <th className="py-3.5 px-4 text-white">Nama Lengkap / NIP</th>
                <th className="py-3.5 px-4 text-white">Pangkat</th>
                <th className="py-3.5 px-4 text-white">Jabatan</th>
                <th className="py-3.5 px-4 text-white">Tanggal Masuk</th>
                <th className="py-3.5 px-4 text-center text-white">Berkas Pegawai</th>
                {isAdmin && <th className="py-3.5 px-4 text-center text-white w-24">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-900/50">
              {loading ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="py-10 text-center text-blue-300">
                    Memuat data pegawai...
                  </td>
                </tr>
              ) : filteredReports.length === 0 ? (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} className="py-10 text-center text-blue-300">
                    <div className="flex flex-col items-center justify-center space-y-2">
                      <Search className="w-8 h-8 text-blue-400 opacity-60" />
                      <p className="font-semibold text-white">Data tidak ditemukan</p>
                      <p className="text-xs text-blue-300">
                        {searchTerm || selectedRank || selectedPosition
                          ? 'Tidak ada data pegawai yang sesuai dengan kriteria pencarian.'
                          : 'Belum ada data pegawai yang tersimpan.'}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredReports.map((report, index) => {
                  const docs = parseDocuments(report.documentUrl);
                  return (
                    <tr
                      key={report.id}
                      className="bg-slate-900/90 hover:bg-blue-900/40 text-white transition-colors"
                    >
                      <td className="py-3.5 px-4 text-center text-blue-300 font-mono text-xs">
                        {index + 1}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-white">
                        {report.title}
                      </td>
                      <td className="py-3.5 px-4 text-blue-200">
                        {report.rank ? (
                          <span className="px-2 py-0.5 rounded-md bg-blue-900 text-white border border-blue-800 text-xs">
                            {report.rank}
                          </span>
                        ) : (
                          <span className="text-blue-400 text-xs italic">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-blue-200">
                        {report.position || <span className="text-blue-400 text-xs italic">-</span>}
                      </td>
                      <td className="py-3.5 px-4 text-blue-300 text-xs">
                        {new Date(report.createdAt).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>

                      {/* KOLOM BERKAS PEGAWAI: Tombol Menu Dokumen yang membuka daftar dokumen */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => openModal(report)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold border border-blue-700 shadow-md transition-all hover:scale-105 active:scale-95"
                            title="Klik untuk melihat berkas dokumen pegawai"
                          >
                            <FolderOpen className="w-4 h-4 text-amber-400 shrink-0" />
                            <span>Dokumen</span>
                            <span className="rounded-full bg-blue-800 px-2 py-0.5 text-[10px] font-extrabold text-blue-200 border border-blue-700">
                              {docs.length}
                            </span>
                          </button>

                          {isAdmin && (
                            <button
                              onClick={() => openModal(report)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-emerald-100 text-xs font-bold border border-emerald-600 shadow transition-all hover:scale-105 active:scale-95"
                              title="Tambah / Upload file baru untuk pegawai ini"
                            >
                              <PlusCircle className="w-3.5 h-3.5 text-emerald-300" />
                              <span className="hidden sm:inline">Tambah File</span>
                            </button>
                          )}
                        </div>
                      </td>

                      {isAdmin && (
                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => handleDelete(report.id, report.title)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-200 border border-rose-800 text-xs font-bold transition shadow active:scale-95"
                            title="Hapus Data Pegawai"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                            <span>Hapus</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL POPUP: Menampilkan Dokumen-dokumen ketika tombol "Dokumen" diklik */}
      {selectedReportForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-2xl rounded-2xl bg-slate-950 border-2 border-blue-800 shadow-2xl p-4 sm:p-6 text-white space-y-4 max-h-[90vh] flex flex-col">
            {/* Header Modal */}
            <div className="flex items-start justify-between border-b border-blue-900 pb-3">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="p-2 sm:p-2.5 rounded-xl bg-blue-900 text-amber-400 border border-blue-700 shrink-0">
                  <FolderOpen className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-lg font-black text-white truncate">
                    BERKAS ARSIP DOKUMEN PEGAWAI
                  </h3>
                  <p className="text-xs sm:text-sm font-semibold text-blue-300 truncate">
                    {selectedReportForModal.title}
                  </p>
                  {(selectedReportForModal.rank || selectedReportForModal.position) && (
                    <p className="text-xs text-blue-400 mt-0.5">
                      {[selectedReportForModal.rank, selectedReportForModal.position]
                        .filter(Boolean)
                        .join(' • ')}
                    </p>
                  )}
                </div>
              </div>

              <button
                onClick={closeModal}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-blue-900 text-blue-300 hover:text-white border border-blue-800 transition"
                title="Tutup Modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Status Notifikasi Modal */}
            {modalMessage && (
              <div
                className={`p-3 rounded-xl flex items-center gap-2 text-xs font-semibold ${
                  modalMessage.type === 'success'
                    ? 'bg-emerald-950 border border-emerald-700 text-emerald-200'
                    : 'bg-rose-950 border border-rose-700 text-rose-200'
                }`}
              >
                {modalMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                )}
                <span>{modalMessage.text}</span>
              </div>
            )}

            {/* Form Tambah Berkas Baru ke Pegawai Ini (Khusus Admin) */}
            {isAdmin && (
              <div className="p-3.5 rounded-2xl bg-slate-900 border border-blue-800 shadow-md space-y-2.5">
                <div className="flex items-center justify-between pb-1.5 border-b border-blue-900/70">
                  <div className="flex items-center gap-2">
                    <div className="p-1 rounded-md bg-emerald-950 text-emerald-400 border border-emerald-800">
                      <Upload className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold text-white tracking-wide">
                      TAMBAHKAN BERKAS KE DATA PEGAWAI INI
                    </span>
                  </div>
                  <span className="text-[11px] text-blue-300">
                    (Bisa pilih s/d 10 file baru)
                  </span>
                </div>

                <form onSubmit={handleUploadAdditional} className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      id="modal-file-upload-input"
                      type="file"
                      multiple
                      accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                      onChange={e => {
                        if (e.target.files) {
                          const selected = Array.from(e.target.files);
                          if (selected.length > 10) {
                            alert('Maksimal 10 file dokumen yang dapat dipilih sekaligus');
                            e.target.value = '';
                            return;
                          }
                          setAdditionalFiles(selected);
                        }
                      }}
                      className="w-full rounded-xl bg-slate-950 border border-blue-800 px-3 py-1.5 text-xs text-blue-200 file:mr-2.5 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-900 file:text-white hover:file:bg-blue-800 cursor-pointer"
                    />

                    <button
                      type="submit"
                      disabled={isUploadingAdditional || additionalFiles.length === 0}
                      className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition active:scale-95 disabled:opacity-50"
                    >
                      {isUploadingAdditional ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                          <span>Menyimpan...</span>
                        </>
                      ) : (
                        <>
                          <PlusCircle className="w-3.5 h-3.5 text-emerald-200" />
                          <span>Upload File</span>
                        </>
                      )}
                    </button>
                  </div>

                  {additionalFiles.length > 0 && (
                    <div className="text-[11px] text-emerald-300 pl-1 font-medium flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">
                        {additionalFiles.length} file dipilih: {additionalFiles.map(f => f.name).join(', ')}
                      </span>
                    </div>
                  )}
                </form>
              </div>
            )}

            {/* List Dokumen di dalam modal */}
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {(() => {
                const docs = parseDocuments(selectedReportForModal.documentUrl);
                if (docs.length === 0) {
                  return (
                    <div className="py-8 text-center text-blue-300">
                      Belum ada berkas dokumen yang tersimpan untuk pegawai ini.
                    </div>
                  );
                }

                return (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-blue-300 px-1 pb-1">
                      <span>Daftar {docs.length} Berkas Dokumen Tersedia:</span>
                    </div>

                    {docs.map((doc, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-blue-950/80 border border-blue-800/80 hover:border-blue-600 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="p-2 rounded-lg bg-slate-900 border border-blue-900 shrink-0">
                            {getFileIcon(doc.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-sm text-white truncate max-w-sm" title={doc.name}>
                              {idx + 1}. {doc.name}
                            </p>
                            {doc.size && (
                              <p className="text-[11px] text-blue-300">
                                Ukuran: {(doc.size / 1024).toFixed(1)} KB
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Tombol Aksi Dokumen */}
                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-800 text-white text-xs font-bold border border-blue-700 transition shadow"
                            title="Buka / Preview Berkas"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-300" />
                            <span>Buka</span>
                          </a>

                          <a
                            href={doc.url}
                            download={doc.name}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold border border-emerald-500 transition shadow"
                            title="Unduh Berkas ke Komputer"
                          >
                            <Download className="w-3.5 h-3.5 text-white" />
                            <span>Unduh</span>
                          </a>

                          {isAdmin && (
                            <button
                              onClick={() => handleDeleteSingleFile(doc.url, doc.name)}
                              disabled={deletingFileUrl === doc.url}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950 hover:bg-rose-900 text-rose-200 border border-rose-800 text-xs font-bold transition shadow active:scale-95 disabled:opacity-50"
                              title="Hapus berkas ini saja"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                              <span>Hapus</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Footer Modal */}
            <div className="border-t border-blue-900 pt-3 flex items-center justify-between">
              <span className="text-xs text-blue-400">
                Balai Pemasyarakatan Kelas II Polewali
              </span>
              <button
                onClick={closeModal}
                className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-800 text-white font-bold text-xs border border-blue-700 transition"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

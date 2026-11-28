'use client';
import React, { useState, useCallback, useEffect } from 'react';
import EmployeeFilterBar from '@/app/(dashboard)/database-pegawai/EmployeeFilterBar';
import EmployeeTable from '@/app/(dashboard)/database-pegawai/EmployeeTable'; // asumsi sudah ada

export default function CariPegawaiPage() {
  const [filters, setFilters] = useState<{search?: string; rank?: string; position?: string}>({});
  const [employees, setEmployees] = useState<any[]>([]);

  const fetchEmployees = useCallback(async () => {
    const qs = new URLSearchParams(filters as any).toString();
    const res = await fetch(`/api/pegawai?${qs}`);
    const data = await res.json();
    setEmployees(data);
  }, [filters]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Cari Pegawai</h1>
      <EmployeeFilterBar onFilterChange={setFilters} />
      <EmployeeTable data={employees} />
    </div>
  );
}

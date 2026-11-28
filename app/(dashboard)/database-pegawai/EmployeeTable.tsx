// EmployeeTable.tsx – renders a simple employee list table
// This component is used by the "Cari Pegawai" page.
// It expects an array of employee objects (any shape) and displays a few
// common fields. Adjust the columns as needed for your data model.

"use client";

import React from "react";

interface Employee {
  id: string | number;
  name?: string;
  rank?: string;
  position?: string;
  [key: string]: any; // allow additional fields
}

interface Props {
  data: Employee[];
}

export default function EmployeeTable({ data }: Props) {
  if (!data || data.length === 0) {
    return <p className="text-gray-500">Tidak ada data pegawai.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border border-gray-200 text-sm">
        <thead className="bg-gray-100">
          <tr>
            <th className="px-4 py-2 text-left">ID</th>
            <th className="px-4 py-2 text-left">Nama</th>
            <th className="px-4 py-2 text-left">Pangkat</th>
            <th className="px-4 py-2 text-left">Jabatan</th>
          </tr>
        </thead>
        <tbody>
          {data.map((emp) => (
            <tr key={emp.id} className="border-t border-gray-200">
              <td className="px-4 py-2">{emp.id}</td>
              <td className="px-4 py-2">{emp.name ?? emp.nama ?? "-"}</td>
              <td className="px-4 py-2">{emp.rank ?? emp.pangkat ?? "-"}</td>
              <td className="px-4 py-2">{emp.position ?? emp.jabatan ?? "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

import React, { useState, useEffect } from 'react';

interface FilterProps {
  onFilterChange: (filters: { search?: string; rank?: string; position?: string }) => void;
}

// Simple reusable filter bar for Database Pegawai
const EmployeeFilterBar: React.FC<FilterProps> = ({ onFilterChange }) => {
  const [search, setSearch] = useState('');
  const [rank, setRank] = useState('');
  const [position, setPosition] = useState('');
  const [rankOptions, setRankOptions] = useState<string[]>([]);
  const [positionOptions, setPositionOptions] = useState<string[]>([]);

  // Fetch distinct ranks & positions for dropdowns (once)
  useEffect(() => {
    const fetchOptions = async () => {
      const res = await fetch('/api/pegawai?distinct=rank,position');
      if (res.ok) {
        const data = await res.json();
        setRankOptions(data.ranks ?? []);
        setPositionOptions(data.positions ?? []);
      }
    };
    fetchOptions();
  }, []);

  // Debounce search to avoid too many requests
  useEffect(() => {
    const handler = setTimeout(() => {
      onFilterChange({ search, rank, position });
    }, 300);
    return () => clearTimeout(handler);
  }, [search, rank, position, onFilterChange]);

  return (
    <div className="flex flex-wrap gap-3 items-center p-4 bg-gray-50 rounded-md shadow-sm mb-4">
      <input
        type="text"
        placeholder="Cari nama atau NIP"
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="border rounded px-3 py-1 w-60 focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <select
        value={rank}
        onChange={e => setRank(e.target.value)}
        className="border rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">-- Semua Pangkat --</option>
        {rankOptions.map(r => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
      <select
        value={position}
        onChange={e => setPosition(e.target.value)}
        className="border rounded px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">-- Semua Jabatan --</option>
        {positionOptions.map(p => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
      <button
        onClick={() => {
          setSearch('');
          setRank('');
          setPosition('');
        }}
        className="ml-auto bg-blue-900 text-white px-4 py-1 rounded hover:bg-blue-800"
      >
        Reset
      </button>
    </div>
  );
};

export default EmployeeFilterBar;

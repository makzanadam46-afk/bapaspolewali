export type Role = "ADMIN" | "EMPLOYEE" | "HEAD";
export const Role = {
  ADMIN: "ADMIN" as const,
  EMPLOYEE: "EMPLOYEE" as const,
  HEAD: "HEAD" as const,
};

export type AttendanceStatus = "HADIR" | "TERLAMBAT" | "PULANG_CEPAT";
export const AttendanceStatus = {
  HADIR: "HADIR" as const,
  TERLAMBAT: "TERLAMBAT" as const,
  PULANG_CEPAT: "PULANG_CEPAT" as const,
};

export type LeaveType = "IZIN" | "SAKIT" | "CUTI" | "DINAS_LUAR";
export const LeaveType = {
  IZIN: "IZIN" as const,
  SAKIT: "SAKIT" as const,
  CUTI: "CUTI" as const,
  DINAS_LUAR: "DINAS_LUAR" as const,
};

export type LeaveStatus = "PENDING" | "APPROVED" | "REJECTED";
export const LeaveStatus = {
  PENDING: "PENDING" as const,
  APPROVED: "APPROVED" as const,
  REJECTED: "REJECTED" as const,
};

export type Theme = "forest" | "desert" | "spring" | "space";
export type EmployeeRole = "employee" | "admin" | "super_admin";

export interface EmployeeUser {
  id: string;
  employeeId: string;
  name: string;
  role: EmployeeRole;
  theme: Theme | null;
}

export type OvertimeStatus = "none" | "accepted" | "declined" | "auto_checkout";
export type AttendanceStatus = "working" | "checked_out" | "absent";

export interface AttendanceRecord {
  _id: string;
  employeeId: string;
  date: string;
  checkInTime: string;
  checkOutTime: string | null;
  totalMinutes: number;
  status: AttendanceStatus;
  overtimeStatus: OvertimeStatus;
  auditTrail?: AuditEntry[];
}

export interface TodayAttendanceResponse {
  date: string;
  record: AttendanceRecord | null;
  reportSubmitted: boolean;
}

export interface WorkReport {
  _id: string;
  employeeId: string;
  date: string;
  workCompleted: string;
  pendingWork: string;
  problemsFaced: string;
  additionalRemarks: string;
  adminFeedback: string;
  submittedAt: string;
}

export interface HistoryResponse {
  attendance: AttendanceRecord[];
  reports: WorkReport[];
}

export interface ProfileResponse {
  employeeId: string;
  name: string;
  role: EmployeeRole;
  theme: Theme | null;
  xp: number;
  level: number;
  achievementsEnabled: boolean;
  achievements: string[];
  stats: {
    totalWorkingDays: number;
    totalWorkingHours: number;
    totalReports: number;
    overtimeDays: number;
  };
}

export interface AdminStats {
  date: string;
  totalEmployees: number;
  presentCount: number;
  absentCount: number;
  currentlyWorking: number;
  checkedOut: number;
  overtimeCount: number;
  pendingReports: number;
}

export interface AdminEmployee {
  _id: string;
  employeeId: string;
  name: string;
  role: EmployeeRole;
  theme: Theme | null;
  isActive: boolean;
  achievementsEnabled: boolean;
}

export interface AdminAttendanceItem {
  employeeId: string;
  name: string;
  present: boolean;
  record: AttendanceRecord | null;
}

export interface AdminReportsResponse {
  date: string;
  reports: WorkReport[];
  pendingEmployees: { _id: string; employeeId: string; name: string }[];
}

export interface AuditEntry {
  editedBy: string;
  editedAt: string;
  reason: string;
  previousCheckIn: string;
  previousCheckOut: string | null;
}

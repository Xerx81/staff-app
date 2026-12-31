import mongoose, { Schema, Types } from "mongoose";

export type OvertimeStatus = "none" | "accepted" | "declined" | "auto_checkout";
export type AttendanceStatus = "working" | "checked_out" | "absent";

export interface IAuditEntry {
  editedBy: string; // Admin's employeeId
  editedAt: Date;
  reason: string;
  previousCheckIn: Date;
  previousCheckOut: Date | null;
}

export interface IAttendance {
  employee: Types.ObjectId;
  employeeId: string;
  date: string;
  checkInTime: Date;
  checkOutTime: Date | null;
  totalMinutes: number;
  status: AttendanceStatus;
  overtimeStatus: OvertimeStatus;
  overtimeRespondedAt: Date | null;
  auditTrail: IAuditEntry[];
}

const auditEntrySchema = new Schema<IAuditEntry>(
  {
    editedBy: { type: String, required: true },
    editedAt: { type: Date, default: Date.now },
    reason: { type: String, required: true },
    previousCheckIn: { type: Date, required: true },
    previousCheckOut: { type: Date, default: null },
  },
  { _id: false }
);

const attendanceSchema = new Schema<IAttendance>(
  {
    employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    employeeId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    checkInTime: { type: Date, required: true },
    checkOutTime: { type: Date, default: null },
    totalMinutes: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["working", "checked_out", "absent"],
      default: "working",
    },
    overtimeStatus: {
      type: String,
      enum: ["none", "accepted", "declined", "auto_checkout"],
      default: "none",
    },
    overtimeRespondedAt: { type: Date, default: null },
    auditTrail: { type: [auditEntrySchema], default: [] },
  },
  { timestamps: true }
);

attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });

export const Attendance = mongoose.model<IAttendance>(
  "Attendance",
  attendanceSchema
);


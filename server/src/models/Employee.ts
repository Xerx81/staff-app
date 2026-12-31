import mongoose, { Document, Schema } from "mongoose";

export type Theme = "forest" | "desert" | "spring" | "space";
export type EmployeeRole = "employee" | "admin" | "super_admin";

export interface IEmployee extends Document {
  employeeId: string;
  name: string;
  password: string;
  role: EmployeeRole;
  theme: Theme | null;
  oldDays: number;
  oldMinutes: number;
  oldReports: number;
  oldOvertime: number;
  isActive: boolean;
  xp: number;
  level: number;
  achievementsEnabled: boolean;
}

const employeeSchema = new Schema<IEmployee>(
  {
    employeeId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["employee", "admin", "super_admin"],
      default: "employee",
    },
    theme: {
      type: String,
      enum: ["forest", "desert", "spring", "space", null],
      default: null,
    },
    oldDays: { type: Number, default: 0 },
    oldMinutes: { type: Number, default: 0 },
    oldReports: { type: Number, default: 0 },
    oldOvertime: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    achievementsEnabled: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Employee = mongoose.model<IEmployee>("Employee", employeeSchema);


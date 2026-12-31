import mongoose, { Schema, Types } from "mongoose";

export interface IWorkReport {
  employee: Types.ObjectId;
  employeeId: string;
  date: string; // Format: "YYYY-MM-DD"
  workCompleted: string;
  pendingWork: string;
  problemsFaced: string;
  additionalRemarks: string;
  adminFeedback: string;
  submittedAt: Date;
}

const workReportSchema = new Schema<IWorkReport>(
  {
    employee: { type: Schema.Types.ObjectId, ref: "Employee", required: true },
    employeeId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    workCompleted: { type: String, required: true, trim: true },
    pendingWork: { type: String, default: "", trim: true },
    problemsFaced: { type: String, default: "", trim: true },
    additionalRemarks: { type: String, default: "", trim: true },
    adminFeedback: { type: String, default: "", trim: true },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// One daily report per employee per day
workReportSchema.index({ employee: 1, date: 1 }, { unique: true });

export const WorkReport = mongoose.model<IWorkReport>(
  "WorkReport",
  workReportSchema
);

import { Router, Response } from "express";
import { Attendance } from "../../models/Attendance";
import { WorkReport } from "../../models/WorkReport";
import { Employee } from "../../models/Employee";
import { getTodayDate } from "../../utils/date";
import { toCsv } from "../../utils/csv";
import { AuthRequest } from "../../middleware/auth";

const router = Router();

// GET /api/admin/export/attendance or reports, with ?date= or ?through=
router.get("/export/:kind", async (req: AuthRequest, res: Response): Promise<void> => {
  const { kind } = req.params;
  if (kind !== "attendance" && kind !== "reports") {
    res.status(404).json({ message: "Unknown export" });
    return;
  }
  const { date, through } = req.query as { date?: string; through?: string };
  const filter = date ? { date } : through ? { date: { $lte: through } } : {};
  const model: any = kind === "attendance" ? Attendance : WorkReport;
  const rows = await model.find(filter).sort({ date: 1, employeeId: 1 }).populate("employee", "name").lean();
  res.type("text/csv").send(toCsv(kind, rows));
});

// DELETE /api/admin/data?through=YYYY-MM-DD
router.delete("/data", async (req: AuthRequest, res: Response): Promise<void> => {
  const through = String(req.query.through || "");
  if (req.user?.role !== "super_admin") {
    res.status(403).json({ message: "Only a super admin can clear data." });
    return;
  }
  if (!through || through >= getTodayDate()) {
    res.status(400).json({ message: "Choose a date before today." });
    return;
  }
  const filter = { date: { $lte: through } };

  // keep lifetime totals for the profile page
  for (const employee of await Employee.find()) {
    const mine = { ...filter, employee: employee._id };
    const days = await Attendance.find({ ...mine, status: { $ne: "absent" } });
    employee.oldDays += days.length;
    employee.oldMinutes += days.reduce((sum, d) => sum + d.totalMinutes, 0);
    employee.oldOvertime += days.filter((d) => d.overtimeStatus === "accepted").length;
    employee.oldReports += await WorkReport.countDocuments(mine);
    await employee.save();
  }

  const a = await Attendance.deleteMany(filter);
  const r = await WorkReport.deleteMany(filter);
  res.json({ message: `Deleted ${a.deletedCount} attendance records and ${r.deletedCount} reports.` });
});

export default router;

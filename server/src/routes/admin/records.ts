import { Router, Response } from "express";
import { Attendance } from "../../models/Attendance";
import { WorkReport } from "../../models/WorkReport";
import { Employee } from "../../models/Employee";
import { getTodayDate } from "../../utils/date";
import { AuthRequest } from "../../middleware/auth";

const router = Router();

// 1. DASHBOARD STATISTICS — GET /api/admin/stats
router.get("/stats", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = getTodayDate();

    const [activeEmployees, todayAttendance, todayReports] = await Promise.all([
      Employee.find({ isActive: true }).select("_id"),
      Attendance.find({ date: today, status: { $ne: "absent" } }),
      WorkReport.find({ date: today }).select("employee"),
    ]);

    const totalEmployees = activeEmployees.length;
    const presentCount = todayAttendance.length;
    const absentCount = Math.max(0, totalEmployees - presentCount);
    const currentlyWorking = todayAttendance.filter((a) => a.status === "working").length;
    const checkedOut = todayAttendance.filter((a) => a.status === "checked_out").length;
    const overtimeCount = todayAttendance.filter(
      (a) => a.overtimeStatus === "accepted"
    ).length;

    const reportedEmployeeIds = new Set(todayReports.map((r) => r.employee.toString()));
    const pendingReports = todayAttendance.filter(
      (a) => !reportedEmployeeIds.has(a.employee.toString())
    ).length;

    res.json({
      date: today,
      totalEmployees,
      presentCount,
      absentCount,
      currentlyWorking,
      checkedOut,
      overtimeCount,
      pendingReports,
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    res.status(500).json({ message: "Server error fetching stats" });
  }
});

// 3. ATTENDANCE MANAGEMENT — GET /api/admin/attendance?date=YYYY-MM-DD
router.get("/attendance", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const date = (req.query.date as string) || getTodayDate();

    const [employees, records] = await Promise.all([
      Employee.find({ isActive: true }).select("_id employeeId name"),
      Attendance.find({ date }),
    ]);

    const recordMap = new Map(records.map((r) => [r.employee.toString(), r]));

    const dailyList = employees.map((emp) => {
      const rec = recordMap.get(emp._id.toString()) || null;
      return {
        employeeId: emp.employeeId,
        name: emp.name,
        present: Boolean(rec) && rec?.status !== "absent",
        record: rec,
      };
    });

    res.json({ date, list: dailyList });
  } catch (error) {
    console.error("Admin attendance error:", error);
    res.status(500).json({ message: "Server error fetching attendance" });
  }
});

// PATCH /api/admin/attendance/:id — Correct attendance with audit trail
router.patch("/attendance/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { checkInTime, checkOutTime, reason, absent } = req.body as {
      checkInTime?: string;
      checkOutTime?: string | null;
      reason?: string;
      absent?: boolean;
    };

    if (!reason || !reason.trim()) {
      res.status(400).json({ message: "A reason is required for the audit trail." });
      return;
    }

    const record = await Attendance.findById(req.params.id);
    if (!record) {
      res.status(404).json({ message: "Attendance record not found" });
      return;
    }

    const start = checkInTime ? new Date(checkInTime) : record.checkInTime;
    const end = checkOutTime ? new Date(checkOutTime) : record.checkOutTime;
    if (!absent && end && end <= start) {
      res.status(400).json({ message: "Check-out must be after check-in." });
      return;
    }

    record.auditTrail.push({
      editedBy: req.user?.employeeId || "ADMIN",
      editedAt: new Date(),
      reason: (absent ? "Marked absent: " : "") + reason.trim(),
      previousCheckIn: record.checkInTime,
      previousCheckOut: record.checkOutTime,
    });
    record.checkInTime = start;
    record.checkOutTime = end;
    record.status = absent ? "absent" : end ? "checked_out" : "working";
    record.totalMinutes = !absent && end ? Math.max(1, Math.round((end.getTime() - start.getTime()) / 60000)) : 0;

    const afterSix = end !== null && end.getHours() * 60 + end.getMinutes() > 18 * 60;
    if (absent) record.overtimeStatus = "none";
    else if (afterSix) record.overtimeStatus = "accepted";
    else if (record.overtimeStatus === "accepted") record.overtimeStatus = "none";

    await record.save();
    res.json({ message: "Attendance corrected and logged.", record });
  } catch (error) {
    console.error("Correct attendance error:", error);
    res.status(500).json({ message: "Server error correcting attendance" });
  }
});

// 4. REPORT MANAGEMENT — GET /api/admin/reports?date=YYYY-MM-DD
router.get("/reports", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const date = (req.query.date as string) || getTodayDate();

    const [reports, activeEmployees] = await Promise.all([
      WorkReport.find({ date }).populate("employee", "name employeeId").sort({ submittedAt: -1 }),
      Employee.find({ isActive: true }).select("_id employeeId name"),
    ]);

    const submittedIds = new Set(reports.map((r) => r.employeeId));
    const pendingEmployees = activeEmployees.filter(
      (emp) => !submittedIds.has(emp.employeeId)
    );

    res.json({ date, reports, pendingEmployees });
  } catch (error) {
    console.error("Admin reports error:", error);
    res.status(500).json({ message: "Server error fetching reports" });
  }
});

// PATCH /api/admin/reports/:id/feedback — Add admin feedback
router.patch("/reports/:id/feedback", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { feedback } = req.body as { feedback?: string };
    const report = await WorkReport.findById(req.params.id);
    if (!report) {
      res.status(404).json({ message: "Report not found" });
      return;
    }

    report.adminFeedback = feedback?.trim() || "";
    await report.save();

    res.json({ message: "Feedback saved.", report });
  } catch (error) {
    console.error("Report feedback error:", error);
    res.status(500).json({ message: "Server error saving feedback" });
  }
});

export default router;

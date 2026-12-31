import { getTodayDate } from "../utils/date";
import { Router, Response } from "express";
import { Attendance, OvertimeStatus } from "../models/Attendance";
import { protect, AuthRequest } from "../middleware/auth";
import { WorkReport } from "../models/WorkReport";


const router = Router();

// Helper to get today's date in YYYY-MM-DD (local server time)

// GET /api/attendance/today
router.get("/today", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = getTodayDate();
    const record = await Attendance.findOne({
      employee: req.user?.id,
      date: today,
    });

    const todayReport = await WorkReport.findOne({
        employee: req.user?.id,
        date: today,
    });
    res.json({
      date: today,
      record,
      reportSubmitted: Boolean(todayReport),
    });
  } catch (error) {
    console.error("Fetch today's attendance error:", error);
    res.status(500).json({ message: "Server error fetching attendance" });
  }
});

// POST /api/attendance/check-in
router.post("/check-in", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = getTodayDate();

    const existing = await Attendance.findOne({
      employee: req.user?.id,
      date: today,
    });

    if (existing) {
      res.status(400).json({ message: "You have already checked in today." });
      return;
    }

    const record = await Attendance.create({
      employee: req.user?.id,
      employeeId: req.user?.employeeId,
      date: today,
      checkInTime: new Date(),
      status: "working",
    });

    res.status(201).json({
      message: "Checked in successfully!",
      record,
    });
  } catch (error) {
    console.error("Check-in error:", error);
    res.status(500).json({ message: "Server error during check-in" });
  }
});

// POST /api/attendance/check-out
router.post("/check-out", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = getTodayDate();
    const record = await Attendance.findOne({
      employee: req.user?.id,
      date: today,
    });

    if (!record) {
      res.status(400).json({ message: "You have not checked in today." });
      return;
    }

    if (record.status !== "working") {
      res.status(400).json({ message: "You have already checked out today." });
      return;
    }

    const now = new Date();
    const diffMs = now.getTime() - record.checkInTime.getTime();
    const totalMinutes = Math.max(1, Math.round(diffMs / 60000));

    record.checkOutTime = now;
    record.totalMinutes = totalMinutes;
    record.status = "checked_out";
    await record.save();

    res.json({
      message: "Checked out successfully!",
      record,
    });
  } catch (error) {
    console.error("Check-out error:", error);
    res.status(500).json({ message: "Server error during check-out" });
  }
});

// POST /api/attendance/overtime
router.post("/overtime", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { decision } = req.body as { decision?: OvertimeStatus };
    const validDecisions: OvertimeStatus[] = ["accepted", "declined", "auto_checkout"];

    if (!decision || !validDecisions.includes(decision)) {
      res.status(400).json({ message: "Invalid overtime decision." });
      return;
    }

    const today = getTodayDate();
    const record = await Attendance.findOne({
      employee: req.user?.id,
      date: today,
    });

    if (!record || record.status !== "working") {
      res.status(400).json({ message: "No active check-in session found." });
      return;
    }

    const now = new Date();
    record.overtimeStatus = decision;
    record.overtimeRespondedAt = now;

    // If declined or no response (auto_checkout), check the employee out
    if (decision === "declined" || decision === "auto_checkout") {
      const diffMs = now.getTime() - record.checkInTime.getTime();
      record.checkOutTime = now;
      record.totalMinutes = Math.max(1, Math.round(diffMs / 60000));
      record.status = "checked_out";
    }

    await record.save();

    res.json({
      message:
        decision === "accepted"
          ? "Overtime confirmed. You remain checked in."
          : "Checked out for the day.",
      record,
    });
  } catch (error) {
    console.error("Overtime error:", error);
    res.status(500).json({ message: "Server error handling overtime" });
  }
});

export default router;


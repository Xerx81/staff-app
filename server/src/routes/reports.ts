import { getTodayDate } from "../utils/date";
import { Router, Response } from "express";
import { WorkReport } from "../models/WorkReport";
import { Employee } from "../models/Employee";
import { protect, AuthRequest } from "../middleware/auth";

const router = Router();


// GET /api/reports/today
router.get("/today", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const today = getTodayDate();
    const report = await WorkReport.findOne({
      employee: req.user?.id,
      date: today,
    });
    res.json({ date: today, report });
  } catch (error) {
    console.error("Fetch today's report error:", error);
    res.status(500).json({ message: "Server error fetching report" });
  }
});

// POST /api/reports
router.post("/", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { workCompleted, pendingWork, problemsFaced, additionalRemarks } =
      req.body as {
        workCompleted?: string;
        pendingWork?: string;
        problemsFaced?: string;
        additionalRemarks?: string;
      };

    if (!workCompleted || !workCompleted.trim()) {
      res.status(400).json({ message: "Work completed today is required." });
      return;
    }

    const today = getTodayDate();
    const existing = await WorkReport.findOne({
      employee: req.user?.id,
      date: today,
    });

    if (existing) {
      res.status(400).json({ message: "You have already submitted today's report." });
      return;
    }

    const report = await WorkReport.create({
      employee: req.user?.id,
      employeeId: req.user?.employeeId,
      date: today,
      workCompleted: workCompleted.trim(),
      pendingWork: pendingWork?.trim() || "",
      problemsFaced: problemsFaced?.trim() || "",
      additionalRemarks: additionalRemarks?.trim() || "",
      submittedAt: new Date(),
    });

    // Award +20 XP for submitting the daily report (100 XP per level)
    const employee = await Employee.findById(req.user?.id);
    if (employee) {
      employee.xp += 20;
      employee.level = Math.floor(employee.xp / 100) + 1;
      await employee.save();
    }

    res.status(201).json({
      message: "Daily work report submitted successfully!",
      report,
    });
  } catch (error) {
    console.error("Submit report error:", error);
    res.status(500).json({ message: "Server error submitting report" });
  }
});

export default router;


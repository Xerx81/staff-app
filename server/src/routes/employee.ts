import { Router, Response } from "express";
import { Employee, Theme } from "../models/Employee";
import { Attendance } from "../models/Attendance";
import { WorkReport } from "../models/WorkReport";
import { protect, AuthRequest } from "../middleware/auth";

const router = Router();
const VALID_THEMES: Theme[] = ["forest", "desert", "spring", "space"];

// PATCH /api/employee/theme
router.patch("/theme", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { theme } = req.body as { theme?: Theme };

    if (!theme || !VALID_THEMES.includes(theme)) {
      res.status(400).json({
        message: "Invalid theme. Choose forest, desert, spring, or space.",
      });
      return;
    }

    const employee = await Employee.findById(req.user?.id);
    if (!employee) {
      res.status(404).json({ message: "Employee not found" });
      return;
    }

    employee.theme = theme;
    await employee.save();

    res.json({
      message: "Theme updated successfully",
      theme: employee.theme,
    });
  } catch (error) {
    console.error("Theme update error:", error);
    res.status(500).json({ message: "Server error updating theme" });
  }
});

// GET /api/employee/history?date=YYYY-MM-DD (date is optional)
router.get("/history", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const dateFilter = req.query.date as string | undefined;

    const query: Record<string, unknown> = { employee: req.user?.id };
    if (dateFilter) {
      query.date = dateFilter;
    }

    const [attendanceRecords, reports] = await Promise.all([
      Attendance.find(query).sort({ date: -1 }),
      WorkReport.find(query).sort({ date: -1 }),
    ]);

    res.json({
      attendance: attendanceRecords,
      reports,
    });
  } catch (error) {
    console.error("History fetch error:", error);
    res.status(500).json({ message: "Server error fetching history" });
  }
});

// GET /api/employee/profile
router.get("/profile", protect, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const employee = await Employee.findById(req.user?.id).select("-password");
    if (!employee) {
      res.status(404).json({ message: "Employee not found" });
      return;
    }

    const [attendanceRecords, savedReports] = await Promise.all([
      Attendance.find({ employee: req.user?.id, status: { $ne: "absent" } }),
      WorkReport.countDocuments({ employee: req.user?.id }),
    ]);

    const totalReports = savedReports + employee.oldReports;
    const totalWorkingDays = attendanceRecords.length + employee.oldDays;
    const totalMinutes = attendanceRecords.reduce(
      (sum, rec) => sum + (rec.totalMinutes || 0),
      employee.oldMinutes
    );
    const totalWorkingHours = Number((totalMinutes / 60).toFixed(1));
    const overtimeDays = attendanceRecords.filter(
      (rec) => rec.overtimeStatus === "accepted"
    ).length + employee.oldOvertime;

    // Simple achievements unlocked based on activity
    const achievements: string[] = [];
    if (employee.achievementsEnabled) {
      if (totalWorkingDays >= 1) achievements.push("First Day Checked In");
      if (totalReports >= 1) achievements.push("First Daily Report");
      if (totalWorkingDays >= 5) achievements.push("5-Day Streak");
      if (overtimeDays >= 1) achievements.push("Overtime Warrior");
    }

    res.json({
      employeeId: employee.employeeId,
      name: employee.name,
      role: employee.role,
      theme: employee.theme,
      xp: employee.xp,
      level: employee.level,
      achievementsEnabled: employee.achievementsEnabled,
      achievements,
      stats: {
        totalWorkingDays,
        totalWorkingHours,
        totalReports,
        overtimeDays,
      },
    });
  } catch (error) {
    console.error("Profile fetch error:", error);
    res.status(500).json({ message: "Server error fetching profile" });
  }
});

export default router;

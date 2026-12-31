import { Router, Response } from "express";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { Employee, EmployeeRole } from "../../models/Employee";
import { AuthRequest } from "../../middleware/auth";

const router = Router();

// 2. EMPLOYEE MANAGEMENT — GET /api/admin/employees
router.get("/employees", async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const employees = await Employee.find()
      .select("-password")
      .sort({ createdAt: -1 });
    res.json(employees);
  } catch (error) {
    console.error("List employees error:", error);
    res.status(500).json({ message: "Server error listing employees" });
  }
});

// POST /api/admin/employees — Create account & generate credentials
router.post("/employees", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { employeeId, name, password, role} = req.body as {
      employeeId?: string;
      name?: string;
      password?: string;
      role?: EmployeeRole;
    };

    if (!employeeId || !name) {
      res.status(400).json({ message: "Employee ID and name are required." });
      return;
    }

    if (role && role !== "employee" && req.user?.role !== "super_admin") {
      res.status(403).json({ message: "Only a super admin can create admin accounts." });
      return;
    }

    const exists = await Employee.findOne({ employeeId: employeeId.trim() });
    if (exists) {
      res.status(400).json({ message: "Employee ID already exists." });
      return;
    }

    // Generate a random 8-char password if not provided
    const plainPassword =
      password && password.trim()
        ? password.trim()
        : randomBytes(6).toString("base64url");

    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const employee = await Employee.create({
      employeeId: employeeId.trim(),
      name: name.trim(),
      password: hashedPassword,
      role: role || "employee",
      theme: null, // Forces theme picker on first login
      isActive: true,
    });

    res.status(201).json({
      message: "Employee created successfully",
      credentials: {
        employeeId: employee.employeeId,
        password: plainPassword,
      },
      employee: {
        _id: employee._id,
        employeeId: employee.employeeId,
        name: employee.name,
        role: employee.role,
        isActive: employee.isActive,
      },
    });
  } catch (error) {
    console.error("Create employee error:", error);
    res.status(500).json({ message: "Server error creating employee" });
  }
});

// PATCH /api/admin/employees/:id — Edit details, role, active status, theme permission
router.patch("/employees/:id", async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, role, isActive, achievementsEnabled } = req.body;

    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      res.status(404).json({ message: "Employee not found" });
      return;
    }

    const self = employee.id === req.user?.id;
    const isSuper = req.user?.role === "super_admin";
    const roleChange = role !== undefined && role !== employee.role;
    if ((!isSuper && (roleChange || (!self && employee.role !== "employee"))) || (self && (roleChange || isActive === false))) {
      res.status(403).json({ message: "You are not allowed to make this change." });
      return;
    }

    if (name !== undefined) employee.name = name.trim();
    if (role !== undefined) employee.role = role;
    if (isActive !== undefined) employee.isActive = Boolean(isActive);
    if (achievementsEnabled !== undefined) {
      employee.achievementsEnabled = Boolean(achievementsEnabled);
    }

    await employee.save();

    res.json({
      message: "Employee updated",
      employee: {
        _id: employee._id,
        employeeId: employee.employeeId,
        name: employee.name,
        role: employee.role,
        isActive: employee.isActive,
        achievementsEnabled: employee.achievementsEnabled,
      },
    });
  } catch (error) {
    console.error("Update employee error:", error);
    res.status(500).json({ message: "Server error updating employee" });
  }
});

// POST /api/admin/employees/:id/reset-password
router.post("/employees/:id/reset-password", async (req: AuthRequest, res: Response): Promise<void> => {
  const employee = await Employee.findById(req.params.id);
  if (!employee) {
    res.status(404).json({ message: "Employee not found" });
    return;
  }
  if (employee.id !== req.user?.id && employee.role !== "employee" && req.user?.role !== "super_admin") {
    res.status(403).json({ message: "Only a super admin can reset an admin's password." });
    return;
  }
  const password = randomBytes(6).toString("base64url");
  employee.password = await bcrypt.hash(password, 10);
  await employee.save();
  res.json({ credentials: { employeeId: employee.employeeId, password } });
});

export default router;

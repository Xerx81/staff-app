import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Employee } from "../models/Employee";
import { protect, AuthRequest } from "../middleware/auth";

const router = Router();

// POST /api/auth/login
router.post("/login", async(req: Request, res: Response): Promise<void> => {
    try {
        const { employeeId, password } = req.body;

        if (!employeeId || !password) {
            res.status(400).json({ message: "Employee ID and Password are required"});
            return;
        }

        const employee = await Employee.findOne({ employeeId: employeeId.trim() });
        if (!employee) {
            res.status(401).json({ message: "Invalid Employee ID or Password"});
            return;
        }

        if (!employee.isActive) {
            res.status(403).json({ message: "Account is deactivated. Contact admin."});
            return;
        }

        const isMatch = await bcrypt.compare(password, employee.password);
        if (!isMatch) {
            res.status(401).json({ message: "Invalid Employee ID or Password"});
            return;
        }

        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error("JWT_SECRET is not defined");
        }

        const token = jwt.sign(
            {
                id: employee._id.toString(),
                employeeId: employee.employeeId,
                role: employee.role
            },
            secret,
            { expiresIn: "1d" }
        );

        res.json({
            token,
            employee: {
                id: employee._id,
                employeeId: employee.employeeId,
                name: employee.name,
                role: employee.role,
                theme: employee.theme
            },
        });
    } catch (error) {
        console.error("Login error: ", error);
        res.status(500).json({ message: "Server error during login"});
    }
});

// GET /api/auth/me (returns logged-in employee info)
router.get("/me", protect, async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const employee = await Employee.findById(req.user?.id).select("-password");
        if (!employee) {
            res.status(404).json({message: "Employee not found"});
            return;
        }
        res.json(employee);
    } catch (error) {
        console.error("Fetch user error: ", error);
        res.status(500).json({ message: "Server error"});
    }
});

export default router;

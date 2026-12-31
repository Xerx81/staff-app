import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Employee, EmployeeRole } from "../models/Employee";

export interface AuthPayload {
    id: string;
    employeeId: string;
    role: EmployeeRole;
}

export interface AuthRequest extends Request {
    user?: AuthPayload;
}

export const protect = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({ message: "Not authorized, no token provided" });
        return;
    }

    const token = authHeader.split(" ")[1];

    try {
        const secret = process.env.JWT_SECRET;
        if (!secret) {
            throw new Error("JWT_SECRET is not defined");
        }

        const decoded = jwt.verify(token, secret) as AuthPayload;
        // read role and status from the database so changes apply immediately
        const employee = await Employee.findById(decoded.id);
        if (!employee || !employee.isActive) {
            res.status(401).json({ message: "Account is not active" });
            return;
        }
        req.user = { id: decoded.id, employeeId: employee.employeeId, role: employee.role };
        next();
    } catch {
        res.status(401).json({ message: "Invalid or expired token"});
    }
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user || (req.user.role !== "admin" && req.user.role !== "super_admin")) {
    res.status(403).json({ message: "Access denied. Admin privileges required." });
    return;
  }
  next();
};

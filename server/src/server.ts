import "./config/env";
import express, { Request, Response } from "express";
import cors from "cors";
import { connectDB } from "./config/db";
import { seedAdmin } from "./config/seed";
import authRoutes from "./routes/auth";
import employeeRoutes from "./routes/employee";
import attendanceRoutes from "./routes/attendance";
import reportRoutes from "./routes/reports";
import adminRoutes from "./routes/admin";


const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (req: Request, res: Response) => {
  res.json({ status: "ok", message: "Staff Management API is running!" });
});

app.use("/api/auth", authRoutes);
app.use("/api/employee", employeeRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/admin", adminRoutes);

connectDB().then(async () => {
  await seedAdmin();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
});


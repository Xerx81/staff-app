import { Router } from "express";
import { protect, requireAdmin } from "../../middleware/auth";
import employees from "./employees";
import records from "./records";
import data from "./data";

const router = Router();
router.use(protect, requireAdmin, employees, records, data);

export default router;

import dotenv from "dotenv";

dotenv.config();
process.env.TZ = process.env.TIMEZONE || "Asia/Kolkata";
if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not set");

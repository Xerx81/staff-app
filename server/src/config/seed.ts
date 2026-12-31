import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { Employee } from "../models/Employee";

// Creates the first admin when the database is empty
export const seedAdmin = async () => {
  if (await Employee.exists({})) return;
  const password = process.env.ADMIN_PASSWORD || randomBytes(9).toString("base64url");
  await Employee.create({ employeeId: "ADMIN001", name: "Super Admin", password: await bcrypt.hash(password, 10), role: "super_admin", theme: "space" });
  console.log(`Created ADMIN001 with password: ${password}`);
};

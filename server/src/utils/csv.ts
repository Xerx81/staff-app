const COLUMNS = {
  attendance: ["date", "employeeId", "checkInTime", "checkOutTime", "totalMinutes", "status", "overtimeStatus", "auditTrail"],
  reports: ["date", "employeeId", "workCompleted", "pendingWork", "problemsFaced", "additionalRemarks", "adminFeedback", "submittedAt"],
};

const cell = (value: unknown): string => {
  let text = value instanceof Date ? value.toLocaleString("en-IN") : Array.isArray(value) ? JSON.stringify(value) : String(value ?? "");
  if (/^[=+\-@]/.test(text)) text = "'" + text; // stop spreadsheet formulas
  return `"${text.replace(/"/g, '""')}"`;
};

export const toCsv = (kind: keyof typeof COLUMNS, rows: any[]): string =>
  "\uFEFF" +
  [["name", ...COLUMNS[kind]], ...rows.map((r) => [r.employee?.name, ...COLUMNS[kind].map((c) => r[c])])]
    .map((row) => row.map(cell).join(","))
    .join("\r\n");

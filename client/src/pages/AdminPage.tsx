import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest, downloadCsv } from "../api";
import DataTools from "../components/DataTools";
import type {
  AdminAttendanceItem,
  AdminEmployee,
  AdminReportsResponse,
  AdminStats,
  EmployeeRole,
} from "../types";

type Tab = "stats" | "employees" | "attendance" | "reports" | "data";

function formatTime(iso: string | null) {
  if (!iso) return "--";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>("stats");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Tab 1: Stats
  const [stats, setStats] = useState<AdminStats | null>(null);

  // Tab 2: Employees
  const [employees, setEmployees] = useState<AdminEmployee[]>([]);
  const [newEmpId, setNewEmpId] = useState("");
  const [newEmpName, setNewEmpName] = useState("");
  const [newEmpRole, setNewEmpRole] = useState<EmployeeRole>("employee");
  const [createdCreds, setCreatedCreds] = useState<{
    employeeId: string;
    password: string;
  } | null>(null);

  // Tab 3: Attendance
  const [attDate, setAttDate] = useState(() => new Date().toLocaleDateString("en-CA"));
  const [attList, setAttList] = useState<AdminAttendanceItem[]>([]);

  // Tab 4: Reports
  const [repDate, setRepDate] = useState(() => new Date().toLocaleDateString("en-CA"));
  const [repData, setRepData] = useState<AdminReportsResponse | null>(null);
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});

  const loadStats = async () => {
    const data = await apiRequest<AdminStats>("/admin/stats");
    setStats(data);
  };

  const loadEmployees = async () => {
    const data = await apiRequest<AdminEmployee[]>("/admin/employees");
    setEmployees(data);
  };

  const loadAttendance = async (date: string) => {
    const data = await apiRequest<{ date: string; list: AdminAttendanceItem[] }>(
      `/admin/attendance?date=${date}`
    );
    setAttList(data.list);
  };

  const loadReports = async (date: string) => {
    const data = await apiRequest<AdminReportsResponse>(`/admin/reports?date=${date}`);
    setRepData(data);
  };

  useEffect(() => {
    setError("");
    setMessage("");
    if (tab === "stats") loadStats().catch((e) => setError(e.message));
    if (tab === "employees") loadEmployees().catch((e) => setError(e.message));
    if (tab === "attendance") loadAttendance(attDate).catch((e) => setError(e.message));
    if (tab === "reports") loadReports(repDate).catch((e) => setError(e.message));
  }, [tab, attDate, repDate]);

  // Create Employee
  const handleCreateEmployee = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setCreatedCreds(null);
    try {
      const res = await apiRequest<{
        message: string;
        credentials: { employeeId: string; password: string };
      }>("/admin/employees", {
        method: "POST",
        body: JSON.stringify({
          employeeId: newEmpId,
          name: newEmpName,
          role: newEmpRole,
        }),
      });
      setCreatedCreds(res.credentials);
      setNewEmpId("");
      setNewEmpName("");
      loadEmployees();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create employee");
    }
  };

  // Toggle Employee Active or Theme Permission
  const handleToggleEmployee = async (
    id: string,
    patch: Partial<Pick<AdminEmployee, "isActive">>
  ) => {
    try {
      await apiRequest(`/admin/employees/${id}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      loadEmployees();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleResetPassword = async (emp: AdminEmployee) => {
    if (!window.confirm(`Reset the password for ${emp.name} (${emp.employeeId})? The old one stops working.`)) return;
    setError("");
    setMessage("");
    try {
      const res = await apiRequest<{ credentials: { employeeId: string; password: string } }>(
        `/admin/employees/${emp._id}/reset-password`,
        { method: "POST" }
      );
      setCreatedCreds(res.credentials);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed");
    }
  };

  const handleEditEmployee = async (emp: AdminEmployee) => {
    const newName = window.prompt("Edit employee name:", emp.name);
    if (!newName || !newName.trim()) return;

    const newRole = window.prompt(
      "Edit role (employee, admin, or super_admin):",
      emp.role
    ) as EmployeeRole | null;

    if (!newRole || !["employee", "admin", "super_admin"].includes(newRole)) {
      setError("Invalid role. Use employee, admin, or super_admin.");
      return;
    }

    try {
      await apiRequest(`/admin/employees/${emp._id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: newName.trim(), role: newRole }),
      });
      setMessage("Employee details updated.");
      loadEmployees();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to edit employee");
    }
  };


  // Correct Attendance (Audit Trail)
  const [fix, setFix] = useState({ id: "", checkIn: "", checkOut: "", reason: "" });
  const hhmm = (iso: string | null) => (iso ? new Date(iso).toTimeString().slice(0, 5) : "");

  const handleCorrectAttendance = async (absent: boolean) => {
    setError("");
    setMessage("");
    if (!fix.reason.trim()) return setError("Enter a reason for the change.");
    const iso = (t: string) => (t ? new Date(`${attDate}T${t}:00`).toISOString() : undefined);
    try {
      await apiRequest(`/admin/attendance/${fix.id}`, {
        method: "PATCH",
        body: JSON.stringify(
          absent ? { absent, reason: fix.reason } : { checkInTime: iso(fix.checkIn), checkOutTime: iso(fix.checkOut), reason: fix.reason }
        ),
      });
      setFix({ id: "", checkIn: "", checkOut: "", reason: "" });
      setMessage("Attendance updated and logged.");
      loadAttendance(attDate);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Correction failed");
    }
  };

  // Save Report Feedback
  const handleSaveFeedback = async (reportId: string) => {
    try {
      await apiRequest(`/admin/reports/${reportId}/feedback`, {
        method: "PATCH",
        body: JSON.stringify({ feedback: feedbackDrafts[reportId] || "" }),
      });
      setMessage("Feedback saved.");
      loadReports(repDate);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save feedback");
    }
  };

  // Export CSV with JWT header
  const handleExportCsv = async () => {
    try {
      await downloadCsv(`/admin/export/reports?date=${repDate}`, `reports-${repDate}.csv`);
    } catch {
      setError("Export failed");
    }
  };

  return (
    <div className="page-center">
      <div className="pixel-card pixel-card-wide">
        <h1 className="pixel-title">ADMIN PANEL</h1>

        <div className="tab-bar">
          {(["stats", "employees", "attendance", "reports", "data"] as Tab[]).map((t) => (
            <button
              key={t}
              className={`tab-btn ${tab === t ? "active" : ""}`}
              onClick={() => setTab(t)}
            >
              {t.toUpperCase()}
            </button>
          ))}
        </div>

        {message && (
          <p style={{ color: "var(--accent)", marginBottom: "12px" }}>
            {message}
          </p>
        )}
        {error && <p className="error-text">{error}</p>}

        {tab === "data" && <DataTools />}

        {/* TAB 1: STATS */}
        {tab === "stats" && stats && (
          <div className="stats-grid">
            <div className="stat-box">
              <div style={{ }}>TOTAL STAFF</div>
              <div className="stat-num">{stats.totalEmployees}</div>
            </div>
            <div className="stat-box">
              <div style={{ }}>PRESENT</div>
              <div className="stat-num">{stats.presentCount}</div>
            </div>
            <div className="stat-box">
              <div style={{ }}>ABSENT</div>
              <div className="stat-num">{stats.absentCount}</div>
            </div>
            <div className="stat-box">
              <div style={{ }}>WORKING NOW</div>
              <div className="stat-num">{stats.currentlyWorking}</div>
            </div>
            <div className="stat-box">
              <div style={{ }}>CHECKED OUT</div>
              <div className="stat-num">{stats.checkedOut}</div>
            </div>
            <div className="stat-box">
              <div style={{ }}>OVERTIME</div>
              <div className="stat-num">{stats.overtimeCount}</div>
            </div>
            <div className="stat-box" style={{ gridColumn: "1 / -1" }}>
              <div style={{ }}>PENDING DAILY REPORTS</div>
              <div className="stat-num">{stats.pendingReports}</div>
            </div>
          </div>
        )}

        {/* TAB 2: EMPLOYEES */}
        {tab === "employees" && (
          <>
            <form onSubmit={handleCreateEmployee} className="info-box">
              <p style={{ color: "var(--accent)", marginBottom: "10px" }}>
                CREATE EMPLOYEE
              </p>
              <input
                className="pixel-input"
                placeholder="Employee ID (e.g. EMP001)"
                value={newEmpId}
                onChange={(e) => setNewEmpId(e.target.value)}
                required
              />
              <input
                className="pixel-input"
                placeholder="Full Name"
                value={newEmpName}
                onChange={(e) => setNewEmpName(e.target.value)}
                required
              />
              <select
                className="pixel-input"
                value={newEmpRole}
                onChange={(e) => setNewEmpRole(e.target.value as EmployeeRole)}
              >
                <option value="employee">EMPLOYEE</option>
                <option value="admin">ADMIN</option>
                <option value="super_admin">SUPER ADMIN</option>
              </select>
              <button className="pixel-btn" type="submit">
                CREATE & GENERATE PASSWORD
              </button>
            </form>

            {createdCreds && (
              <div className="info-box" style={{ borderColor: "var(--accent)" }}>
                <p style={{ color: "var(--accent)" }}>NEW PASSWORD (SAVE NOW, SHOWN ONCE):</p>
                <p>ID: {createdCreds.employeeId}</p>
                <p>PASSWORD: {createdCreds.password}</p>
              </div>
            )}

            {employees.map((emp) => (
              <div key={emp._id} className="info-box">
                <p style={{ color: "var(--accent)" }}>
                  {emp.name} ({emp.employeeId}) — {emp.role.toUpperCase()}
                </p>
                <p>
                  STATUS: {emp.isActive ? "ACTIVE" : "INACTIVE"}
                </p>
                <div className="btn-row" style={{ marginTop: "8px" }}>
                  <button
                    className="pixel-btn pixel-btn-sm pixel-btn-secondary"
                    onClick={() =>
                      handleToggleEmployee(emp._id, { isActive: !emp.isActive })
                    }
                  >
                    {emp.isActive ? "DEACTIVATE" : "ACTIVATE"}
                  </button>
                  <button
                    className="pixel-btn pixel-btn-sm"
                    onClick={() => handleResetPassword(emp)}
                  >
                    RESET PASSWORD
                  </button>
                  <button
                    className="pixel-btn pixel-btn-sm"
                    onClick={() => handleEditEmployee(emp)}
                  >
                    EDIT
                  </button>
                </div>
              </div>
            ))}
          </>
        )}

        {/* TAB 3: ATTENDANCE */}
        {tab === "attendance" && (
          <>
            <input
              type="date"
              className="pixel-input"
              value={attDate}
              onChange={(e) => setAttDate(e.target.value)}
            />
            {attList.map((item) => (
              <div key={item.employeeId} className="info-box">
                <p style={{ color: "var(--accent)" }}>
                  {item.name} ({item.employeeId}) —{" "}
                  {item.present ? "PRESENT" : "ABSENT"}
                </p>
                {item.record && (
                  <>
                    <p>
                      IN: {formatTime(item.record.checkInTime)} | OUT:{" "}
                      {formatTime(item.record.checkOutTime)}
                    </p>
                    <p>OVERTIME: {item.record.overtimeStatus.toUpperCase()}</p>
                    <button
                      className="pixel-btn pixel-btn-sm pixel-btn-secondary"
                      onClick={() => setFix({ id: item.record!._id, checkIn: hhmm(item.record!.checkInTime), checkOut: hhmm(item.record!.checkOutTime), reason: "" })}
                    >
                      CORRECT RECORD
                    </button>
                    {fix.id === item.record._id && (
                      <div>
                        <label>Check in <input type="time" className="pixel-input" value={fix.checkIn} onChange={(e) => setFix({ ...fix, checkIn: e.target.value })} /></label>
                        <label>Check out <input type="time" className="pixel-input" value={fix.checkOut} onChange={(e) => setFix({ ...fix, checkOut: e.target.value })} /></label>
                        <input className="pixel-input" placeholder="Reason (required)" value={fix.reason} onChange={(e) => setFix({ ...fix, reason: e.target.value })} />
                        {error && <p role="alert">{error}</p>}
                        <button className="pixel-btn pixel-btn-sm" onClick={() => handleCorrectAttendance(false)}>SAVE TIMES</button>
                        <button className="pixel-btn pixel-btn-sm pixel-btn-secondary" onClick={() => handleCorrectAttendance(true)}>MARK ABSENT</button>
                        <button className="pixel-btn pixel-btn-sm" onClick={() => setFix({ ...fix, id: "" })}>CANCEL</button>
                      </div>
                    )}
                    {item.record.auditTrail && item.record.auditTrail.length > 0 && (
                      <div
                        style={{
                          marginTop: "10px",
                          borderTop: "2px dashed #555",
                          paddingTop: "8px",
                          
                          opacity: 0.85,
                        }}
                      >
                        <p style={{ color: "#ffb703" }}>AUDIT TRAIL:</p>
                        {item.record.auditTrail.map((entry, idx) => (
                          <p key={idx} style={{ marginTop: "4px" }}>
                            • {entry.editedBy} ({formatTime(entry.editedAt)}):{" "}
                            {entry.reason}
                          </p>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </>
        )}

        {/* TAB 4: REPORTS */}
        {tab === "reports" && (
          <>
            <div className="btn-row" style={{ marginBottom: "14px" }}>
              <input
                type="date"
                className="pixel-input"
                style={{ margin: 0 }}
                value={repDate}
                onChange={(e) => setRepDate(e.target.value)}
              />
              <button
                className="pixel-btn pixel-btn-sm"
                onClick={handleExportCsv}
              >
                EXPORT CSV
              </button>
            </div>

            {repData && (
              <>
                <p style={{ marginBottom: "10px", color: "var(--accent)" }}>
                  SUBMITTED REPORTS ({repData.reports.length})
                </p>
                {repData.reports.map((rep) => (
                  <div key={rep._id} className="info-box">
                    <p style={{ color: "var(--accent)" }}>ID: {rep.employeeId}</p>
                    <p>WORK: {rep.workCompleted}</p>
                    {rep.pendingWork && <p>PENDING: {rep.pendingWork}</p>}
                    {rep.problemsFaced && <p>PROBLEMS: {rep.problemsFaced}</p>}
                    <input
                      className="pixel-input"
                      placeholder="Add admin feedback..."
                      value={feedbackDrafts[rep._id] ?? rep.adminFeedback ?? ""}
                      onChange={(e) =>
                        setFeedbackDrafts({
                          ...feedbackDrafts,
                          [rep._id]: e.target.value,
                        })
                      }
                    />
                    <button
                      className="pixel-btn pixel-btn-sm"
                      onClick={() => handleSaveFeedback(rep._id)}
                    >
                      SAVE FEEDBACK
                    </button>
                  </div>
                ))}

                <p style={{ margin: "14px 0 8px", color: "#ffb703" }}>
                  PENDING REPORTS ({repData.pendingEmployees.length})
                </p>
                {repData.pendingEmployees.map((emp) => (
                  <div key={emp._id} className="info-box">
                    {emp.name} ({emp.employeeId})
                  </div>
                ))}
              </>
            )}
          </>
        )}

        <button
          className="pixel-btn pixel-btn-secondary"
          style={{ marginTop: "10px" }}
          onClick={() => navigate("/dashboard")}
        >
          BACK TO DASHBOARD
        </button>
      </div>
    </div>
  );
}


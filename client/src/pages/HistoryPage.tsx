import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api";
import type { AttendanceRecord, HistoryResponse, WorkReport } from "../types";

function formatTime(iso: string | null) {
  if (!iso) return "--";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HistoryPage() {
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState("");
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [reports, setReports] = useState<WorkReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchHistory = async (date?: string) => {
    setLoading(true);
    setError("");
    try {
      const query = date ? `?date=${date}` : "";
      const data = await apiRequest<HistoryResponse>(`/employee/history${query}`);
      setAttendance(data.attendance);
      setReports(data.reports);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load history");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // Collect all unique dates from both attendance and reports, newest first
  const allDates = Array.from(
    new Set([...attendance.map((a) => a.date), ...reports.map((r) => r.date)])
  ).sort((a, b) => (a < b ? 1 : -1));

  return (
    <div className="page-center">
      <div className="pixel-card pixel-card-wide">
        <h1 className="pixel-title">MY HISTORY</h1>

        <div className="btn-row" style={{ marginBottom: "16px", alignItems: "center" }}>
          <input
            type="date"
            className="pixel-input"
            style={{ margin: 0 }}
            value={selectedDate}
            onChange={(e) => {
              setSelectedDate(e.target.value);
              fetchHistory(e.target.value);
            }}
          />
          {selectedDate && (
            <button
              className="pixel-btn pixel-btn-secondary"
              style={{ width: "auto", padding: "12px" }}
              onClick={() => {
                setSelectedDate("");
                fetchHistory();
              }}
            >
              ALL
            </button>
          )}
        </div>

        {error && <p className="error-text">{error}</p>}

        {loading ? (
          <p style={{ textAlign: "center" }}>LOADING...</p>
        ) : allDates.length === 0 ? (
          <p style={{ textAlign: "center", marginBottom: "16px" }}>
            No records found.
          </p>
        ) : (
          allDates.map((date) => {
            const att = attendance.find((a) => a.date === date);
            const rep = reports.find((r) => r.date === date);

            return (
              <div key={date} className="info-box">
                <p style={{ color: "var(--accent)", marginBottom: "6px" }}>
                  DATE: {date}
                </p>

                {att?.status === "absent" ? (
                  <p>ATTENDANCE: Marked absent by admin</p>
                ) : att ? (
                  <>
                    <p>
                      IN: {formatTime(att.checkInTime)} | OUT: {formatTime(att.checkOutTime)}
                    </p>
                    <p>
                      TOTAL: {(att.totalMinutes / 60).toFixed(1)} hrs | OVERTIME:{" "}
                      {att.overtimeStatus.toUpperCase()}
                    </p>
                  </>
                ) : (
                  <p>ATTENDANCE: No check-in record</p>
                )}

                {rep ? (
                  <div style={{ marginTop: "8px", borderTop: "2px dashed #555", paddingTop: "8px" }}>
                    <p>REPORT SUBMITTED: {formatTime(rep.submittedAt)}</p>
                    <p>WORK: {rep.workCompleted}</p>
                    {rep.pendingWork && <p>PENDING: {rep.pendingWork}</p>}
                    {rep.adminFeedback && (
                      <p style={{ color: "#ffb703" }}>ADMIN: {rep.adminFeedback}</p>
                    )}
                  </div>
                ) : (
                  <p style={{ marginTop: "6px", opacity: 0.7 }}>REPORT: Not submitted</p>
                )}
              </div>
            );
          })
        )}

        <button
          className="pixel-btn pixel-btn-secondary"
          onClick={() => navigate("/dashboard")}
        >
          BACK TO DASHBOARD
        </button>
      </div>
    </div>
  );
}


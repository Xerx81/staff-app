import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api";
import type { AttendanceRecord, TodayAttendanceResponse } from "../types";

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(checkInIso: string, checkOutIso: string | null) {
  const start = new Date(checkInIso).getTime();
  const end = checkOutIso ? new Date(checkOutIso).getTime() : Date.now();
  const totalMins = Math.max(0, Math.floor((end - start) / 60000));
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${hrs}h ${mins}m`;
}

export default function AttendancePage() {
  const navigate = useNavigate();
  const [record, setRecord] = useState<AttendanceRecord | null>(null);
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchToday = async () => {
    try {
      const data = await apiRequest<TodayAttendanceResponse>("/attendance/today");
      setRecord(data.record);
      setReportSubmitted(data.reportSubmitted);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load attendance");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchToday();
    window.addEventListener("attendance", fetchToday);
    return () => window.removeEventListener("attendance", fetchToday);
  }, []);

  const handleCheckIn = async () => {
    setError("");
    setMessage("");
    setActionLoading(true);
    try {
      const data = await apiRequest<{ message: string; record: AttendanceRecord }>(
        "/attendance/check-in",
        {
          method: "POST",
        }
      );
      setRecord(data.record);
      setMessage(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check-in failed");
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setError("");
    setMessage("");
    setActionLoading(true);
    try {
      const data = await apiRequest<{ message: string; record: AttendanceRecord }>(
        "/attendance/check-out",
        { method: "POST" }
      );
      setRecord(data.record);
      setMessage(data.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Check-out failed");
    } finally {
      setActionLoading(false);
    }
  };

  const isCheckedIn = record !== null;
  const isWorking = record?.status === "working";

  return (
    <div className="page-center">
      <div className="pixel-card">
        <h1 className="pixel-title">✅ Check In</h1>
        <p style={{ textAlign: "center", marginBottom: "18px" }}>
          Welcome to your daily adventure!
        </p>

        {loading ? (
          <p style={{ textAlign: "center" }}>LOADING...</p>
        ) : (
          <>
            {/* Status & Check-Out Details Box */}
            {record && (
              <div className="info-box">
                <p>
                  STATUS:{" "}
                  <span style={{ color: "var(--accent)" }}>
                    {record.status === "absent" ? "MARKED ABSENT BY ADMIN" : isWorking ? "CURRENTLY WORKING" : "CHECKED OUT"}
                  </span>
                </p>
                <p>CHECK IN: {formatTime(record.checkInTime)}</p>
                {record.checkOutTime && (
                  <p>CHECK OUT: {formatTime(record.checkOutTime)}</p>
                )}
                <p>
                  DURATION: {formatDuration(record.checkInTime, record.checkOutTime)}
                </p>
                <p>DAILY REPORT: {reportSubmitted ? "SUBMITTED" : "NOT SUBMITTED"}</p>
                {record.overtimeStatus !== "none" && (
                  <p>OVERTIME: {record.overtimeStatus.toUpperCase()}</p>
                )}
              </div>
            )}

            {!isCheckedIn && (
              <div className="checkin-grid">
                <div className="parchment">
                  <h3>🕘 Check-in details</h3>
                  <p>📅 Date: {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                  <p>⏰ Time: {formatTime(new Date().toISOString())}</p>
                  <p>📍 Status: Not checked in</p>
                </div>
              </div>
            )}

            {message && (
              <p style={{ color: "var(--accent)", marginBottom: "14px" }}>
                {message}
              </p>
            )}
            {error && <p className="error-text">{error}</p>}

            {/* Two Main Attendance Actions */}
            <div className="menu-stack">
              <button
                className="pixel-btn"
                disabled={isCheckedIn || actionLoading}
                onClick={handleCheckIn}
              >
                CHECK IN
              </button>

              <button
                className="pixel-btn"
                disabled={!isWorking || actionLoading}
                onClick={handleCheckOut}
              >
                CHECK OUT
              </button>

              <button
                className="pixel-btn pixel-btn-secondary"
                onClick={() => navigate("/dashboard")}
              >
                BACK TO DASHBOARD
              </button>
            </div>
          </>
        )}
      </div>

    </div>
  );
}

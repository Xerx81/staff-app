import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api";
import type { WorkReport } from "../types";

export default function ReportPage() {
  const navigate = useNavigate();
  const [todayReport, setTodayReport] = useState<WorkReport | null>(null);
  const [workCompleted, setWorkCompleted] = useState("");
  const [pendingWork, setPendingWork] = useState("");
  const [problemsFaced, setProblemsFaced] = useState("");
  const [additionalRemarks, setAdditionalRemarks] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<{ date: string; report: WorkReport | null }>("/reports/today")
      .then((data) => setTodayReport(data.report))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const data = await apiRequest<{ message: string; report: WorkReport }>(
        "/reports",
        {
          method: "POST",
          body: JSON.stringify({
            workCompleted,
            pendingWork,
            problemsFaced,
            additionalRemarks,
          }),
        }
      );
      setTodayReport(data.report);
      setMessage(`${data.message} (+20 XP)`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-center">
      <div className="pixel-card pixel-card-wide">
        <h1 className="pixel-title">DAILY WORK REPORT</h1>

        {loading ? (
          <p style={{ textAlign: "center" }}>LOADING...</p>
        ) : todayReport ? (
          <div>
            <p style={{ color: "var(--accent)", marginBottom: "14px" }}>
              {message || "TODAY'S REPORT ALREADY SUBMITTED"}
            </p>
            <div className="info-box">
              <p>DATE: {todayReport.date}</p>
              <p>COMPLETED: {todayReport.workCompleted}</p>
              <p>PENDING: {todayReport.pendingWork || "None"}</p>
              <p>PROBLEMS: {todayReport.problemsFaced || "None"}</p>
              <p>REMARKS: {todayReport.additionalRemarks || "None"}</p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <label style={{ }}>1. WORK COMPLETED TODAY *</label>
            <textarea
              className="pixel-textarea"
              value={workCompleted}
              onChange={(e) => setWorkCompleted(e.target.value)}
              required
            />

            <label style={{ }}>2. PENDING WORK</label>
            <textarea
              className="pixel-textarea"
              value={pendingWork}
              onChange={(e) => setPendingWork(e.target.value)}
            />

            <label style={{ }}>3. PROBLEMS / DIFFICULTIES FACED</label>
            <textarea
              className="pixel-textarea"
              value={problemsFaced}
              onChange={(e) => setProblemsFaced(e.target.value)}
            />

            <label style={{ }}>4. ADDITIONAL REMARKS</label>
            <textarea
              className="pixel-textarea"
              value={additionalRemarks}
              onChange={(e) => setAdditionalRemarks(e.target.value)}
            />

            {error && <p className="error-text">{error}</p>}

            <button className="pixel-btn" type="submit" disabled={submitting}>
              {submitting ? "SUBMITTING..." : "SUBMIT REPORT"}
            </button>
          </form>
        )}

        <div style={{ marginTop: "14px" }}>
          <button
            className="pixel-btn pixel-btn-secondary"
            onClick={() => navigate("/dashboard")}
          >
            BACK TO DASHBOARD
          </button>
        </div>
      </div>
    </div>
  );
}


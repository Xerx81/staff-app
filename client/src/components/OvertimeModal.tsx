import { useEffect, useState } from "react";
import { apiRequest } from "../api";
import type { AttendanceRecord, OvertimeStatus } from "../types";

interface Props {
  isOpen: boolean;
  onResolved: (record: AttendanceRecord, message: string) => void;
}

export default function OvertimeModal({ isOpen, onResolved }: Props) {
  const [secondsLeft, setSecondsLeft] = useState(10);
  const [submitting, setSubmitting] = useState(false);

  const sendDecision = async (decision: OvertimeStatus) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const data = await apiRequest<{ message: string; record: AttendanceRecord }>(
        "/attendance/overtime",
        {
          method: "POST",
          body: JSON.stringify({ decision }),
        }
      );
      onResolved(data.record, data.message);
    } catch (err) {
      console.error("Overtime submission error:", err);
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setSecondsLeft(10);
      return;
    }

    if (secondsLeft <= 0) {
      sendDecision("auto_checkout");
      return;
    }

    const timer = setTimeout(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [isOpen, secondsLeft]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="pixel-card">
        <h2 className="pixel-title">6:00 PM ALERT</h2>
        <p style={{ textAlign: "center", lineHeight: 1.8 }}>
          It's 6:00 PM! Would you like to continue working overtime?
        </p>

        <div className="countdown-badge">{secondsLeft}s</div>

        <p style={{ textAlign: "center", marginBottom: "18px", opacity: 0.8 }}>
          Auto check-out if no response.
        </p>

        <div className="btn-row">
          <button
            className="pixel-btn"
            disabled={submitting}
            onClick={() => sendDecision("accepted")}
          >
            YES
          </button>
          <button
            className="pixel-btn pixel-btn-secondary"
            disabled={submitting}
            onClick={() => sendDecision("declined")}
          >
            NO
          </button>
        </div>
      </div>
    </div>
  );
}


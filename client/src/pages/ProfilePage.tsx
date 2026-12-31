import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api";
import type { ProfileResponse } from "../types";

export default function ProfilePage() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<ProfileResponse>("/employee/profile")
      .then((data) => setProfile(data))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load profile"))
      .finally(() => setLoading(false));
  }, []);

  const xpIntoLevel = profile ? profile.xp % 100 : 0;

  return (
    <div className="page-center">
      <div className="pixel-card pixel-card-wide">
        <h1 className="pixel-title">MY PROFILE</h1>

        {loading ? (
          <p style={{ textAlign: "center" }}>LOADING...</p>
        ) : error ? (
          <p className="error-text">{error}</p>
        ) : profile ? (
          <>
            <div className="info-box">
              <p>NAME: {profile.name}</p>
              <p>EMPLOYEE ID: {profile.employeeId}</p>
              <p>ROLE: {profile.role.toUpperCase()}</p>
              <p>THEME: {(profile.theme || "none").toUpperCase()}</p>
            </div>

            <div className="info-box">
              <p style={{ color: "var(--accent)" }}>
                LEVEL {profile.level} — {profile.xp} XP
              </p>
              <div className="xp-bar-track">
                <div className="xp-bar-fill" style={{ width: `${xpIntoLevel}%` }} />
              </div>
              <p>WORKING DAYS: {profile.stats.totalWorkingDays}</p>
              <p>TOTAL HOURS: {profile.stats.totalWorkingHours} hrs</p>
              <p>REPORTS SUBMITTED: {profile.stats.totalReports}</p>
              <p>OVERTIME DAYS: {profile.stats.overtimeDays}</p>
            </div>

            {profile.achievementsEnabled && (
              <div className="info-box">
                <p style={{ color: "var(--accent)" }}>ACHIEVEMENTS</p>
                {profile.achievements.length === 0 ? (
                  <p style={{ marginTop: "6px", opacity: 0.7 }}>
                    Check in or submit a report to unlock badges!
                  </p>
                ) : (
                  <div className="badge-list">
                    {profile.achievements.map((badge) => (
                      <span key={badge} className="pixel-badge">
                        {badge}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        ) : null}

        <button className="pixel-btn" onClick={() => navigate("/select-theme")}>CHANGE THEME</button>
      </div>
    </div>
  );
}


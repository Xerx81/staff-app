import { useNavigate } from "react-router-dom";
import type { EmployeeUser } from "../types";

interface Props {
  user: EmployeeUser;
  onLogout: () => void;
}

export default function DashboardPage({ user, onLogout }: Props) {
  const navigate = useNavigate();

  return (
    <div className="page-center">
      <div className="pixel-card">
        <h1 className="pixel-title">MAIN DASHBOARD</h1>
        <p style={{ textAlign: "center", marginBottom: "20px" }}>
          Welcome, {user.name} ({user.employeeId})
        </p>

        <div className="menu-stack">
          <button className="pixel-btn" onClick={() => navigate("/attendance")}>
            ATTENDANCE
          </button>
          <button className="pixel-btn" onClick={() => navigate("/report")}>
            SUBMIT REPORT
          </button>
          <button className="pixel-btn" onClick={() => navigate("/history")}>
            HISTORY
          </button>
          <button className="pixel-btn" onClick={() => navigate("/profile")}>
            MY PROFILE
          </button>
          {(user.role === "admin" || user.role === "super_admin") && (
            <button className="pixel-btn" onClick={() => navigate("/admin")}>
              ADMIN PANEL
            </button>
          )}
          <button className="pixel-btn pixel-btn-secondary" onClick={onLogout}>
            LOGOUT
          </button>
        </div>
      </div>
    </div>
  );
}


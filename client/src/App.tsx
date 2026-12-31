import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { apiRequest } from "./api";
import type { EmployeeUser, Theme, TodayAttendanceResponse } from "./types";
import LoginPage from "./pages/LoginPage";
import ThemePickerPage from "./pages/ThemePickerPage";
import DashboardPage from "./pages/DashboardPage";
import AttendancePage from "./pages/AttendancePage";
import ReportPage from "./pages/ReportPage";
import HistoryPage from "./pages/HistoryPage";
import ProfilePage from "./pages/ProfilePage";
import AdminPage from "./pages/AdminPage";
import GameShell from "./components/GameShell";
import OvertimeModal from "./components/OvertimeModal";

export default function App() {
  const [user, setUser] = useState<EmployeeUser | null>(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });
  const [showOvertimeModal, setShowOvertimeModal] = useState(false);

  useEffect(() => {
    if (user?.theme) {
      document.documentElement.setAttribute("data-theme", user.theme);
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
  }, [user]);

  // Global 6:00 PM overtime check across all pages
  useEffect(() => {
    if (!user) return;

    const checkSixPmOvertime = async () => {
      if (new Date().getHours() < 18 || showOvertimeModal) return;
      try {
        const data = await apiRequest<TodayAttendanceResponse>("/attendance/today");
        if (
          data.record &&
          data.record.status === "working" &&
          data.record.overtimeStatus === "none"
        ) {
          setShowOvertimeModal(true);
        }
      } catch {
        // Ignore silent background polling errors
      }
    };

    checkSixPmOvertime();
    const interval = setInterval(checkSixPmOvertime, 30000);
    return () => clearInterval(interval);
  }, [user, showOvertimeModal]);

  const handleLoginSuccess = (token: string, employee: EmployeeUser) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(employee));
    setUser(employee);
  };

  const handleThemeSaved = (theme: Theme) => {
    if (!user) return;
    const updated = { ...user, theme };
    localStorage.setItem("user", JSON.stringify(updated));
    setUser(updated);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setShowOvertimeModal(false);
    setUser(null);
  };

  return (
    <BrowserRouter>
      <GameShell user={user} onLogout={handleLogout} onSync={(u) => {
        localStorage.setItem("user", JSON.stringify(u));
        setUser(u);
      }}>
      <Routes>
        <Route
          path="/login"
          element={
            !user ? (
              <LoginPage onLoginSuccess={handleLoginSuccess} />
            ) : user.theme === null ? (
              <Navigate to="/select-theme" replace />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />

        <Route
          path="/select-theme"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : (
              <ThemePickerPage onThemeSaved={handleThemeSaved} />
            )
          }
        />

        <Route
          path="/dashboard"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : user.theme === null ? (
              <Navigate to="/select-theme" replace />
            ) : (
              <DashboardPage user={user} onLogout={handleLogout} />
            )
          }
        />

        <Route
          path="/attendance"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : user.theme === null ? (
              <Navigate to="/select-theme" replace />
            ) : (
              <AttendancePage />
            )
          }
        />

        <Route
          path="/report"
          element={!user ? <Navigate to="/login" replace /> : <ReportPage />}
        />
        <Route
          path="/history"
          element={!user ? <Navigate to="/login" replace /> : <HistoryPage />}
        />
        <Route
          path="/profile"
          element={!user ? <Navigate to="/login" replace /> : <ProfilePage />}
        />

        <Route
          path="/admin"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : user.role === "admin" || user.role === "super_admin" ? (
              <AdminPage />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      </GameShell>

      <OvertimeModal
        isOpen={showOvertimeModal}
        onResolved={(_updatedRecord, msg) => {
          setShowOvertimeModal(false);
          window.dispatchEvent(new Event("attendance"));
          alert(msg);
        }}
      />
    </BrowserRouter>
  );
}


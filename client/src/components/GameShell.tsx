import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { apiRequest } from "../api";
import type { EmployeeUser, ProfileResponse, Theme } from "../types";

interface Props {
  user: EmployeeUser | null;
  onSync: (u: EmployeeUser) => void;
  onLogout: () => void;
  children: ReactNode;
}

const HERO = ["..hhhh..", ".hhhhhh.", ".hsssssh", ".sesses.", "..ssss..", ".rrrrrr.", "rrbbbbr.", "..b..b.."];
const COLORS: Record<string, string> = { h: "#4a2c20", s: "#f2c29a", e: "#1a1020", r: "#c8362f", b: "#38446e" };

export default function GameShell({ user, onSync, onLogout, children }: Props) {
  const { pathname } = useLocation();
  const [profile, setProfile] = useState<ProfileResponse | null>(null);

  // Refresh XP and admin-controlled settings on every page change
  useEffect(() => {
    if (!user) return;
    apiRequest<ProfileResponse>("/employee/profile")
      .then((p) => {
        setProfile(p);
        const next = { ...user, name: p.name, role: p.role, theme: p.theme };
        if (JSON.stringify(next) !== JSON.stringify(user)) onSync(next);
      })
      .catch(() => {});
  }, [pathname, user?.id]);

  if (!user?.theme) return <>{children}</>;

  const changeTheme = async (theme: Theme) => {
    try {
      await apiRequest("/employee/theme", { method: "PATCH", body: JSON.stringify({ theme }) });
      onSync({ ...user, theme });
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not change theme");
    }
  };

  const links = [["/dashboard", "🏠 Home"], ["/attendance", "✅ Check In"], ["/report", "📄 My Report"], ["/history", "📊 History"], ["/profile", "🏆 Profile"]];
  if (user.role !== "employee") links.push(["/admin", "👑 Admin"]);

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">IOTCOM.IO</div>
        <div className="pixel-card">
          <svg className="hero" viewBox="0 0 8 8" aria-hidden="true">
            {HERO.flatMap((row, y) => [...row].map((c, x) => COLORS[c] && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={COLORS[c]} />))}
          </svg>
          <h3>{user.name}</h3>
          {profile && (
            <>
              <p>Lv. {profile.level}, {profile.xp % 100} / 100 XP</p>
              <div className="xp-bar-track"><div className="xp-bar-fill" style={{ width: `${profile.xp % 100}%` }} /></div>
            </>
          )}
        </div>
        <nav className="pixel-card">
          {links.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
          <button onClick={onLogout}>🚪 Log out</button>
        </nav>
        <select aria-label="Theme" value={user.theme} onChange={(e) => changeTheme(e.target.value as Theme)}>
          {["forest", "desert", "spring", "space"].map((t) => (
            <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)} theme</option>
          ))}
        </select>
      </aside>
      <main className="main">
        <div className="banner">Daily Quest Tracker</div>
        {children}
      </main>
    </div>
  );
}

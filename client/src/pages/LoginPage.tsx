import { useState, type FormEvent } from "react";
import { apiRequest } from "../api";
import type { EmployeeUser } from "../types";

interface Props {
  onLoginSuccess: (token: string, employee: EmployeeUser) => void;
}

export default function LoginPage({ onLoginSuccess }: Props) {
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await apiRequest<{ token: string; employee: EmployeeUser }>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ employeeId, password }),
        }
      );
      onLoginSuccess(data.token, data.employee);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-center">
      <div className="pixel-card">
        <h1 className="pixel-title">STAFF QUEST LOGIN</h1>
        <form onSubmit={handleSubmit}>
          <label style={{ }}>EMPLOYEE ID</label>
          <input
            className="pixel-input"
            type="text"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            placeholder="e.g. ADMIN001"
            required
          />

          <label style={{ }}>PASSWORD</label>
          <input
            className="pixel-input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="********"
            required
          />

          {error && <p className="error-text">{error}</p>}

          <button className="pixel-btn" type="submit" disabled={loading}>
            {loading ? "LOADING..." : "START GAME"}
          </button>
        </form>
      </div>
    </div>
  );
}


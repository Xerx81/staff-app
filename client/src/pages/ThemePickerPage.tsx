import { useEffect, useRef, useState } from "react";
import { apiRequest } from "../api";
import type { Theme } from "../types";
import { useNavigate } from "react-router-dom";

interface Props {
  onThemeSaved: (theme: Theme) => void;
}

const THEMES: { id: Theme; label: string }[] = [
  { id: "forest", label: "FOREST" },
  { id: "desert", label: "DESERT" },
  { id: "spring", label: "SPRING" },
  { id: "space", label: "SPACE" },
];

export default function ThemePickerPage({ onThemeSaved }: Props) {
  const [selected, setSelected] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme) || "forest");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const before = useRef(document.documentElement.dataset.theme);
  const saved = useRef(false);
  useEffect(() => () => {
    if (!saved.current && before.current) document.documentElement.dataset.theme = before.current;
  }, []);
  const navigate = useNavigate();


  const handleSelect = (theme: Theme) => {
    setSelected(theme);
    // Live preview the theme immediately
    document.documentElement.setAttribute("data-theme", theme);
  };

  const handleConfirm = async () => {
    setError("");
    setSaving(true);
    try {
      await apiRequest("/employee/theme", {
        method: "PATCH",
        body: JSON.stringify({ theme: selected }),
      });
      saved.current = true;
      onThemeSaved(selected);
      navigate("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save theme");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-center">
      <div className="pixel-card">
        <h1 className="pixel-title">CHOOSE YOUR WORLD</h1>
        <p style={{ textAlign: "center", marginBottom: "18px" }}>
          First login setup. Pick your game theme:
        </p>

        <div className="theme-grid">
          {THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`theme-option ${selected === t.id ? "selected" : ""}`}
              onClick={() => handleSelect(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {error && <p className="error-text">{error}</p>}

        <button className="pixel-btn" onClick={handleConfirm} disabled={saving}>
          {saving ? "SAVING..." : "CONFIRM THEME"}
        </button>
      </div>
    </div>
  );
}


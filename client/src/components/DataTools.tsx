import { useState } from "react";
import { apiRequest, downloadCsv } from "../api";

export default function DataTools() {
  const [through, setThrough] = useState("");
  const [done, setDone] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const isSuper = JSON.parse(localStorage.getItem("user") || "{}").role === "super_admin";

  const save = async (kind: string) => {
    try {
      await downloadCsv(`/admin/export/${kind}?through=${through}`, `${kind}-through-${through}.csv`);
      setDone((d) => [...d, kind]);
    } catch {
      setNote("Export failed. Try again.");
    }
  };

  const clear = async () => {
    if (!window.confirm(`Permanently delete all attendance and reports up to ${through}? Check both CSV files opened correctly first.`)) return;
    try {
      const res = await apiRequest<{ message: string }>(`/admin/data?through=${through}`, { method: "DELETE" });
      setNote(res.message);
      setDone([]);
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Could not clear data");
    }
  };

  const ready = through && done.includes("attendance") && done.includes("reports");

  return (
    <div className="info-box">
      <p>Export records up to and including this date, then clear them to free storage.</p>
      <input type="date" className="pixel-input" aria-label="Up to date" value={through}
        onChange={(e) => { setThrough(e.target.value); setDone([]); setNote(""); }} />
      <button className="pixel-btn" disabled={!through} onClick={() => save("attendance")}>Download attendance CSV</button>
      <button className="pixel-btn" disabled={!through} onClick={() => save("reports")}>Download reports CSV</button>
      {isSuper && <button className="pixel-btn pixel-btn-secondary" disabled={!ready} onClick={clear}>Clear exported data</button>}
      {note && <p>{note}</p>}
    </div>
  );
}

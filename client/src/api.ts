const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export async function downloadCsv(path: string, name: string) {
    const res = await fetch(`${API_BASE}${path}`, { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } });
    if (!res.ok) throw new Error("Export failed");
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
}

export async function apiRequest<T>(
    endpoint: string,
    options: RequestInit = {}
): Promise<T> {
    const token = localStorage.getItem("token");

    const headers: Record<string, string> = {
        "Content-Type": "application/json",
        ...(options.headers as Record<string, string>),
    };

    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers,
    });

    if (res.status === 401 && token && endpoint !== "/auth/login") {
        localStorage.clear();
        window.location.href = "/login";
    }
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.message || "Something went wrong");
    }

    return data as T;
}

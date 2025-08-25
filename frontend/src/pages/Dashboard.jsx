import React, { useEffect, useState } from "react";
const API_URL = import.meta.env.VITE_API_URL;

export default function Dashboard() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/auth/me`, {
          credentials: "include",
        });
        const data = await res.json();
        setUser(data?.user || null);
      } catch {
        setUser(null);
      }
    })();
  }, []);

  const logout = async () => {
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      window.location.href = "/login";
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="sticky top-0 bg-white/80 backdrop-blur border-b">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <h1 className="text-xl font-semibold">
            Primier Enterprises — Dashboard
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-neutral-600">
              {user ? user.username : "Loading..."}
            </span>
            <button
              onClick={logout}
              className="rounded-xl px-3 py-2 text-sm font-medium bg-neutral-900 text-white hover:bg-neutral-800"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl bg-white p-6 shadow-sm border">
            <h2 className="font-semibold mb-2">Welcome</h2>
            <p className="text-sm text-neutral-600">
              Auth works! Replace these cards with real widgets.
            </p>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm border">
            <h2 className="font-semibold mb-2">Quick Links</h2>
            <ul className="text-sm text-orange-700 list-disc pl-5">
              <li>Incoming Repairs</li>
              <li>Calibration Jobs</li>
              <li>Employee Tasks</li>
            </ul>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm border">
            <h2 className="font-semibold mb-2">System Status</h2>
            <p className="text-sm text-neutral-600">
              All services operational.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}

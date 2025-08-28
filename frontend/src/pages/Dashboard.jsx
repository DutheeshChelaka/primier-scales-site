// Dashboard.jsx
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  FilePlus2,
  ThumbsUp,
  Clock,
  BatteryCharging,
  CheckCircle2,
  LogOut,
  ChevronRight,
} from "lucide-react";
import logo from "../assets/logo2.png";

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

  // keyboard: 1..6 open tiles
  useEffect(() => {
    const handler = (e) => {
      const n = Number(e.key);
      if (n >= 1 && n <= 6) {
        const link = document.querySelector(`[data-tile="${n}"]`);
        if (link) link.click();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const logout = async () => {
    try {
      await fetch(`${API_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } finally {
      // can also navigate with react-router, but hard redirect is fine for logout
      window.location.href = "/login";
    }
  };

  return (
    <div className="min-h-screen relative overflow-hidden bg-neutral-50">
      {/* Ambient background */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-32 -left-20 h-80 w-80 rounded-full bg-orange-400/15 blur-3xl" />
        <div className="absolute -bottom-32 -right-20 h-80 w-80 rounded-full bg-amber-500/15 blur-3xl" />
      </div>

      {/* Brand bar with high-contrast logo chip */}
      <header className="sticky top-0 z-20 w-full bg-gradient-to-r from-orange-500 via-orange-500 to-amber-500 shadow-sm">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/95 px-3 py-2 shadow-sm ring-1 ring-white/60">
              <img
                src={logo}
                alt="Primier Enterprises"
                className="h-8 w-auto select-none"
                draggable={false}
              />
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-3">
            <span className="rounded-full bg-white/20 px-3 py-1 text-sm text-white">
              {user ? user.username : "Loading..."}
            </span>
            <button
              onClick={logout}
              className="inline-flex items-center gap-2 rounded-xl bg-white/95 px-3 py-2 text-sm font-medium text-neutral-900 shadow hover:bg-white"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Sub-header */}
      <div className="bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight">
            Dashboard
          </h1>
          <span className="text-xs sm:text-sm text-neutral-500">
            {new Date().toLocaleString()}
          </span>
        </div>
        <div className="h-px w-full bg-neutral-200/60" />
      </div>

      {/* Content */}
      <main className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 py-8">
        <p className="mb-6 text-sm text-neutral-600 text-center">
          Choose an action to manage customers and repairs. Tip: press{" "}
          <kbd className="px-1.5 py-0.5 rounded border bg-white text-neutral-700">
            1–6
          </kbd>{" "}
          to open tiles fast.
        </p>

        {/* Bigger, centered 2×3 grid */}
        <section className="grid gap-8 sm:gap-10 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto justify-items-center mt-6">
          <DashTile
            idx={1}
            href="/customers/find"
            icon={<Search className="h-8 w-8" />}
            label="Find Customer"
            subtitle="Search by name or number"
          />
          <DashTile
            idx={2}
            href="/repairs/new"
            icon={<FilePlus2 className="h-8 w-8" />}
            label="Insert Details"
            subtitle="Create a new repair"
          />
          <DashTile
            idx={3}
            href="/repairs/finished"
            icon={<ThumbsUp className="h-8 w-8" />}
            label="Finished Repairs"
            subtitle="Ready for delivery"
          />
          <DashTile
            idx={4}
            href="/repairs/pending"
            icon={<Clock className="h-8 w-8" />}
            label="Pending Repairs"
            subtitle="Still in progress"
          />
          <DashTile
            idx={5}
            href="/battery"
            icon={<BatteryCharging className="h-8 w-8" />}
            label="Battery"
            subtitle="Battery jobs & stock"
          />
          <DashTile
            idx={6}
            href="/repairs/delivered"
            icon={<CheckCircle2 className="h-8 w-8" />}
            label="Delivered Repairs"
            subtitle="Completed and handed over"
          />
        </section>

        <footer className="mt-12 text-center text-xs text-neutral-500">
          © {new Date().getFullYear()} Primier Enterprises
        </footer>
      </main>
    </div>
  );
}

/* ----------------- Tile ----------------- */
function DashTile({ idx, href, icon, label, subtitle, count }) {
  return (
    <Link
      data-tile={idx}
      to={href}
      className={[
        "group relative block overflow-hidden rounded-3xl",
        "bg-white ring-1 ring-neutral-200/80 shadow-md p-8",
        "transition-all duration-200",
        "hover:-translate-y-1 hover:shadow-xl hover:ring-orange-200",
        "focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/25",
        "w-80 min-h-[230px]", // bigger width + height
      ].join(" ")}
    >
      {/* pleasant gradient background */}
      <div className="absolute inset-0 rounded-inherit bg-[radial-gradient(140%_160%_at_0%_0%,#fff,rgba(255,237,213,0.7)_40%,rgba(254,215,170,0.55)_80%)]" />
      {/* soft inner border */}
      <div className="pointer-events-none absolute inset-2 rounded-[26px] border border-white/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]" />

      <div className="relative z-10 flex flex-col h-full items-center justify-center gap-4 text-center">
        {/* icon chip */}
        <div className="rounded-2xl border border-orange-200/60 bg-gradient-to-br from-orange-50 to-amber-50 p-4">
          <div className="text-orange-600">{icon}</div>
        </div>

        <h3 className="text-[17px] sm:text-lg font-semibold text-neutral-900">
          {label}
        </h3>

        {subtitle ? (
          <p className="text-sm text-neutral-500 leading-snug">{subtitle}</p>
        ) : null}

        {/* optional count */}
        {typeof count === "number" ? (
          <span className="absolute right-4 top-4 rounded-full bg-orange-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow">
            {count}
          </span>
        ) : null}
      </div>

      {/* light key number */}
      <span className="absolute left-3 top-3 rounded-md border border-neutral-200/70 bg-white/80 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-500">
        {idx}
      </span>

      {/* arrow */}
      <ChevronRight className="absolute right-4 bottom-4 h-5 w-5 text-neutral-300 transition-transform group-hover:translate-x-0.5 group-hover:text-orange-500" />
    </Link>
  );
}

// Dashboard.jsx — vibrant orange theme with colorful cards, stronger shadows & lighter background
import React, { useEffect, useMemo, useState } from "react";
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
  Keyboard,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import logo from "../assets/logo2.png";

const API_URL = import.meta.env.VITE_API_URL;
const MotionLink = motion(Link);

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/auth/me`, { credentials: "include" });
        const data = await res.json();
        setUser(data?.user || null);
      } catch {
        setUser(null);
      }
    })();
  }, []);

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
      await fetch(`${API_URL}/api/auth/logout`, { method: "POST", credentials: "include" });
    } finally {
      window.location.href = "/login";
    }
  };

  const tiles = useMemo(
    () => [
      {
        idx: 1,
        href: "/customers/find",
        icon: <Search className="h-14 w-14" />, // bigger icon
        label: "Find Customer",
        subtitle: "Search by name or number",
        gradient: "from-orange-100 via-rose-50 to-fuchsia-100",
      },
      {
        idx: 2,
        href: "/repairs/new",
        icon: <FilePlus2 className="h-14 w-14" />,
        label: "Insert Details",
        subtitle: "Create a new repair",
        gradient: "from-amber-100 via-orange-50 to-yellow-100",
      },
      {
        idx: 3,
        href: "/repairs/finished",
        icon: <ThumbsUp className="h-14 w-14" />,
        label: "Finished Repairs",
        subtitle: "Ready for delivery",
        gradient: "from-sky-100 via-cyan-50 to-teal-100",
      },
      {
        idx: 4,
        href: "/repairs/pending",
        icon: <Clock className="h-14 w-14" />,
        label: "Pending Repairs",
        subtitle: "Still in progress",
        gradient: "from-pink-100 via-rose-50 to-orange-100",
      },
      {
        idx: 5,
        href: "/battery",
        icon: <BatteryCharging className="h-14 w-14" />,
        label: "Battery",
        subtitle: "Battery jobs & stock",
        gradient: "from-lime-100 via-emerald-50 to-green-100",
      },
      {
        idx: 6,
        href: "/repairs/delivered",
        icon: <CheckCircle2 className="h-14 w-14" />,
        label: "Delivered Repairs",
        subtitle: "Completed and handed over",
        gradient: "from-violet-100 via-fuchsia-50 to-rose-100",
      },
    ],
    []
  );

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-b from-white via-white to-white">
      <Background prefersReduced={prefersReduced} />

      {/* Brand bar (original design) */}
      <header className="sticky top-0 z-20 w-full bg-gradient-to-r from-orange-500 via-orange-500 to-amber-500 shadow-sm">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-white/95 px-3 py-2 shadow-sm ring-1 ring-white/60">
              <img src={logo} alt="Primier Enterprises" className="h-8 w-auto select-none" draggable={false} />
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
              <LogOut className="h-4 w-4" /> Logout
            </button>
          </div>
        </div>
      </header>

      {/* Dashboard header (original design) */}
      <div className="bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60">
        <div className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight">Dashboard</h1>
          <span className="text-xs sm:text-sm text-neutral-500">{new Date().toLocaleString()}</span>
        </div>
        <div className="h-px w-full bg-neutral-200/60" />
      </div>

      {/* Content */}
      <main className="mx-auto max-w-7xl px-5 sm:px-6 lg:px-8 py-8">
        <TipRow />

        <section className="grid gap-10 sm:gap-12 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto justify-items-center mt-6">
          {tiles.map((t, i) => (
            <Tile key={t.idx} {...t} delay={i * 0.05} />
          ))}
        </section>

        <footer className="mt-12 text-center text-xs text-neutral-600">© {new Date().getFullYear()} Primier Enterprises</footer>
      </main>
    </div>
  );
}

function TipRow() {
  return (
    <motion.p
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mb-6 text-sm text-neutral-700 text-center font-medium"
    >
      Choose an action to manage customers and repairs. Tip: press
      <span className="inline-flex items-center gap-1 mx-1 rounded-md border bg-white px-1.5 py-0.5 text-orange-700 shadow-sm">
        <Keyboard className="h-3.5 w-3.5" /> 1–6
      </span>
      to open tiles fast.
    </motion.p>
  );
}

function Tile({ idx, href, icon, label, subtitle, gradient, delay = 0 }) {
  return (
    <MotionLink
      data-tile={idx}
      to={href}
      className={`group relative block overflow-hidden rounded-3xl w-80 min-h-[250px] border-2 border-orange-200 shadow-2xl hover:shadow-[0_12px_30px_rgba(0,0,0,0.2)] p-8 bg-gradient-to-br ${gradient}`}
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.45, delay }}
      whileHover={{ y: -10, scale: 1.06 }}
      whileTap={{ scale: 0.98 }}
    >
      <div className="pointer-events-none absolute inset-0 rounded-[inherit] bg-[radial-gradient(90%_80%_at_0%_0%,rgba(255,255,255,0.9),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-2 rounded-[26px] border-2 border-white/95 shadow-[inset_0_2px_6px_rgba(255,255,255,0.9)]" />

      <div className="relative z-10 flex flex-col h-full items-center justify-center gap-4 text-center">
        <motion.div
          className="rounded-2xl border border-orange-200 bg-white backdrop-blur p-6 shadow-xl shadow-orange-400/20"
          style={{ animation: "floaty 5s ease-in-out infinite" }}
        >
          <div className="text-orange-600 drop-shadow-md">{icon}</div>
        </motion.div>

        <h3 className="text-lg font-semibold text-neutral-900 drop-shadow">{label}</h3>
        {subtitle ? <p className="text-sm text-neutral-700 leading-snug max-w-[16rem]">{subtitle}</p> : null}

        <span className="absolute left-3 top-3 rounded-md border border-orange-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-orange-600 shadow-sm">
          {idx}
        </span>
        <ChevronRight className="absolute right-4 bottom-4 h-6 w-6 text-orange-400 transition-transform group-hover:translate-x-0.5 group-hover:text-orange-600" />
      </div>
    </MotionLink>
  );
}

function Background({ prefersReduced }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <div className="absolute inset-0 bg-gradient-to-b from-white via-white to-white" />
      <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-orange-200/30 blur-3xl" />
      <div className="absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-red-200/30 blur-3xl" />
      <motion.div
        className="absolute inset-x-0 top-20 h-32 opacity-40 bg-[linear-gradient(90deg,rgba(255,255,255,0)_0%,rgba(255,255,255,0.9)_50%,rgba(255,255,255,0)_100%)]"
        animate={prefersReduced ? {} : { backgroundPositionX: ["0%", "200%"], opacity: [0.25, 0.5, 0.25] }}
        transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
        style={{ backgroundSize: "200% 100%" }}
      />
    </div>
  );
}

// src/pages/repairs/DeliveredRepairs.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Search, FileDown, X } from "lucide-react";
import logo2 from "../../assets/logo2.png";

const API_URL = import.meta.env.VITE_API_URL;

// Delivered style only (green)
const DELIVERED_UI = {
  label: "Delivered",
  dot: "bg-green-500",
  pill: "text-green-700 bg-green-50 ring-green-200",
};

export default function DeliveredRepairs() {
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [timeRange, setTimeRange] = useState("week"); // week | month | all
  const [state, setState] = useState({ loading: true, error: "", items: [] });
  const debounceRef = useRef();

  // ---- Search handlers ----
  function onInput(e) {
    const val = e.target.value;
    setInput(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setQ(val.trim()), 300);
  }
  function searchNow() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setQ(input.trim());
  }
  function clearQuery() {
    setInput("");
    setQ("");
  }

  // Normalize query (trim, strip #)
  const normalizedQ = useMemo(() => {
    let s = (q || "").trim();
    if (s.startsWith("#")) s = s.slice(1);
    return s;
  }, [q]);

  // always query server for status=delivered (+ optional q)
  const serverQs = useMemo(() => {
    const p = new URLSearchParams();
    p.set("status", "delivered");
    if (normalizedQ) p.set("q", normalizedQ);
    return p.toString();
  }, [normalizedQ]);

  useEffect(() => {
    const ctl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: "" }));
    fetch(`${API_URL}/api/repairs?${serverQs}`, {
      credentials: "include",
      signal: ctl.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load");
        const data = await res.json();
        setState({ loading: false, error: "", items: data.items || [] });
      })
      .catch((e) => {
        if (e.name === "AbortError") return;
        setState({ loading: false, error: e.message || "Error", items: [] });
      });
    return () => ctl.abort();
  }, [serverQs]);

  // client-side time + fallback query filter
  const filtered = useMemo(() => {
    const items = state.items || [];
    const now = new Date();
    let from = null;
    if (timeRange === "week") {
      from = new Date(now);
      from.setDate(now.getDate() - 7);
    } else if (timeRange === "month") {
      from = new Date(now);
      from.setMonth(now.getMonth() - 1);
    }

    const q = normalizedQ.toLowerCase();
    const qDigits = q.replace(/\D/g, "");

    return items.filter((it) => {
      // time filter
      if (from) {
        const d = new Date(it.created_at || it.updated_at || now);
        if (isNaN(d.getTime()) || d < from) return false;
      }
      if (!q) return true;

      // search fields
      const id = (it.id ?? "").toString().toLowerCase().replace(/[-\s]/g, "");
      const name = (it.customer_name ?? "").toLowerCase();
      const phoneDigits = (it.phone ?? "").toString().replace(/\D/g, "");
      const scale = (it.scale_details ?? "").toLowerCase();

      return (
        id.includes(q.replace(/[\s#]/g, "")) ||
        name.includes(q) ||
        (qDigits && phoneDigits.includes(qDigits)) ||
        scale.includes(q)
      );
    });
  }, [state.items, timeRange, normalizedQ]);

  return (
    <div className="min-h-screen bg-neutral-50">
      <HeaderBar />

      <div className="px-4 sm:px-6 py-6 max-w-6xl mx-auto">
        {/* Title centered */}
        <h1 className="text-center text-xl sm:text-2xl font-semibold text-neutral-900">
          Delivered Repairs
        </h1>

        {/* Toolbar: search left, controls right */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          {/* Search (left) */}
          <div className="sm:col-span-7">
            <div className="relative w-full">
              <input
                value={input}
                onChange={onInput}
                onKeyDown={(e) => e.key === "Enter" && searchNow()}
                placeholder="JobID / Phone / Customer"
                className="h-12 w-full rounded-full border border-neutral-300 bg-white pl-5 pr-24 text-[15px] outline-none focus:ring-4 focus:ring-orange-500/20"
              />
              {input && (
                <button
                  onClick={clearQuery}
                  className="absolute right-11 top-1.5 h-9 w-9 rounded-full grid place-items-center text-neutral-500 hover:text-neutral-700"
                  aria-label="Clear search"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
              <button
                onClick={searchNow}
                className="absolute right-1 top-1.5 h-9 w-9 rounded-full grid place-items-center bg-orange-500 hover:bg-orange-600 transition text-white"
                aria-label="Search"
              >
                {state.loading ? (
                  <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    ></circle>
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                    ></path>
                  </svg>
                ) : (
                  <Search className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Right controls */}
          <div className="sm:col-span-5">
            <div className="flex sm:justify-end gap-3">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="h-12 w-44 rounded-lg border border-neutral-300 bg-white px-3 text-[15px] outline-none focus:ring-4 focus:ring-orange-500/20"
              >
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="all">All Time</option>
              </select>

              <button
                onClick={() => exportCSV(filtered)}
                className="inline-flex items-center gap-2 rounded-lg bg-orange-500 text-white h-12 px-4 font-medium hover:bg-orange-600 transition shadow-sm"
              >
                <FileDown className="h-5 w-5" />
                Report
              </button>
            </div>
          </div>
        </div>

        {/* Table header */}
        <div className="mt-8 grid grid-cols-12 text-neutral-800 font-semibold px-2 sm:px-4">
          <div className="col-span-3 sm:col-span-2">Job ID</div>
          <div className="col-span-9 sm:col-span-3">Customer</div>
          <div className="hidden sm:block sm:col-span-3">Phone</div>
          <div className="hidden sm:block sm:col-span-2">Scale Model</div>
          <div className="col-span-3 sm:col-span-2">Status</div>
        </div>

        {/* Rows */}
        <div className="mt-3 space-y-3">
          {state.loading &&
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 rounded-2xl bg-neutral-100 animate-pulse" />
            ))}

          {!state.loading && state.error && (
            <div className="text-red-600 text-center mt-10">{state.error}</div>
          )}

          {!state.loading && !state.error && filtered.length === 0 && (
            <div className="text-neutral-500 text-center mt-12">
              No matching repairs.
            </div>
          )}

          {!state.loading &&
            !state.error &&
            filtered.map((r) => (
              <Link
                to={`/repairs/${r.id}`}
                key={r.id}
                className="block rounded-2xl border border-neutral-200 bg-white px-3 sm:px-5 py-4 shadow-sm transition hover:shadow-md hover:-translate-y-0.5"
              >
                <div className="grid grid-cols-12 items-center gap-y-2 sm:gap-4">
                  <div className="col-span-3 sm:col-span-2 font-medium text-neutral-900">
                    {formatJobId(r.id)}
                  </div>
                  <div className="col-span-9 sm:col-span-3 text-neutral-900">
                    <span className="truncate block">{r.customer_name}</span>
                  </div>
                  <div className="hidden sm:block sm:col-span-3 text-neutral-700">
                    {r.phone}
                  </div>
                  <div className="hidden sm:block sm:col-span-2 text-neutral-700 truncate">
                    {r.scale_details}
                  </div>
                  <div className="col-span-3 sm:col-span-2">
                    <StatusPill />
                  </div>
                </div>
              </Link>
            ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- Components ---------- */
function HeaderBar() {
  const navigate = useNavigate();
  return (
    <div className="sticky top-0 z-50 bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-sm">
      <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-white font-medium hover:opacity-90"
        >
          <ArrowLeft className="h-5 w-5" />
          Back
        </button>
        <img
          src={logo2}
          alt="Primier Enterprises"
          className="h-10 bg-white rounded px-2 py-1 shadow-sm"
        />
        <div className="w-12" />
      </div>
    </div>
  );
}

function StatusPill() {
  const s = DELIVERED_UI;
  return (
    <span
      className={[
        "inline-flex items-center gap-2 rounded-full px-3 py-1.5",
        "ring-1 text-[13px] font-medium",
        s.pill,
      ].join(" ")}
    >
      <span className={`h-3 w-3 rounded-full ${s.dot}`} />
      {s.label}
    </span>
  );
}

/* ---------- Helpers ---------- */
function formatJobId(id) {
  if (!id) return "";
  const s = String(id);
  if (s.length <= 12) return `#${s}`;
  return `#${s.slice(0, 8)}…${s.slice(-4)}`;
}

function exportCSV(items) {
  const headers = ["Job ID", "Customer", "Phone", "Scale Model", "Status", "Created At"];
  const rows = items.map((r) => [
    r.id,
    safe(r.customer_name),
    safe(r.phone),
    safe(r.scale_details),
    "Delivered",
    r.created_at ? new Date(r.created_at).toISOString() : "",
  ]);
  const csv = [headers, ...rows]
    .map((row) =>
      row
        .map((cell) => {
          const v = String(cell ?? "");
          return /[\",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
        })
        .join(",")
    )
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `delivered_repairs_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function safe(v) {
  return v == null ? "" : v;
}

// frontend/src/pages/repairs/JobDetails.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft,
  Phone,
  User,
  Scale,
  FileText,
  Image as ImageIcon,
  Pencil,
  Trash2,
  AlertTriangle,
  CalendarDays,
  Home,
  BatteryCharging,
} from "lucide-react";
import { motion } from "framer-motion";
import logo2 from "../../assets/logo2.png";

const API_URL = String(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

/* ---------- Status tokens ---------- */
const STATUS_UI = {
  finished:  { label: "Finished",  dot: "bg-rose-700",    pill: "text-rose-900 bg-rose-50 ring-rose-200" },
  delivered: { label: "Delivered", dot: "bg-emerald-700", pill: "text-emerald-900 bg-emerald-50 ring-emerald-200" },
  pending:   { label: "Pending",   dot: "bg-amber-700",   pill: "text-amber-900 bg-amber-50 ring-amber-200" },
};

/* ---------- helpers ---------- */
function toAbsoluteUrl(p) {
  if (!p) return null;
  let s = String(p).trim().replace(/\\/g, "/");
  if (/^https?:\/\//i.test(s)) return s;
  const i = s.toLowerCase().indexOf("/uploads/");
  if (i >= 0) s = s.slice(i);
  if (!s.startsWith("/")) s = `/${s}`;
  if (!s.startsWith("/uploads/")) s = `/uploads${s}`;
  return `${API_URL}${s}`;
}
function formatJobId(id) {
  if (!id) return "";
  const s = String(id);
  if (s.length <= 12) return `#${s}`;
  return `#${s.slice(0, 8)}…${s.slice(-4)}`;
}
function formatLKR(n) {
  if (n == null) return "—";
  try {
    return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", maximumFractionDigits: 0 }).format(n);
  } catch {
    return `LKR ${Number(n).toLocaleString()}`;
  }
}
function formatDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { month: "numeric", day: "numeric", year: "numeric" });
}

/* ========================================================= */
function BlueCard({ children, delay = 0, className = "" }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 8, scale: 0.995 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.35, delay }}
      className={[
        "relative rounded-2xl p-0.5",
        "bg-gradient-to-br from-sky-300 via-cyan-50 to-teal-50",
        "shadow-[0_14px_28px_rgba(0,0,0,0.10)] border border-black/10",
        className,
      ].join(" ")}
    >
      <div className="rounded-[1rem] bg-white/85 backdrop-blur p-4 ring-1 ring-black/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
        {children}
      </div>
    </motion.section>
  );
}
function SectionTitle({ icon, title }) {
  return (
    <div className="flex items-center gap-2 font-semibold text-neutral-900">
      <span className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-white ring-1 ring-black/10 shadow-sm">
        {icon}
      </span>
      <span>{title}</span>
    </div>
  );
}
function StatusPill({ meta }) {
  return (
    <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium ring-1 ${meta.pill}`}>
      <motion.span
        className={`h-2.5 w-2.5 rounded-full ${meta.dot}`}
        animate={{ scale: [1, 1.25, 1], opacity: [1, 0.65, 1] }}
        transition={{ duration: 1.6, repeat: Infinity }}
      />
      {meta.label}
    </div>
  );
}

/* =========================================================
   Page
   ========================================================= */
export default function JobDetails() {
  const { jobId } = useParams();
  const navigate = useNavigate();

  const [state, setState] = useState({ loading: true, error: "", item: null });
  const [idx, setIdx] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ctl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: "" }));
    fetch(`${API_URL}/api/repairs/${jobId}`, { credentials: "include", signal: ctl.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error("Failed to load job");
        const data = await r.json();
        setState({ loading: false, error: "", item: data?.item || data });
      })
      .catch((e) => {
        if (e.name !== "AbortError") setState({ loading: false, error: e.message || "Error", item: null });
      });
    return () => ctl.abort();
  }, [jobId]);

  const s = state.item || {};
  const priceNumber = s.price_lkr ?? s.price ?? null;
  const displayDate = s.delivered_at || s.finished_at || s.updated_at || s.created_at;

  const photos = useMemo(() => {
    if (Array.isArray(s.photos_abs) && s.photos_abs.length) return s.photos_abs;
    if (Array.isArray(s.photos) && s.photos.length) {
      const fromObjects = s.photos.map((p) => p?.abs_url || p?.url).filter(Boolean);
      if (fromObjects.length) return fromObjects.map(toAbsoluteUrl);
    }
    const fallback =
      s.images ||
      s.image_urls ||
      (s.photo1 || s.photo2 || s.photo3 || s.photo4 ? [s.photo1, s.photo2, s.photo3, s.photo4] : []);
    const list = Array.isArray(fallback) ? fallback : [fallback];
    return list.filter(Boolean).map(toAbsoluteUrl);
  }, [s]);

  const statusMeta =
    STATUS_UI[s.status?.toLowerCase?.()] ||
    { label: s.status || "Unknown", dot: "bg-neutral-500", pill: "text-neutral-900 bg-neutral-50 ring-neutral-200" };

  async function onDelete() {
    if (!s.id) return;
    if (!window.confirm("Delete this job permanently?")) return;
    try {
      setBusy(true);
      const resp = await fetch(`${API_URL}/api/repairs/${s.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!resp.ok) throw new Error("Delete failed");
      navigate(-1);
    } catch (err) {
      alert(err.message || "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  if (state.loading) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <Header />
        <div className="max-w-6xl mx-auto px-4 py-8 grid md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-64 bg-white/80 rounded-2xl shadow animate-pulse" />
          ))}
        </div>
      </div>
    );
  }
  if (state.error) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <Header />
        <div className="max-w-4xl mx-auto px-4 py-10 text-center text-red-600">{state.error}</div>
      </div>
    );
  }
  if (!state.item) return null;

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Header */}
      <Header />

      {/* Top bar */}
      <div className="max-w-6xl mx-auto px-4 pt-3 pb-1 flex items-center justify-between">
        <div className="text-lg font-semibold text-neutral-900">Job {formatJobId(s.id)}</div>
        <div className="flex items-center gap-2">
          <Link
            to={`/repairs/${s.id}/edit`}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-neutral-800 bg-white ring-1 ring-black/10 shadow hover:bg-orange-50 hover:ring-orange-200"
          >
            <Pencil className="h-4 w-4 text-orange-600" />
            EDIT
          </Link>
          <button
            onClick={onDelete}
            disabled={busy}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white shadow ${
              busy ? "bg-neutral-300 cursor-wait" : "bg-rose-600 hover:bg-rose-700"
            }`}
          >
            <Trash2 className="h-4 w-4" />
            DELETE
          </button>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 pb-8">
        {/* === ROW 1 === */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch" style={{ minHeight: 500 }}>
          {/* Left column */}
          <div className="md:col-span-6 grid grid-rows-2 gap-5 h-full">
            <BlueCard className="h-full" delay={0}>
              <SectionTitle icon={<User className="h-5 w-5 text-orange-600" />} title="Customer" />
              <div className="mt-3">
                <div className="font-medium text-neutral-900">{s.customer_name || "-"}</div>
                <div className="mt-1 flex items-center gap-2 text-neutral-700">
                  <Phone className="h-4 w-4" />
                  <span className="tracking-wide">{s.phone || "-"}</span>
                </div>
                <a
                  href={s.phone ? `tel:${s.phone}` : undefined}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-medium text-white shadow ${
                    s.phone ? "bg-emerald-600 hover:bg-emerald-700" : "bg-neutral-400 cursor-not-allowed"
                  }`}
                >
                  <Phone className="h-5 w-5" />
                  Call
                </a>
              </div>
            </BlueCard>

            <BlueCard className="h-full" delay={0.05}>
              <SectionTitle icon={<Scale className="h-5 w-5 text-sky-600" />} title="Scale Details" />
              <div className="mt-3 text-neutral-800 leading-relaxed">{s.scale_details || "-"}</div>
            </BlueCard>
          </div>

          {/* Right column: PHOTO */}
          <div className="md:col-span-6 bg-gradient-to-b from-orange-500 to-orange-600 rounded-2xl p-3 shadow-xl">
            <div className="bg-white/95 rounded-xl py-3 px-3 grid place-items-center shadow-inner">
              {photos.length ? (
                <img
                  src={toAbsoluteUrl(photos[Math.min(idx, photos.length - 1)])}
                  alt="Job photo"
                  className="h-72 object-contain rounded-lg"
                />
              ) : (
                <div className="h-72 grid place-items-center text-neutral-400">
                  <div className="flex flex-col items-center gap-2">
                    <ImageIcon className="h-10 w-10" />
                    <span>No photo</span>
                  </div>
                </div>
              )}
            </div>
            <div className="text-center text-xs text-white mt-2">
              {photos.length ? `${Math.min(idx + 1, photos.length)} of ${photos.length}` : "—"}
            </div>
            <div className="mt-2 flex items-center justify-center gap-3">
              {photos.slice(0, 6).map((p, i) => (
                <button
                  key={i}
                  onClick={() => setIdx(i)}
                  className={`h-12 w-12 rounded-md overflow-hidden border border-black/20 bg-white shadow ${
                    i === idx ? "ring-2 ring-black/40" : "hover:scale-105 transition"
                  }`}
                  title={`Photo ${i + 1}`}
                >
                  <img src={toAbsoluteUrl(p)} alt={`thumb-${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
            <div className="mt-3 h-2 w-full bg-black/20 rounded-full">
              <div
                className="h-2 bg-black/70 rounded-full transition-all"
                style={{ width: photos.length ? `${((idx + 1) / photos.length) * 100}%` : "0%" }}
              />
            </div>
          </div>
        </div>

        {/* === ROW 2 === */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Job Summary */}
          <BlueCard className="md:col-span-7" delay={0.1}>
            <SectionTitle icon={<FileText className="h-5 w-5 text-sky-600" />} title="Job Summary" />
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="col-span-2 text-neutral-800 whitespace-pre-wrap leading-relaxed">
                {s.summary || s.complaint || "—"}
              </div>
              <div className="col-span-2 sm:col-span-1">
                <div className="text-[13px] text-neutral-600">Price</div>
                <div className="mt-1 inline-flex rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200 shadow">
                  {formatLKR(priceNumber)}
                </div>
              </div>
            </div>
          </BlueCard>

          {/* Status + Date */}
          <BlueCard className="md:col-span-5" delay={0.15}>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <SectionTitle title="Status" icon={<CalendarDays className="h-5 w-5 text-rose-600" />} />
                <div className="mt-3">
                  <StatusPill meta={statusMeta} />
                </div>
              </div>
              <div>
                <SectionTitle title="Date" icon={<CalendarDays className="h-5 w-5 text-neutral-600" />} />
                <div className="mt-3 text-neutral-900 font-medium">{formatDate(displayDate)}</div>
              </div>
            </div>
          </BlueCard>
        </div>

        {/* 🔋 Battery Details */}
        {s.service === "battery" && (
          <div className="mt-6">
            <div className="rounded-2xl border-2 border-sky-400 bg-sky-50 shadow-[0_10px_22px_rgba(14,165,233,0.15)]">
              <div className="px-4 py-2 rounded-t-2xl bg-sky-100 text-sky-900 font-semibold flex items-center gap-2">
                <BatteryCharging className="h-5 w-5" />
                Battery
              </div>
              <div className="px-4 py-3 grid sm:grid-cols-3 gap-4">
                <div>
                  <div className="text-[13px] text-neutral-600">Type</div>
                  <div className="mt-1 font-medium">{s.battery_type || "—"}</div>
                </div>
                <div>
                  <div className="text-[13px] text-neutral-600">Other</div>
                  <div className="mt-1 font-medium">{s.battery_other || "—"}</div>
                </div>
                <div>
                  <div className="text-[13px] text-neutral-600">Warranty Expiry</div>
                  <div className="mt-1 font-medium">
                    {s.warranty_expiry ? new Date(s.warranty_expiry).toLocaleDateString() : "—"}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Complaint */}
        <div className="mt-6">
          <div className="rounded-2xl border-2 border-orange-400 bg-orange-50 shadow-[0_10px_22px_rgba(255,115,0,0.15)]">
            <div className="px-4 py-2 rounded-t-2xl bg-orange-100 text-orange-900 font-semibold flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Complaint
            </div>
            <div className="px-4 py-3 text-neutral-800">{s.complaint || "—"}</div>
          </div>
        </div>
      </main>
    </div>
  );
}

/* ---------- Header ---------- */
function Header() {
  const navigate = useNavigate();
  return (
    <div className="sticky top-0 z-50 bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow">
      <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-2 font-medium hover:opacity-90"
            aria-label="Home"
            title="Home"
          >
            <Home className="h-5 w-5" />
          </button>
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 font-medium hover:opacity-90">
            <ArrowLeft className="h-5 w-5" />
            Back
          </button>
        </div>
        <img src={logo2} alt="Primier Enterprises" className="h-10 bg-white rounded px-2 py-1 shadow" />
        <div className="w-12" />
      </div>
    </div>
  );
}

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
} from "lucide-react";
import logo2 from "../../assets/logo2.png";

const API_URL = String(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

const STATUS_UI = {
  finished: { label: "Finished", dot: "bg-red-700", pill: "text-red-700 bg-red-50 ring-red-200" },
  delivered: { label: "Delivered", dot: "bg-green-700", pill: "text-green-700 bg-green-50 ring-green-200" },
  pending: { label: "Pending", dot: "bg-yellow-700", pill: "text-yellow-800 bg-yellow-50 ring-yellow-200" },
};

// fallback normalizer (only used if API didn’t provide absolute URLs)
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

/* ---------------- Cards & small atoms ---------------- */
function FancyCard({ children, className = "" }) {
  return (
    <section
      className={[
        "relative rounded-2xl bg-white/90 backdrop-blur shadow-[0_10px_25px_rgba(0,0,0,0.08)]",
        "ring-1 ring-neutral-200 overflow-hidden",
        className,
      ].join(" ")}
    >
      {/* subtle gradient edge */}
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-black/0 [mask-image:radial-gradient(120%_100%_at_50%_0%,black,transparent)] bg-gradient-to-b from-white/20 to-white/0" />
      <div className="relative p-4">{children}</div>
    </section>
  );
}
function SectionTitle({ icon, title }) {
  return (
    <div className="flex items-center gap-2 text-neutral-900 font-semibold">
      {icon}
      <span>{title}</span>
    </div>
  );
}

/* ---------------- Page ---------------- */
export default function JobDetails() {
  const { jobId } = useParams();
  const navigate = useNavigate();

  const [state, setState] = useState({ loading: true, error: "", item: null });
  const [idx, setIdx] = useState(0);
  const [busy, setBusy] = useState(false);

  // fetch job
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

  // photos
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
    { label: s.status || "Unknown", dot: "bg-neutral-400", pill: "text-neutral-700 bg-neutral-50 ring-neutral-200" };

  async function onDelete() {
    if (!s.id) return;
    const ok = window.confirm("Delete this job permanently?");
    if (!ok) return;
    try {
      setBusy(true);
      const resp = await fetch(`${API_URL}/api/repairs/${s.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        throw new Error(data?.error || "Delete failed");
      }
      navigate(-1);
    } catch (err) {
      alert(err.message || "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  /* ------------ Render states ------------ */
  if (state.loading) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <Header />
        <div className="max-w-6xl mx-auto px-4 py-8 grid md:grid-cols-2 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-64 bg-white rounded-2xl shadow animate-pulse" />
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
      {/* Header (unchanged: back + centered logo) */}
      <Header />

      {/* Top bar under header: Job ID + actions */}
      <div className="max-w-6xl mx-auto px-4 pt-3 pb-1 flex items-center justify-between">
        <div className="text-lg font-semibold text-neutral-900">Job {formatJobId(s.id)}</div>
        <div className="flex items-center gap-2">
          <Link
            to={`/repairs/${s.id}/edit`}
            className="inline-flex items-center gap-2 font-semibold rounded-md px-4 py-2 bg-red-500 hover:bg-red-600 text-white shadow"
          >
            <Pencil className="h-4 w-4" />
            EDIT
          </Link>
          <button
            onClick={onDelete}
            disabled={busy}
            className={`inline-flex items-center gap-2 font-semibold rounded-md px-4 py-2 ${
              busy ? "bg-neutral-300 cursor-wait" : "bg-neutral-800 hover:bg-neutral-900"
            } text-white shadow`}
          >
            <Trash2 className="h-4 w-4" />
            DELETE
          </button>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 pb-8">
        {/* === ROW 1 === */}
        <div
          className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch"
          // lock the row height so left column matches photo panel
          style={{ minHeight: 480 }}
        >
          {/* Left column: Customer + Scale (stacked) */}
          <div className="md:col-span-6 flex flex-col gap-5">
            <FancyCard className="flex-1">
              <SectionTitle icon={<User className="h-5 w-5" />} title="Customer" />
              <div className="mt-3">
                <div className="font-medium text-neutral-900">{s.customer_name || "-"}</div>
                <div className="mt-1 flex items-center gap-2 text-neutral-700">
                  <Phone className="h-4 w-4" />
                  <span>{s.phone || "-"}</span>
                </div>
                <a
                  href={s.phone ? `tel:${s.phone}` : undefined}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl py-2.5 font-medium text-white transition shadow
                    ${s.phone ? "bg-green-500 hover:bg-green-600" : "bg-neutral-300 cursor-not-allowed"}`}
                >
                  <Phone className="h-5 w-5" />
                  Call
                </a>
              </div>
            </FancyCard>

            <FancyCard className="flex-1">
              <SectionTitle icon={<Scale className="h-5 w-5" />} title="Scale Details" />
              <div className="mt-3 text-neutral-800 leading-relaxed">{s.scale_details || "-"}</div>
            </FancyCard>
          </div>

          {/* Right column: Photo panel */}
          <div className="md:col-span-6 bg-gradient-to-b from-orange-500 to-orange-600 rounded-2xl p-3 shadow-[0_18px_28px_rgba(255,115,0,0.25)]">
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

            {/* counter */}
            <div className="text-center text-[12px] text-white mt-2">
              {photos.length ? `${Math.min(idx + 1, photos.length)} of ${photos.length}` : "—"}
            </div>

            {/* thumbnails */}
            <div className="mt-2 flex items-center justify-center gap-3">
              {photos.slice(0, 6).map((p, i) => (
                <button
                  key={i}
                  onClick={() => setIdx(i)}
                  className={`h-12 w-12 rounded-md overflow-hidden border border-black/10 bg-white shadow-sm ${
                    i === idx ? "ring-2 ring-black/40" : "hover:scale-[1.03] transition"
                  }`}
                  title={`Photo ${i + 1}`}
                >
                  <img src={toAbsoluteUrl(p)} alt={`thumb-${i + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>

            {/* progress */}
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
          {/* Job Summary (left) */}
          <FancyCard className="md:col-span-7">
            <SectionTitle icon={<FileText className="h-5 w-5" />} title="Job Summary" />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="col-span-2 text-neutral-700 whitespace-pre-wrap leading-relaxed">
                {s.summary || s.complaint || "—"}
              </div>
              <div className="col-span-2 sm:col-span-1 mt-1">
                <div className="text-[13px] text-neutral-500">Price</div>
                <div className="mt-1 inline-flex items-center rounded-lg bg-green-50 text-green-700 px-3 py-1.5 ring-1 ring-green-200 font-semibold shadow-sm">
                  {formatLKR(priceNumber)}
                </div>
              </div>
            </div>
          </FancyCard>

          {/* Status + Date (right) */}
          <FancyCard className="md:col-span-5">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <SectionTitle title="Status" />
                <span
                  className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 ring-1 text-[13px] font-medium ${statusMeta.pill}`}
                >
                  <span className={`h-3 w-3 rounded-full ${statusMeta.dot}`} />
                  {statusMeta.label}
                </span>
              </div>
              <div>
                <SectionTitle title="Date" />
                <div className="mt-3 text-neutral-900 font-medium">{formatDate(displayDate)}</div>
              </div>
            </div>
          </FancyCard>
        </div>

        {/* Complaint full-width */}
        <div className="mt-6">
          <div className="rounded-2xl border-2 border-orange-400 bg-orange-50 shadow-[0_8px_18px_rgba(255,115,0,0.15)]">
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

/* ---------------- Header (kept like previous) ---------------- */
function Header() {
  const navigate = useNavigate();
  return (
    <div className="sticky top-0 z-50 bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-sm">
      <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 font-medium hover:opacity-90">
          <ArrowLeft className="h-5 w-5" />
          Back
        </button>
        <img src={logo2} alt="Primier Enterprises" className="h-10 bg-white rounded px-2 py-1 shadow-sm" />
        <div className="w-12" />
      </div>
    </div>
  );
}

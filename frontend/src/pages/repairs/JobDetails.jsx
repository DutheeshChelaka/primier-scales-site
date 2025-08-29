import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Phone, User, Scale, FileText, Image as ImageIcon } from "lucide-react";
import logo2 from "../../assets/logo2.png";

const API_URL = String(import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

const STATUS_UI = {
  finished: { label: "Finished", dot: "bg-red-500", pill: "text-red-700 bg-red-50 ring-red-200" },
  delivered: { label: "Delivered", dot: "bg-green-500", pill: "text-green-700 bg-green-50 ring-green-200" },
  pending: { label: "Pending", dot: "bg-yellow-400", pill: "text-yellow-800 bg-yellow-50 ring-yellow-200" },
};

// fallback normalizer (used only if API didn't return absolute URLs)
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

export default function JobDetails() {
  const { jobId } = useParams();
  const navigate = useNavigate();

  const [state, setState] = useState({ loading: true, error: "", item: null });
  const [idx, setIdx] = useState(0);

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

  // prefer server-provided absolute URLs; fallback to any photo fields
  const photos = useMemo(() => {
    if (Array.isArray(s.photos_abs) && s.photos_abs.length) return s.photos_abs;

    // your list API now returns photos as [{id, url, bytes, abs_url}]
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

  if (state.loading) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <Header />
        <div className="max-w-6xl mx-auto px-4 py-10">
          <div className="h-8 w-40 bg-neutral-200 rounded animate-pulse mb-6" />
          <div className="grid md:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-64 bg-white rounded-2xl shadow-sm animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <Header />
        <div className="max-w-4xl mx-auto px-4 py-10 text-center">
          <p className="text-red-600 font-medium">{state.error}</p>
          <button onClick={() => navigate(-1)} className="mt-4 text-orange-600 underline">
            Go back
          </button>
        </div>
      </div>
    );
  }

  if (!state.item) return null;

  return (
    <div className="min-h-screen bg-neutral-50">
      <Header />

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h1 className="text-2xl font-bold text-neutral-900">Job {formatJobId(s.id)}</h1>
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 ring-1 text-[13px] font-medium ${statusMeta.pill}`}>
            <span className={`h-3 w-3 rounded-full ${statusMeta.dot}`} />
            {statusMeta.label}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Customer */}
          <section className="bg-white rounded-2xl shadow-sm p-4">
            <h2 className="font-semibold flex items-center gap-2 mb-3">
              <User className="h-5 w-5" /> Customer
            </h2>
            <p className="font-medium text-neutral-900">{s.customer_name || "-"}</p>
            <div className="mt-1 flex items-center gap-2 text-neutral-700">
              <Phone className="h-4 w-4" />
              <span>{s.phone || "-"}</span>
            </div>
            {s.phone && (
              <a
                href={`tel:${s.phone}`}
                className="mt-4 inline-block w-full bg-green-500 hover:bg-green-600 text-white text-center font-medium py-2.5 rounded-xl transition"
              >
                Call Customer
              </a>
            )}
          </section>

          {/* Photos */}
          <section className="bg-white rounded-2xl shadow-sm p-4">
            {photos.length > 0 ? (
              <div className="flex flex-col items-center">
                <img
                  src={toAbsoluteUrl(photos[Math.min(idx, photos.length - 1)])}
                  alt="Job photo"
                  className="h-64 object-contain rounded-lg"
                  onError={(e) => (e.currentTarget.style.opacity = "0.4")}
                />
                <div className="mt-2 text-sm text-neutral-600">
                  {Math.min(idx + 1, photos.length)} of {photos.length}
                </div>
                <div className="mt-3 flex gap-2 overflow-x-auto">
                  {photos.map((p, i) => (
                    <button
                      key={i}
                      onClick={() => setIdx(i)}
                      className={`h-14 w-14 border rounded-md overflow-hidden ${
                        i === idx ? "ring-2 ring-orange-500" : "opacity-80 hover:opacity-100"
                      }`}
                      title={`Photo ${i + 1}`}
                    >
                      <img src={toAbsoluteUrl(p)} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="h-64 grid place-items-center text-neutral-400">
                <div className="flex flex-col items-center gap-2">
                  <ImageIcon className="h-10 w-10" />
                  <span>No photos</span>
                </div>
              </div>
            )}
          </section>

          {/* Scale */}
          <section className="bg-white rounded-2xl shadow-sm p-4">
            <h2 className="font-semibold flex items-center gap-2 mb-3">
              <Scale className="h-5 w-5" /> Scale Details
            </h2>
            <div className="space-y-1 text-neutral-800">
              <div>{s.scale_details || "-"}</div>
              {s.capacity && <div>Capacity: {s.capacity}</div>}
            </div>
          </section>

          {/* Summary */}
          <section className="bg-white rounded-2xl shadow-sm p-4">
            <h2 className="font-semibold flex items-center gap-2 mb-3">
              <FileText className="h-5 w-5" /> Job Summary
            </h2>
            <p className="text-neutral-700 whitespace-pre-wrap min-h-24">
              {s.summary || s.complaint || "—"}
            </p>
          </section>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-neutral-700 hover:text-neutral-900">
            <ArrowLeft className="h-5 w-5" /> Back
          </button>
          <Link to={`/repairs/new?from=${s.id}`} className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 font-medium">
            New Job
          </Link>
        </div>
      </main>
    </div>
  );

  function Header() {
    return (
      <div className="sticky top-0 z-50 bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-sm">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 font-medium hover:opacity-90">
            <ArrowLeft className="h-5 w-5" /> Back
          </button>
          <img src={logo2} alt="Primier Enterprises" className="h-10 bg-white rounded px-2 py-1 shadow-sm" />
          <div className="w-12" />
        </div>
      </div>
    );
  }
}

/* ---------- helpers ---------- */
function formatJobId(id) {
  if (!id) return "";
  const s = String(id);
  if (s.length <= 12) return `#${s}`;
  return `#${s.slice(0, 8)}…${s.slice(-4)}`;
}

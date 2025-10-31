import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Search, X, Home } from "lucide-react"; // ⬅️ added Home
import { motion, AnimatePresence } from "framer-motion";
import logo2 from "../../assets/logo2.png";

const API_URL = import.meta.env.VITE_API_URL;

const STATUS_UI = {
  finished: {
    label: "Finished",
    dot: "bg-rose-700 shadow-[0_0_6px] shadow-rose-300",
    pill:
      "text-rose-800 border border-rose-200 bg-gradient-to-r from-rose-50 to-rose-100 ring-rose-200 shadow-md [box-shadow:inset_0_1px_3px_rgba(0,0,0,0.08)]",
  },
  delivered: {
    label: "Delivered",
    dot: "bg-emerald-700 shadow-[0_0_6px] shadow-emerald-300",
    pill:
      "text-emerald-800 border border-emerald-200 bg-gradient-to-r from-emerald-50 to-emerald-100 ring-emerald-200 shadow-md [box-shadow:inset_0_1px_3px_rgba(0,0,0,0.08)]",
  },
  pending: {
    label: "Pending",
    dot: "bg-amber-700 shadow-[0_0_6px] shadow-amber-300",
    pill:
      "text-amber-900 border border-amber-200 bg-gradient-to-r from-amber-50 to-amber-100 ring-amber-200 shadow-md [box-shadow:inset_0_1px_3px_rgba(0,0,0,0.08)]",
  },
};

export default function FindCustomer() {
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [state, setState] = useState({ loading: true, error: "", items: [] });
  const debounceRef = useRef();

  function handleChange(e) {
    const val = e.target.value;
    setInput(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setQ(val.trim()), 250);
  }
  function doSearchNow() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setQ(input.trim());
  }
  function clearQuery() {
    setInput("");
    setQ("");
  }

  const normalizedQ = useMemo(() => {
    let s = (q || "").trim();
    if (s.startsWith("#")) s = s.slice(1);
    return s;
  }, [q]);

  const qs = useMemo(() => {
    const p = new URLSearchParams();
    if (normalizedQ) p.set("q", normalizedQ);
    return p.toString();
  }, [normalizedQ]);

  useEffect(() => {
    const ctl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: "" }));
    fetch(`${API_URL}/api/repairs?${qs}`, {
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
  }, [qs]);

  const displayed = useMemo(() => {
    const items = state.items || [];
    const q = normalizedQ.toLowerCase();
    if (!q) return items;

    const qDigits = q.replace(/\D/g, "");
    return items.filter((r) => {
      const id = (r.id ?? "").toString().toLowerCase().replace(/[-\s]/g, "");
      const name = (r.customer_name ?? "").toLowerCase();
      const phone = (r.phone ?? "").toString().replace(/\D/g, "");
      const scale = (r.scale_details ?? "").toLowerCase();

      return (
        id.includes(q.replace(/[\s#]/g, "")) ||
        name.includes(q) ||
        (qDigits && phone.includes(qDigits)) ||
        scale.includes(q)
      );
    });
  }, [state.items, normalizedQ]);

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* 🔥 Aurora gradient fixed background */}
      <style>{`
        @keyframes orangeGlow {
          0%,100% { box-shadow: 0 0 0 0 rgba(255,115,0,0), 0 4px 8px rgba(0,0,0,0.1);}
          50% { box-shadow: 0 0 28px 6px rgba(255,115,0,0.45), 0 10px 16px rgba(0,0,0,0.15);}
        }
        .hover-glow:hover { animation: orangeGlow 1.6s ease-in-out infinite; border-color: rgb(249 115 22); }
        .focus-glow:focus { animation: orangeGlow 1.2s ease-in-out 1; }

        @keyframes twinkle {
          0%, 100% { opacity: 0.2; transform: scale(0.9);}
          50% { opacity: 1; transform: scale(1.1);}
        }
        .sparkle {
          position: absolute; width: 6px; height: 6px; border-radius: 50%;
          background: white; box-shadow: 0 0 6px rgba(255,255,255,0.8);
          animation: twinkle 3s infinite ease-in-out;
        }

        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient {
          background: linear-gradient(270deg, #fde68a, #fff, #c7d2fe, #fbcfe8);
          background-size: 600% 600%;
          animation: gradientShift 20s ease infinite;
        }
      `}</style>

      {/* 🌈 Fixed gradient + orbs + sparkles */}
      <div className="fixed inset-0 -z-50 animate-gradient" />
      <div className="fixed -top-24 -left-24 w-[40rem] h-[40rem] rounded-full bg-orange-300/30 blur-[150px] animate-pulse -z-40" />
      <div className="fixed top-1/2 -right-32 w-[35rem] h-[35rem] rounded-full bg-violet-300/30 blur-[140px] animate-pulse -z-40" />
      <div className="fixed bottom-0 left-1/3 w-[25rem] h-[25rem] rounded-full bg-pink-300/20 blur-[120px] -z-40" />
      <div className="sparkle top-[20%] left-[15%]" />
      <div className="sparkle top-[40%] left-[70%] delay-1000" />
      <div className="sparkle top-[65%] left-[30%] delay-500" />
      <div className="sparkle top-[80%] left-[80%] delay-1500" />

      {/* Page content */}
      <HeaderBar />

      <div className="px-4 sm:px-6 py-6 max-w-6xl mx-auto relative z-10">
        <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="text-center text-2xl font-bold text-neutral-800 mb-6 drop-shadow-md">
          Find Customers
        </motion.h1>

        {/* Search */}
        <div className="flex items-center justify-center">
          <motion.div initial={{ scale: 0.98, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="relative w-full max-w-2xl">
            <input
              value={input}
              onChange={handleChange}
              onKeyDown={(e) => e.key === "Enter" && doSearchNow()}
              placeholder="Search JobID / Phone / Customer"
              className="focus-glow h-12 w-full rounded-full border border-neutral-300 bg-white/70 pl-5 pr-24 text-[15px] outline-none 
              focus:border-orange-500 focus:ring-4 focus:ring-orange-500/40 
              shadow-md backdrop-blur-md transition-all duration-200 
              [box-shadow:inset_0_1px_4px_rgba(0,0,0,0.08),0_4px_8px_rgba(0,0,0,0.1)]"
            />
            {input && (
              <button onClick={clearQuery} className="absolute right-11 top-1.5 h-9 w-9 rounded-full grid place-items-center text-neutral-600 hover:text-neutral-900 transition">
                <X className="h-5 w-5" />
              </button>
            )}
            <motion.button whileTap={{ scale: 0.9 }} onClick={doSearchNow} className="absolute right-1 top-1.5 h-9 w-9 rounded-full grid place-items-center bg-gradient-to-tr from-orange-600 to-orange-500 hover:from-orange-700 hover:to-orange-600 text-white border border-orange-600 shadow-md">
              {state.loading ? (
                <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"/>
                </svg>
              ) : (
                <Search className="h-5 w-5" />
              )}
            </motion.button>
          </motion.div>
        </div>

        {/* Table header */}
        <div className="mt-8 grid grid-cols-12 text-neutral-800 font-semibold px-2 sm:px-4 border-b border-neutral-300 pb-2">
          <div className="col-span-3 sm:col-span-2">Job ID</div>
          <div className="col-span-9 sm:col-span-3">Customer</div>
          <div className="hidden sm:block sm:col-span-3">Phone</div>
          <div className="hidden sm:block sm:col-span-2">Scale Model</div>
          <div className="col-span-3 sm:col-span-2">Status</div>
        </div>

        {/* Rows */}
        <div className="mt-3 space-y-3">
          {!state.loading && !state.error && (
            <AnimatePresence initial={false}>
              {displayed.map((r, idx) => (
                <motion.div key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.25, delay: 0.03 * idx }}>
                  <Link
                    to={`/repairs/${r.id}`}
                    className="hover-glow block rounded-2xl border border-neutral-300 bg-white/75 px-3 sm:px-5 py-4 shadow-md backdrop-blur-lg 
                    transition-all duration-200 
                    [box-shadow:inset_0_1px_4px_rgba(0,0,0,0.08),0_4px_8px_rgba(0,0,0,0.1)]"
                  >
                    <div className="grid grid-cols-12 items-center gap-y-2 sm:gap-4">
                      <div className="col-span-3 sm:col-span-2 font-medium text-neutral-900">{formatJobId(r.id)}</div>
                      <div className="col-span-9 sm:col-span-3"><span className="truncate">{r.customer_name}</span></div>
                      <div className="hidden sm:block sm:col-span-3 text-neutral-700">{r.phone}</div>
                      <div className="hidden sm:block sm:col-span-2 text-neutral-700 truncate">{r.scale_details}</div>
                      <div className="col-span-3 sm:col-span-2"><StatusPill status={r.status} /></div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );

  function HeaderBar() {
    const navigate = useNavigate();
    return (
      <div className="sticky top-0 z-50 text-white shadow-md border-b border-orange-500">
        <div className="bg-gradient-to-r from-orange-600 via-orange-500 to-orange-600">
          <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate("/dashboard")}
                className="flex items-center gap-2 font-medium hover:opacity-90 drop-shadow"
                aria-label="Home"
                title="Home"
              >
                <Home className="h-5 w-5" />
              </button>
              <button onClick={() => navigate(-1)} className="flex items-center gap-2 font-medium hover:opacity-90 drop-shadow">
                <ArrowLeft className="h-5 w-5" /> Back
              </button>
            </div>
            <img src={logo2} alt="Primier Enterprises" className="h-10 rounded-xl px-2 py-1 shadow-md border border-neutral-300 bg-white/70 backdrop-blur-md"/>
            <div className="w-12" />
          </div>
        </div>
      </div>
    );
  }
}

function formatJobId(id) {
  if (!id) return "";
  const s = String(id);
  return s.length <= 12 ? `#${s}` : `#${s.slice(0, 8)}…${s.slice(-4)}`;
}

function StatusPill({ status }) {
  const s =
    STATUS_UI[status?.toLowerCase?.()] || {
      label: status || "Unknown",
      dot: "bg-gray-600 shadow-[0_0_6px] shadow-gray-300",
      pill:
        "text-gray-800 border border-gray-300 bg-gradient-to-r from-gray-50 to-gray-100 ring-gray-200 shadow [box-shadow:inset_0_1px_3px_rgba(0,0,0,0.08)]",
    };

  return (
    <motion.span whileHover={{ scale: 1.08 }} className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[13px] font-medium ${s.pill}`}>
      <span className={`h-3 w-3 rounded-full ${s.dot}`} />
      {s.label}
    </motion.span>
  );
}

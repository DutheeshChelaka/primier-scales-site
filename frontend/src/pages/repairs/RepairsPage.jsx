// src/pages/repairs/RepairsPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Truck, CheckCircle2, Image as ImageIcon } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL;

const STATUS_META = {
  pending: {
    label: "Pending",
    icon: <Clock className="h-4 w-4" />,
    badge: "text-yellow-800 bg-yellow-50 ring-yellow-200",
  },
  delivered: {
    label: "Delivered",
    icon: <Truck className="h-4 w-4" />,
    badge: "text-green-800 bg-green-50 ring-green-200",
  },
  finished: {
    label: "Finished",
    icon: <CheckCircle2 className="h-4 w-4" />,
    badge: "text-red-800 bg-red-50 ring-red-200",
  },
  all: {
    label: "All Repairs",
    icon: null,
    badge: "text-neutral-700 bg-neutral-50 ring-neutral-200",
  },
};

export default function RepairsPage({
  title,
  status, // "pending" | "delivered" | "finished" | "all"
  service, // optional: "battery" | "repair"
  showNewButton = true,
  initialQuery = "",
  enableSearch, // optional override; by default true only when status === "all"
}) {
  const [q, setQ] = useState(initialQuery);
  const [state, setState] = useState({ loading: true, error: "", items: [] });

  const effectiveStatus = status || "all";
  const meta = STATUS_META[effectiveStatus] || STATUS_META.all;
  const showSearch = enableSearch ?? effectiveStatus === "all";

  const qs = useMemo(() => {
    const p = new URLSearchParams();
    if (effectiveStatus && effectiveStatus !== "all")
      p.set("status", effectiveStatus);
    if (service) p.set("service", service);
    if (showSearch && q?.trim()) p.set("q", q.trim());
    return p.toString();
  }, [effectiveStatus, service, q, showSearch]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setState((s) => ({ ...s, loading: true, error: "" }));
        const res = await fetch(`${API_URL}/api/repairs?${qs}`, {
          credentials: "include",
        });
        if (!res.ok) throw new Error("Failed to load repairs");
        const data = await res.json();
        if (!alive) return;
        setState({ loading: false, error: "", items: data.items || [] });
      } catch (e) {
        if (!alive) return;
        setState({
          loading: false,
          error: e.message || "Error loading",
          items: [],
        });
      }
    })();
    return () => {
      alive = false;
    };
  }, [qs]);

  return (
    <div className="px-4 sm:px-6 py-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">{title}</h1>
        {showNewButton && (
          <Link
            to="/repairs/new"
            className="rounded-lg bg-orange-600 text-white px-4 py-2 text-sm font-medium hover:bg-orange-700"
          >
            + New repair
          </Link>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring ${meta.badge}`}
        >
          {meta.icon}
          {meta.label}
        </span>

        {showSearch && (
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by customer or phone"
            className="ms-auto h-9 w-full sm:w-80 rounded-lg border border-neutral-300 bg-white px-3 text-sm outline-none focus:ring-4 focus:ring-orange-500/20"
          />
        )}
      </div>

      <ListContent state={state} />
    </div>
  );
}

function ListContent({ state }) {
  if (state.loading)
    return <div className="mt-10 text-center text-neutral-600">Loading…</div>;
  if (state.error)
    return <div className="mt-10 text-center text-red-600">{state.error}</div>;
  if (!state.items.length)
    return (
      <div className="mt-14 text-center text-neutral-500">
        No repairs found.
      </div>
    );

  return (
    <ul className="mt-6 grid gap-4">
      {state.items.map((r) => (
        <li
          key={r.id}
          className="rounded-2xl bg-white border border-neutral-200 p-4 shadow-sm"
        >
          <div className="flex items-start gap-4">
            <Thumb photos={r.photos} />
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <h3 className="font-semibold text-neutral-900 truncate">
                  {r.customer_name}
                </h3>
                <span className="text-xs text-neutral-400 truncate">
                  • {new Date(r.created_at).toLocaleString()}
                </span>
              </div>
              <div className="mt-1 text-sm text-neutral-700 line-clamp-1">
                {r.scale_details}
              </div>
              <div className="mt-1 text-xs text-neutral-500">
                {r.phone} • {r.service} • LKR{" "}
                {Number(r.price_lkr).toLocaleString("en-LK")}
              </div>
              <div className="mt-2 text-sm text-neutral-700 line-clamp-2">
                {r.complaint}
              </div>
            </div>
            {/* Future: <Link to={`/repairs/${r.id}`} className="text-orange-600 text-sm font-medium hover:underline">Open</Link> */}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Thumb({ photos }) {
  const first = Array.isArray(photos) && photos.length ? photos[0] : null;
  if (!first) {
    return (
      <div className="h-16 w-16 rounded-xl bg-neutral-100 grid place-items-center ring-1 ring-neutral-200 flex-shrink-0">
        <ImageIcon className="h-5 w-5 text-neutral-400" />
      </div>
    );
  }
  return (
    <img
      src={first.url}
      alt="scale"
      className="h-16 w-16 rounded-xl object-cover ring-1 ring-neutral-200 flex-shrink-0"
    />
  );
}

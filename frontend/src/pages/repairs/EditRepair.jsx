// src/pages/repairs/EditRepair.jsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  Phone as PhoneIcon,
  User2,
  Wrench,
  BatteryCharging,
  BadgeDollarSign,
  ClipboardList,
  Clock,
  Truck,
  CheckCircle2,
  Home,
  ShieldCheck,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import logo2 from "../../assets/logo2.png";

const API_URL = import.meta.env.VITE_API_URL;

export default function EditRepair() {
  const { jobId } = useParams();
  const navigate = useNavigate();

  const [state, setState] = useState({ loading: true, error: "", item: null });
  const [form, setForm] = useState({
    customerName: "",
    phone: "",
    scaleDetails: "",
    service: "repair",
    status: "pending",
    complaint: "",
    price: "",
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  // -------- Load existing job --------
  useEffect(() => {
    const ctl = new AbortController();
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/repairs/${jobId}`, {
          credentials: "include",
          signal: ctl.signal,
        });
        if (!res.ok) throw new Error("Failed to load");
        const data = await res.json();
        const it = data.item || {};
        setState({ loading: false, error: "", item: it });
        setForm({
          customerName: it.customer_name || "",
          phone: it.phone || "",
          scaleDetails: it.scale_details || "",
          service: it.service || "repair",
          status: it.status || "pending",
          complaint: it.complaint || "",
          price: it.price_lkr ?? it.price ?? "",
        });
      } catch (e) {
        if (e.name !== "AbortError") {
          setState({ loading: false, error: e.message || "Error", item: null });
        }
      }
    })();
    return () => ctl.abort();
  }, [jobId]);

  function update(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  const jobChip = useMemo(() => (jobId ? `#${jobId.slice(0, 8)}…` : ""), [jobId]);

  // Dirty check (show sticky action bar when something changed)
  const isDirty = useMemo(() => {
    const it = state.item || {};
    return (
      (it.customer_name || "") !== form.customerName ||
      (it.phone || "") !== form.phone ||
      (it.scale_details || "") !== form.scaleDetails ||
      (it.service || "repair") !== form.service ||
      (it.status || "pending") !== form.status ||
      (it.complaint || "") !== form.complaint ||
      (String(it.price_lkr ?? it.price ?? "") !== String(form.price ?? ""))
    );
  }, [state.item, form]);

  async function onSave(e) {
    if (e?.preventDefault) e.preventDefault();
    setSaving(true);
    setErrors({});
    try {
      const payload = {
        ...form,
        price: typeof form.price === "string" ? form.price.replace(/[,\s]/g, "") : form.price,
      };

      const res = await fetch(`${API_URL}/api/repairs/${jobId}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 422 && data?.errors) setErrors(data.errors);
        else alert(data?.error || "Update failed");
        return;
      }
      navigate(`/repairs/${jobId}`, { replace: true });
    } finally {
      setSaving(false);
    }
  }

  if (state.loading) return <PageShell><BackgroundFX /><Header /><LoaderSkeleton /></PageShell>;

  return (
    <PageShell>
      <BackgroundFX />
      <Header />

      <main className="relative mx-auto max-w-6xl px-4 pb-28 pt-6">
        {/* Title strip */}
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-neutral-900 tracking-tight">Edit Job</h1>
            <p className="text-sm text-neutral-600">
              Update details and save your changes. <span className="text-rose-500 font-semibold">*</span> Required fields.
            </p>
          </div>
          {jobChip && (
            <span className="ml-auto inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1 text-sm font-medium text-neutral-700 ring-1 ring-inset ring-neutral-200 backdrop-blur">
              <ClipboardList className="h-4 w-4 text-orange-600" /> {jobChip}
            </span>
          )}
        </div>

        {/* Colorful card */}
        <motion.form
          onSubmit={onSave}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="rounded-3xl border border-orange-200/60 bg-gradient-to-br from-orange-50/90 via-rose-50/80 to-pink-50/90
                     p-6 shadow-[0_20px_40px_rgba(255,115,22,0.12)] backdrop-blur-sm"
        >
          {/* Top badges */}
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <Badge tone="emerald" icon={ShieldCheck}>Autosave safe • Secure</Badge>
            <Badge tone="orange">{(state.item?.service || form.service || "repair").toUpperCase()}</Badge>
            <Badge tone="rose">Status: {form.status.charAt(0).toUpperCase() + form.status.slice(1)}</Badge>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Panel title="Customer" ribbon="orange">
              <InputField
                label={<>Customer Name <Req /></>}
                error={errors.customerName}
                value={form.customerName}
                onChange={(v) => update("customerName", v)}
                icon={User2}
                placeholder="John Perera"
              />
              <InputField
                label={<>Phone <Req /></>}
                error={errors.phone}
                value={form.phone}
                onChange={(v) => update("phone", v)}
                icon={PhoneIcon}
                placeholder="0771234567"
                inputMode="tel"
              />
            </Panel>

            <Panel title="Scale Details" ribbon="pink">
              <InputField
                label={<>Scale Details <Req /></>}
                error={errors.scaleDetails}
                value={form.scaleDetails}
                onChange={(v) => update("scaleDetails", v)}
                placeholder="ROYAL 30kg • Digital Bench"
              />
            </Panel>

            <Panel title="Service & Status" ribbon="amber">
              <SelectField
                label={<><Req /> Service</>}
                error={errors.service}
                value={form.service}
                onChange={(v) => update("service", v)}
                iconLeft={form.service === "battery" ? BatteryCharging : Wrench}
                options={[
                  { label: "Repair", value: "repair" },
                  { label: "Battery", value: "battery" },
                ]}
              />
              <SelectField
                label={<><Req /> Status</>}
                error={errors.status}
                value={form.status}
                onChange={(v) => update("status", v)}
                iconLeft={form.status === "pending" ? Clock : form.status === "delivered" ? Truck : CheckCircle2}
                options={[
                  { label: "Pending", value: "pending" },
                  { label: "Delivered", value: "delivered" },
                  { label: "Finished", value: "finished" },
                ]}
              />
            </Panel>

            <Panel title="Charges & Notes" ribbon="emerald">
              <InputField
                label="Price (LKR)"
                error={errors.price}
                value={form.price}
                onChange={(v) => update("price", v)}
                onBlur={(v) => {
                  const n = Number(String(v).replace(/[,\s]/g, ""));
                  if (!isNaN(n) && String(v).trim() !== "") update("price", n.toLocaleString());
                }}
                icon={BadgeDollarSign}
                placeholder="40,000"
                inputMode="decimal"
              />
              <TextAreaField
                label="Complaint / Summary"
                error={errors.complaint}
                value={form.complaint}
                onChange={(v) => update("complaint", v)}
                rows={6}
                placeholder="e.g., Display not working"
              />
            </Panel>
          </div>

          {/* NOTE: Removed inline footer to avoid double buttons */}
        </motion.form>

        {/* Sticky Action Bar — the ONLY save actions now */}
        <AnimatePresence>
          {isDirty && (
            <motion.div
              initial={{ y: 90, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 90, opacity: 0 }}
              className="fixed inset-x-0 bottom-4 z-40 px-4"
            >
              <div className="mx-auto max-w-3xl rounded-2xl border border-neutral-200/70 bg-white/95 p-3 shadow-2xl backdrop-blur">
                <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-sm font-medium text-neutral-700">
                    You have unsaved changes.
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(-1)}
                      className="inline-flex items-center justify-center rounded-xl bg-neutral-100 px-4 py-2 font-medium
                                 text-neutral-800 ring-1 ring-inset ring-neutral-200 transition hover:bg-neutral-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={onSave}
                      disabled={saving}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-rose-500
                                 px-4 py-2 font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-70"
                    >
                      <Save className="h-4 w-4" />
                      {saving ? "Saving…" : "Save"}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </PageShell>
  );
}

/* ---------------- UI Shell ---------------- */
function PageShell({ children }) {
  return <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-rose-50">{children}</div>;
}

function Header() {
  const navigate = useNavigate();
  return (
    <div className="sticky top-0 z-40 text-white shadow-md">
      <div className="bg-gradient-to-r from-orange-600 via-orange-500 to-rose-500">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="flex items-center gap-2 rounded-lg bg-white/10 px-2 py-1 font-medium hover:bg-white/15"
              aria-label="Home"
              title="Home"
            >
              <Home className="h-5 w-5" />
            </button>
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-2 font-medium hover:opacity-90"
            >
              <ArrowLeft className="h-5 w-5" /> Back
            </button>
          </div>
          <img
            src={logo2}
            alt="Primier Enterprises"
            className="h-10 rounded bg-white px-2 py-1 shadow-sm"
          />
          <div className="w-12" />
        </div>
      </div>
    </div>
  );
}

/* ---------------- Panels, Badges & Fields ---------------- */
function Panel({ title, children, ribbon = "orange" }) {
  const ribbons = {
    orange: "from-orange-100/70 to-orange-50/60 ring-orange-200/70",
    pink: "from-pink-100/70 to-rose-50/60 ring-rose-200/70",
    amber: "from-amber-100/70 to-amber-50/60 ring-amber-200/70",
    emerald: "from-emerald-100/70 to-emerald-50/60 ring-emerald-200/70",
  };
  return (
    <div className={`rounded-2xl ring-1 p-4 bg-gradient-to-br ${ribbons[ribbon]} shadow-sm`}>
      <div className="mb-3 text-sm font-semibold text-neutral-800">{title}</div>
      <div className="grid grid-cols-1 gap-4">{children}</div>
    </div>
  );
}

function Badge({ children, tone = "neutral", icon: Icon }) {
  const tones = {
    neutral: "bg-neutral-100 text-neutral-700 ring-neutral-200",
    orange: "bg-orange-100 text-orange-800 ring-orange-200",
    emerald: "bg-emerald-100 text-emerald-800 ring-emerald-200",
    rose: "bg-rose-100 text-rose-800 ring-rose-200",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${tones[tone]}`}>
      {Icon && <Icon className="h-3.5 w-3.5" />}
      {children}
    </span>
  );
}

function FieldFrame({ children, error }) {
  return (
    <div>
      {children}
      {error && <div className="mt-1 text-sm text-rose-600">{error}</div>}
    </div>
  );
}
function Label({ children }) {
  return <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-neutral-600">{children}</div>;
}

function InputField({ label, value, onChange, placeholder, icon: Icon, inputMode, onBlur, error }) {
  return (
    <FieldFrame error={error}>
      <Label>{label}</Label>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />}
        <input
          className={`h-12 w-full rounded-xl border border-neutral-300 bg-neutral-50/90 px-3 ${Icon ? "pl-9" : ""} 
                      outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-500/20`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur ? (e) => onBlur(e.target.value) : undefined}
          placeholder={placeholder}
          inputMode={inputMode}
          required={String(label).includes("*")}
        />
      </div>
    </FieldFrame>
  );
}

function TextAreaField({ label, value, onChange, placeholder, rows = 4, error }) {
  return (
    <FieldFrame error={error}>
      <Label>{label}</Label>
      <textarea
        rows={rows}
        className="w-full rounded-xl border border-neutral-300 bg-neutral-50/90 p-3 outline-none transition
                   focus:border-orange-400 focus:ring-4 focus:ring-orange-500/20"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </FieldFrame>
  );
}

function SelectField({ label, value, onChange, options, error, iconLeft: Icon }) {
  return (
    <FieldFrame error={error}>
      <Label>{label}</Label>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />}
        <select
          className={`h-12 w-full appearance-none rounded-xl border border-neutral-300 bg-neutral-50/90 px-3 ${Icon ? "pl-9" : ""} 
                      outline-none transition focus:border-orange-400 focus:ring-4 focus:ring-orange-500/20`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <svg
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z" />
        </svg>
      </div>
    </FieldFrame>
  );
}

/* ---------------- Loader ---------------- */
function LoaderSkeleton() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-6">
      <div className="animate-pulse space-y-4">
        <div className="h-7 w-48 rounded bg-neutral-200" />
        <div className="rounded-3xl border border-orange-200/60 bg-gradient-to-br from-orange-50 via-rose-50 to-pink-50 p-6 shadow-md">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-12 rounded-xl bg-neutral-200" />
            ))}
          </div>
          <div className="mt-4 h-24 rounded-xl bg-neutral-200" />
        </div>
      </div>
    </main>
  );
}

function Req() {
  return <span className="text-rose-500">*</span>;
}

/* ---------------- Ambient Background ---------------- */
function BackgroundFX() {
  return (
    <>
      <style>{`
        @keyframes gradientShift {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .aurora {
          background: radial-gradient(1200px 600px at 10% -10%, rgba(255,153,102,.25), transparent 40%),
                      radial-gradient(1000px 600px at 110% 10%, rgba(255,102,153,.22), transparent 35%),
                      linear-gradient(180deg, #fff, #fff);
          background-size: 200% 200%;
          animation: gradientShift 18s ease infinite;
        }
      `}</style>
      <div className="fixed inset-0 -z-10 aurora" />
    </>
  );
}

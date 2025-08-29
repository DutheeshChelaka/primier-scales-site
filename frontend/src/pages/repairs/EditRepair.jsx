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
} from "lucide-react";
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

  const jobChip = useMemo(
    () => (jobId ? `#${jobId.slice(0, 8)}…` : ""),
    [jobId]
  );

  async function onSave(e) {
    e.preventDefault();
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

  if (state.loading) return <PageShell><Header /><LoaderSkeleton /></PageShell>;

  return (
    <PageShell>
      <Header />

      <main className="max-w-5xl mx-auto px-4 py-6">
        <div className="mb-6 flex flex-wrap items-center gap-3">
          <div>
            <h1 className="text-2xl font-semibold text-neutral-900">Edit Job</h1>
            <p className="text-sm text-neutral-500">Update details and save your changes. <span className="text-rose-500">*</span> Required fields.</p>
          </div>
          {jobChip && (
            <span className="ml-auto inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-orange-100 to-pink-100 px-3 py-1 text-sm font-medium text-neutral-700 ring-1 ring-inset ring-neutral-200">
              <ClipboardList className="h-4 w-4 text-orange-500" /> {jobChip}
            </span>
          )}
        </div>

        {/* Enhanced Card with semi-colored background */}
        <form onSubmit={onSave} className="rounded-2xl bg-gradient-to-tr from-white via-orange-50 to-pink-50 p-6 shadow-md ring-1 ring-neutral-200">
          <Section title="Customer">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InputField label={<>Customer Name <Req /></>} error={errors.customerName} value={form.customerName} onChange={(v) => update("customerName", v)} icon={User2} placeholder="John Perera" />
              <InputField label={<>Phone <Req /></>} error={errors.phone} value={form.phone} onChange={(v) => update("phone", v)} icon={PhoneIcon} placeholder="0771234567" inputMode="tel" />
            </div>
          </Section>

          <Section title="Scale Details">
            <InputField label={<>Scale Details <Req /></>} error={errors.scaleDetails} value={form.scaleDetails} onChange={(v) => update("scaleDetails", v)} placeholder="ABC-15kg | Digital" />
          </Section>

          <Section title="Service & Status">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SelectField label={<><Req /> Service</>} error={errors.service} value={form.service} onChange={(v) => update("service", v)} iconLeft={form.service === "battery" ? BatteryCharging : Wrench} options={[{ label: "Repair", value: "repair" },{ label: "Battery", value: "battery" }]} />
              <SelectField label={<><Req /> Status</>} error={errors.status} value={form.status} onChange={(v) => update("status", v)} iconLeft={form.status === "pending" ? Clock : form.status === "delivered" ? Truck : CheckCircle2} options={[{ label: "Pending", value: "pending" },{ label: "Delivered", value: "delivered" },{ label: "Finished", value: "finished" }]} />
            </div>
          </Section>

          <Section title="Charges & Notes">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <InputField label="Price (LKR)" error={errors.price} value={form.price} onChange={(v) => update("price", v)} onBlur={(v) => { const n = Number(String(v).replace(/[,\s]/g, "")); if (!isNaN(n) && String(v).trim() !== "") update("price", n.toLocaleString()); }} icon={BadgeDollarSign} placeholder="5,000" inputMode="decimal" />
              <TextAreaField label="Complaint / Summary" error={errors.complaint} value={form.complaint} onChange={(v) => update("complaint", v)} rows={5} placeholder="e.g., Display not working" />
            </div>
          </Section>

          <div className="mt-6 flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
            <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center justify-center rounded-xl bg-neutral-100 px-4 py-2.5 font-medium text-neutral-800 ring-1 ring-inset ring-neutral-200 transition hover:bg-neutral-200">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-orange-500 px-4 py-2.5 font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-70">
              <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </form>
      </main>
    </PageShell>
  );
}

/* ---------------- UI Components ---------------- */
function PageShell({ children }) {
  return <div className="min-h-screen bg-neutral-50">{children}</div>;
}

function Header() {
  const navigate = useNavigate();
  return (
    <div className="sticky top-0 z-40 bg-gradient-to-r from-orange-500 to-orange-400 text-white shadow-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 font-medium hover:opacity-90">
          <ArrowLeft className="h-5 w-5" /> Back
        </button>
        <img src={logo2} alt="Primier Enterprises" className="h-10 rounded bg-white px-2 py-1 shadow-sm" />
        <div className="w-12" />
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="border-b border-neutral-200 py-4 last:border-b-0">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">{title}</h2>
      <div className="space-y-3">{children}</div>
    </div>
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
  return <div className="mb-1 text-sm font-medium text-neutral-700">{children}</div>;
}

function InputField({ label, value, onChange, placeholder, icon: Icon, inputMode, onBlur, error }) {
  return (
    <FieldFrame error={error}>
      <Label>{label}</Label>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />}
        <input className={`h-11 w-full rounded-xl border border-neutral-200 bg-white/80 backdrop-blur px-3 ${Icon ? "pl-9" : ""} outline-none ring-offset-2 transition focus:border-orange-400 focus:ring-4 focus:ring-orange-500/15`} value={value} onChange={(e) => onChange(e.target.value)} onBlur={onBlur ? (e) => onBlur(e.target.value) : undefined} placeholder={placeholder} inputMode={inputMode} required={String(label).includes("*")} />
      </div>
    </FieldFrame>
  );
}

function TextAreaField({ label, value, onChange, placeholder, rows = 4, error }) {
  return (
    <FieldFrame error={error}>
      <Label>{label}</Label>
      <textarea rows={rows} className="w-full rounded-xl border border-neutral-200 bg-white/80 backdrop-blur p-3 outline-none ring-offset-2 transition focus:border-orange-400 focus:ring-4 focus:ring-orange-500/15" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </FieldFrame>
  );
}

function SelectField({ label, value, onChange, options, error, iconLeft: Icon }) {
  return (
    <FieldFrame error={error}>
      <Label>{label}</Label>
      <div className="relative">
        {Icon && <Icon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />}
        <select className={`h-11 w-full appearance-none rounded-xl border border-neutral-200 bg-white/80 backdrop-blur px-3 ${Icon ? "pl-9" : ""} outline-none ring-offset-2 transition focus:border-orange-400 focus:ring-4 focus:ring-orange-500/15`} value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => (<option key={o.value} value={o.value}>{o.label}</option>))}
        </select>
        <svg className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.21 8.29a.75.75 0 01.02-1.08z"/></svg>
      </div>
    </FieldFrame>
  );
}

function LoaderSkeleton() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <div className="animate-pulse space-y-4">
        <div className="h-7 w-48 rounded bg-neutral-200" />
        <div className="rounded-2xl border border-neutral-200 bg-gradient-to-tr from-white via-orange-50 to-pink-50 p-6 shadow-md">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (<div key={i} className="h-11 rounded-xl bg-neutral-200" />))}
          </div>
          <div className="mt-4 h-24 rounded-xl bg-neutral-200" />
          <div className="mt-6 flex justify-end gap-3">
            <div className="h-10 w-24 rounded-xl bg-neutral-200" />
            <div className="h-10 w-36 rounded-xl bg-neutral-200" />
          </div>
        </div>
      </div>
    </main>
  );
}

function Req() {
  return <span className="text-rose-500">*</span>;
}

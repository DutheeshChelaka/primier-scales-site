// InsertDetails.jsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Plus,
  UploadCloud,
  Trash2,
  Loader2,
  User2,
  Phone as PhoneIcon,
  ClipboardList,
  AlignLeft,
  Wrench,
  BatteryCharging,
  BadgeDollarSign,
  CheckCircle2,
  Truck,
  Clock,
} from "lucide-react";
import logo from "../assets/logo2.png";

const API_URL = import.meta.env.VITE_API_URL;

export default function InsertDetails() {
  const [form, setForm] = useState({
    customerName: "",
    scaleDetails: "",
    phone: "",
    service: "repair", // "repair" | "battery"
    complaint: "",
    status: "pending", // "pending" | "delivered" | "finished"
    price: "",
  });
  const [photos, setPhotos] = useState([]); // File[]
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const firstRef = useRef(null);
  useEffect(() => {
    firstRef.current?.focus();
  }, []);

  // validation
  const validate = () => {
    const e = {};
    if (!form.customerName.trim())
      e.customerName = "Customer name is required.";
    if (!form.scaleDetails.trim())
      e.scaleDetails = "Scale details are required.";
    if (!/^\+?\d{9,15}$/.test(form.phone.trim()))
      e.phone = "Enter a valid phone (9–15 digits, e.g. 0771234567).";
    if (!form.complaint.trim()) e.complaint = "Please describe the complaint.";
    if (form.price && isNaN(Number(form.price)))
      e.price = "Price must be a number.";
    return e;
  };

  const onChange = (key) => (ev) =>
    setForm((f) => ({ ...f, [key]: ev.target.value }));

  const onPickFiles = (files) => {
    const list = Array.from(files || []);
    const filtered = list
      .slice(0, Math.max(0, 6 - photos.length))
      .filter((f) => f.type.startsWith("image/") && f.size <= 6 * 1024 * 1024);
    if (!filtered.length) return;
    setPhotos((prev) => [...prev, ...filtered]);
  };

  const removePhoto = (idx) =>
    setPhotos((prev) => prev.filter((_, i) => i !== idx));

  const previews = useMemo(
    () =>
      photos.map((f) => ({
        name: f.name,
        url: URL.createObjectURL(f),
        size: f.size,
      })),
    [photos]
  );
  useEffect(
    () => () => previews.forEach((p) => URL.revokeObjectURL(p.url)),
    [previews]
  );

  const onSubmit = async (e) => {
    e.preventDefault();
    const eMap = validate();
    setErrors(eMap);
    if (Object.keys(eMap).length) return;

    setSubmitting(true);
    try {
      const body = new FormData();
      body.append(
        "payload",
        JSON.stringify({
          customerName: form.customerName.trim(),
          scaleDetails: form.scaleDetails.trim(),
          phone: form.phone.trim(),
          service: form.service,
          complaint: form.complaint.trim(),
          status: form.status,
          price: form.price ? Number(form.price) : 0,
        })
      );
      photos.forEach((f) => body.append("photos", f));

      const res = await fetch(`${API_URL}/api/repairs`, {
        method: "POST",
        credentials: "include",
        body,
      });
      if (!res.ok) throw new Error("Failed");
      window.location.href = "/repairs/pending";
    } catch {
      setErrors((e) => ({ ...e, submit: "Saving failed. Please try again." }));
    } finally {
      setSubmitting(false);
    }
  };

  const complaintLen = form.complaint.length;

  return (
    <div className="min-h-screen bg-neutral-50">
      {/* Brand bar */}
      <div className="w-full bg-gradient-to-r from-orange-500 via-orange-500 to-amber-500 shadow-sm">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-3 flex items-center justify-between">
          <a
            href="/dashboard"
            className="inline-flex items-center gap-2 text-white/90 hover:text-white"
            title="Back to Dashboard"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="hidden sm:inline text-sm font-medium">Back</span>
          </a>
          <img
            src={logo}
            alt="Primier Enterprises"
            className="h-8 w-auto select-none bg-white/95 rounded-lg px-2 py-1 ring-1 ring-white/60 shadow-sm"
            draggable={false}
          />
          <span className="w-16" />
        </div>
      </div>

      {/* Page */}
      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-8">
        <h1 className="text-center text-2xl font-semibold tracking-tight">
          Insert Details
        </h1>

        {/* Card */}
        <form
          onSubmit={onSubmit}
          className="relative mt-8 rounded-3xl border bg-white shadow-sm p-5 sm:p-8"
        >
          {/* soft gradient frame */}
          <div className="pointer-events-none absolute inset-0 rounded-3xl [mask:linear-gradient(#000,_#000)_content-box,linear-gradient(#000,_#000)] [mask-composite:exclude] p-[1px] bg-[linear-gradient(135deg,rgba(255,255,255,0.7),rgba(249,115,22,0.18),rgba(245,158,11,0.18),rgba(255,255,255,0.7))]" />

          {/* Details */}
          <SectionTitle title="Customer & Scale" />
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <InputField
              label="Customer name"
              icon={<User2 className="h-4 w-4" />}
              value={form.customerName}
              onChange={onChange("customerName")}
              placeholder="e.g., Kumara Perera"
              error={errors.customerName}
              inputRef={firstRef}
            />

            <InputField
              label="Phone number"
              icon={<PhoneIcon className="h-4 w-4" />}
              type="tel"
              value={form.phone}
              onChange={onChange("phone")}
              placeholder="e.g., 0771234567"
              error={errors.phone}
            />

            <InputField
              label="Scale details"
              icon={<ClipboardList className="h-4 w-4" />}
              value={form.scaleDetails}
              onChange={onChange("scaleDetails")}
              placeholder="Brand / model / serial"
              error={errors.scaleDetails}
              className="md:col-span-2"
            />

            <TextareaField
              label="Complaint"
              icon={<AlignLeft className="h-4 w-4" />}
              value={form.complaint}
              onChange={onChange("complaint")}
              placeholder="Describe the issue…"
              error={errors.complaint}
              rows={4}
              className="md:col-span-2"
              footer={
                <span className="text-xs text-neutral-400">
                  {complaintLen}/500
                </span>
              }
              maxLength={500}
            />
          </div>

          {/* Service + Status + Price */}
          <SectionTitle title="Job Details" className="mt-8" />
          <div className="mt-4 grid gap-6 md:grid-cols-3">
            <fieldset className="md:col-span-1">
              <legend className="mb-2 text-sm font-medium text-neutral-700">
                Service
              </legend>
              <div className="flex flex-wrap gap-2">
                <Chip
                  active={form.service === "repair"}
                  onClick={() => setForm((f) => ({ ...f, service: "repair" }))}
                  icon={<Wrench className="h-4 w-4" />}
                >
                  Repair
                </Chip>
                <Chip
                  active={form.service === "battery"}
                  onClick={() => setForm((f) => ({ ...f, service: "battery" }))}
                  icon={<BatteryCharging className="h-4 w-4" />}
                >
                  Battery change
                </Chip>
              </div>
            </fieldset>

            <fieldset className="md:col-span-1">
              <legend className="mb-2 text-sm font-medium text-neutral-700">
                Status
              </legend>
              <div className="flex flex-wrap gap-2">
                <StatusChip
                  color="red"
                  active={form.status === "pending"}
                  onClick={() => setForm((f) => ({ ...f, status: "pending" }))}
                  icon={<Clock className="h-4 w-4" />}
                >
                  Pending
                </StatusChip>
                <StatusChip
                  color="yellow"
                  active={form.status === "delivered"}
                  onClick={() =>
                    setForm((f) => ({ ...f, status: "delivered" }))
                  }
                  icon={<Truck className="h-4 w-4" />}
                >
                  Delivered
                </StatusChip>
                <StatusChip
                  color="green"
                  active={form.status === "finished"}
                  onClick={() => setForm((f) => ({ ...f, status: "finished" }))}
                  icon={<CheckCircle2 className="h-4 w-4" />}
                >
                  Finished
                </StatusChip>
              </div>
            </fieldset>

            <InputField
              label="Price (LKR)"
              icon={<BadgeDollarSign className="h-4 w-4" />}
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={onChange("price")}
              placeholder="e.g., 2000"
              error={errors.price}
            />
          </div>

          {/* Photos */}
          <SectionTitle title="Scale Photos" className="mt-8" />
          <div className="mt-4">
            <PhotoDropzone
              onFiles={onPickFiles}
              dragActive={dragActive}
              setDragActive={setDragActive}
              count={photos.length}
            />

            {previews.length > 0 && (
              <ul className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {previews.map((p, i) => (
                  <li key={i} className="relative group">
                    <img
                      src={p.url}
                      alt={p.name}
                      className="h-36 w-full rounded-xl object-cover ring-1 ring-neutral-200"
                    />
                    <button
                      type="button"
                      onClick={() => removePhoto(i)}
                      className="absolute right-2 top-2 rounded-md bg-white/95 p-1.5 text-red-600 shadow hover:bg-white"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Submit error */}
          {errors.submit && (
            <p className="mt-6 text-sm text-red-600">{errors.submit}</p>
          )}

          {/* Sticky actions */}
          <div className="mt-10 sticky bottom-4 flex gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-2xl bg-orange-600 px-5 py-3 text-white font-semibold shadow hover:bg-orange-700 focus:outline-none focus:ring-4 focus:ring-orange-500/30 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {submitting ? "Saving…" : "Save"}
            </button>

            <a
              href="/dashboard"
              className="rounded-2xl border px-5 py-3 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Cancel
            </a>
          </div>
        </form>

        <p className="mt-8 text-center text-xs text-neutral-500">
          © {new Date().getFullYear()} Primier Enterprises
        </p>
      </main>
    </div>
  );
}

/* ---------------- UI bits ---------------- */

function SectionTitle({ title, className = "" }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="h-px flex-1 bg-neutral-200/70" />
      <h2 className="text-sm font-semibold text-neutral-700">{title}</h2>
      <div className="h-px flex-1 bg-neutral-200/70" />
    </div>
  );
}

function InputField({
  label,
  icon,
  error,
  className = "",
  inputRef,
  footer,
  ...props
}) {
  return (
    <div className={className}>
      <label className="mb-2 block text-sm font-medium text-neutral-700">
        {label}
      </label>
      <div className="relative">
        <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
          {icon}
        </div>
        <input
          ref={inputRef}
          {...props}
          className={[
            "h-11 w-full rounded-xl border bg-white ps-9 pe-3 text-sm outline-none",
            "border-neutral-300 focus:ring-4 focus:ring-orange-500/20",
            error ? "border-red-400 focus:ring-red-200" : "",
          ].join(" ")}
        />
      </div>
      <div className="mt-1 flex items-center justify-between">
        {error ? <p className="text-xs text-red-600">{error}</p> : <span />}
        {footer}
      </div>
    </div>
  );
}

function TextareaField({
  label,
  icon,
  error,
  className = "",
  rows = 4,
  footer,
  ...props
}) {
  return (
    <div className={className}>
      <label className="mb-2 block text-sm font-medium text-neutral-700">
        {label}
      </label>
      <div className="relative">
        <div className="pointer-events-none absolute left-3 top-3 text-neutral-400">
          {icon}
        </div>
        <textarea
          rows={rows}
          {...props}
          className={[
            "w-full rounded-xl border bg-white ps-9 pe-3 py-2 text-sm outline-none",
            "border-neutral-300 focus:ring-4 focus:ring-orange-500/20",
            error ? "border-red-400 focus:ring-red-200" : "",
          ].join(" ")}
        />
      </div>
      <div className="mt-1 flex items-center justify-between">
        {error ? <p className="text-xs text-red-600">{error}</p> : <span />}
        {footer}
      </div>
    </div>
  );
}

function Chip({ active, onClick, children, icon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-orange-600 text-white border-orange-600 shadow"
          : "bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50",
      ].join(" ")}
    >
      {icon}
      {children}
    </button>
  );
}

/* Color-coded status chip */
function StatusChip({ color, active, onClick, children, icon }) {
  const map = {
    yellow: {
      base: "bg-yellow-50 text-yellow-800 border-yellow-300 hover:bg-yellow-100",
      active: "bg-yellow-500 text-white border-yellow-500 hover:bg-yellow-600",
    },
    green: {
      base: "bg-green-50 text-green-800 border-green-300 hover:bg-green-100",
      active: "bg-green-600 text-white border-green-600 hover:bg-green-700",
    },
    red: {
      base: "bg-red-50 text-red-800 border-red-300 hover:bg-red-100",
      active: "bg-red-600 text-white border-red-600 hover:bg-red-700",
    },
  };
  const styles = active ? map[color].active : map[color].base;

  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-medium transition-colors",
        styles,
      ].join(" ")}
    >
      {icon}
      {children}
    </button>
  );
}

function PhotoDropzone({ onFiles, dragActive, setDragActive, count }) {
  const inputRef = useRef(null);

  const onDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    onFiles(e.dataTransfer.files);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={onDrop}
      className={[
        "relative rounded-3xl border-2 border-dashed p-8 text-center transition-colors",
        "bg-gradient-to-br from-orange-50 to-amber-50",
        dragActive ? "border-orange-500" : "border-orange-300",
      ].join(" ")}
    >
      <UploadCloud className="mx-auto h-8 w-8 text-orange-600" />
      <p className="mt-2 text-sm text-neutral-700">Insert Scale Photos</p>
      <p className="text-xs text-neutral-500">
        Drag & drop or click to upload (max 6)
      </p>

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-sm font-medium text-neutral-800 shadow ring-1 ring-neutral-200 hover:bg-neutral-50"
      >
        <Plus className="h-4 w-4" />
        Add photos
      </button>

      {/* Count badge */}
      <span className="absolute right-3 top-3 rounded-full bg-orange-600 px-2 py-0.5 text-xs font-semibold text-white shadow">
        {count}/6
      </span>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => onFiles(e.target.files)}
      />
    </div>
  );
}

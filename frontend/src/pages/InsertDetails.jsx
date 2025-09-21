// insertDetails.jsx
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
  Battery,
  BadgeDollarSign,
  CheckCircle2,
  Truck,
  Clock,
  Calendar as CalendarIcon,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import logo from "../assets/logo2.png";

const API_URL = import.meta.env.VITE_API_URL;

/* ---------- Reusable Primary Button ---------- */
function PrimaryButton({ className = "", children, ...props }) {
  return (
    <button
      {...props}
      className={[
        "inline-flex items-center gap-2 h-11 px-5",
        "!rounded-lg !text-white !font-semibold",
        "!bg-[#ea580c] hover:!bg-[#d64f0b] active:!bg-[#bf460a]",
        "shadow hover:shadow-md active:shadow-sm",
        "focus:outline-none focus:ring-4 focus:ring-orange-500/30",
        "disabled:opacity-60 disabled:cursor-not-allowed",
        className,
      ].join(" ")}
    >
      {children}
    </button>
  );
}

/* ---------- Optional page-only toast (for local error) ---------- */
function Toast({ show, message, onClose }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, x: 100 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 100 }}
          transition={{ duration: 0.25 }}
          className="fixed bottom-6 right-6 z-[9999] relative bg-white rounded-lg shadow-xl border border-neutral-200 px-4 py-3 flex items-center gap-3
                     before:content-[''] before:absolute before:inset-y-0 before:left-0 before:w-1.5 before:bg-red-500 before:rounded-l-lg"
        >
          <X className="h-5 w-5 text-red-600" />
          <span className="text-sm font-medium text-neutral-800">{message}</span>
          <button onClick={onClose} className="ml-1 text-neutral-400 hover:text-neutral-600">
            <X className="h-4 w-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function InsertDetails() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    customerName: "",
    scaleDetails: "",
    phone: "",
    service: "repair",
    complaint: "",
    status: "pending",
    price: "",
    // 🔋 Battery fields
    batteryType: "",    // "4V" | "6V" | "other"
    batteryOther: "",   // text when "other"
    warrantyDate: "",   // YYYY-MM-DD
  });

  const [photos, setPhotos] = useState([]); // File[]
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [pageToastMsg, setPageToastMsg] = useState("");

  const firstRef = useRef(null);
  useEffect(() => {
    firstRef.current?.focus();
  }, []);

  /* ---------------- Helpers ---------------- */
  const stripNonNumeric = (v) => (v || "").toString().replace(/[^\d.]/g, "");
  const formatCurrency = (n) =>
    new Intl.NumberFormat("en-LK", { maximumFractionDigits: 2 }).format(n);
  const todayStr = () => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  /* ---------------- Validation ---------------- */
  const validate = () => {
    const e = {};
    if (!form.customerName.trim())
      e.customerName = "Customer name is required.";
    if (!form.scaleDetails.trim())
      e.scaleDetails = "Scale details are required.";
    if (!/^\+?\d{9,15}$/.test(form.phone.trim()))
      e.phone = "Enter a valid phone (9–15 digits).";
    if (!form.complaint.trim()) e.complaint = "Please describe the complaint.";
    if (form.price && isNaN(Number(stripNonNumeric(form.price))))
      e.price = "Price must be a number.";

    // 🔋 Battery validation when service = battery
    if (form.service === "battery") {
      if (!form.batteryType) e.batteryType = "Select a battery option.";
      if (form.batteryType === "other" && !form.batteryOther.trim()) {
        e.batteryOther = "Enter the battery details.";
      }
      if (!form.warrantyDate) {
        e.warrantyDate = "Select a warranty expiry date.";
      } else {
        const picked = new Date(form.warrantyDate);
        const startOfToday = new Date(todayStr());
        if (picked <= startOfToday) {
          e.warrantyDate = "Warranty date must be in the future.";
        }
      }
    }
    return e;
  };

  const onChange = (key) => (ev) =>
    setForm((f) => ({ ...f, [key]: ev.target.value }));

  const onPriceBlur = () => {
    const raw = stripNonNumeric(form.price);
    if (raw === "") return setForm((f) => ({ ...f, price: "" }));
    const num = Number(raw);
    if (!isNaN(num)) setForm((f) => ({ ...f, price: formatCurrency(num) }));
  };

  /* ---------------- Photos ---------------- */
  const onPickFiles = (files) => {
    const list = Array.from(files || []);
    const filtered = list
      .slice(0, Math.max(0, 6 - photos.length))
      .filter((f) => f.type.startsWith("image/") && f.size <= 6 * 1024 * 1024);
    if (filtered.length) setPhotos((prev) => [...prev, ...filtered]);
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
  useEffect(() => () => previews.forEach((p) => URL.revokeObjectURL(p.url)), [
    previews,
  ]);

  /* ---------------- Submit ---------------- */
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
          price: form.price ? Number(stripNonNumeric(form.price)) : 0,
          // 🔋 include battery fields
          batteryType: form.batteryType,
          batteryOther: form.batteryOther.trim(),
          warrantyDate: form.warrantyDate, // <— NEW
        })
      );
      photos.forEach((f) => body.append("photos", f));

      const res = await fetch(`${API_URL}/api/repairs`, {
        method: "POST",
        credentials: "include",
        body,
      });
      if (!res.ok) throw new Error("Failed");

      navigate("/dashboard", {
        replace: true,
        state: {
          toast: {
            id: Date.now(),
            message: "Details successfully saved",
            kind: "success",
          },
        },
      });
    } catch (err) {
      setErrors((e) => ({ ...e, submit: "Saving failed. Please try again." }));
      setPageToastMsg("Saving failed. Please try again.");
      setTimeout(() => setPageToastMsg(""), 2500);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen relative bg-neutral-50">
      {/* Header */}
      <div className="sticky top-0 z-50 bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 shadow">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-white/90 hover:text-white drop-shadow"
          >
            <ArrowLeft className="h-5 w-5" />
            <span className="hidden sm:inline text-sm font-medium">Back</span>
          </Link>
          <img
            src={logo}
            alt="Primier Enterprises"
            className="h-9 w-auto select-none rounded-xl px-2 py-1 border border-white/50 bg-white/80 backdrop-blur shadow"
            draggable={false}
          />
          <span className="w-16" />
        </div>
      </div>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
        <h1 className="text-center text-2xl sm:text-3xl font-bold tracking-tight text-neutral-900">
          Insert Job Details
        </h1>

        {/* Card */}
        <form
          noValidate
          onSubmit={onSubmit}
          className="relative mt-10 rounded-[28px]
                     bg-gradient-to-br from-orange-50 via-amber-50 to-white
                     shadow-2xl border border-neutral-300/70 p-10 sm:p-14
                     transition-all hover:shadow-[0_8px_30px_rgba(0,0,0,0.12)]
                     before:content-[''] before:absolute before:inset-0 before:rounded-[28px]
                     before:pointer-events-none before:bg-[radial-gradient(60%_60%_at_50%_0%,rgba(249,115,22,0.08),transparent_60%)]"
        >
          {/* Customer & Scale */}
          <SectionTitle>Customer &amp; Scale</SectionTitle>
          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <InputField
              label="Customer name"
              icon={<User2 className="h-4 w-4" />}
              value={form.customerName}
              onChange={onChange("customerName")}
              placeholder="e.g., Kumara Perera"
              error={errors.customerName}
              inputRef={firstRef}
              autoComplete="name"
            />
            <InputField
              label="Phone number"
              icon={<PhoneIcon className="h-4 w-4" />}
              value={form.phone}
              onChange={onChange("phone")}
              placeholder="e.g., 0771234567"
              error={errors.phone}
              inputMode="tel"
              autoComplete="tel"
            />
            <InputField
              className="md:col-span-2"
              label="Scale details"
              icon={<ClipboardList className="h-4 w-4" />}
              value={form.scaleDetails}
              onChange={onChange("scaleDetails")}
              placeholder="Brand / model / serial"
              error={errors.scaleDetails}
            />
            <TextareaField
              className="md:col-span-2"
              label="Complaint"
              icon={<AlignLeft className="h-4 w-4" />}
              value={form.complaint}
              onChange={onChange("complaint")}
              placeholder="Describe the issue…"
              error={errors.complaint}
              rows={4}
              maxLength={500}
            />
          </div>

          {/* Job Details */}
          <SectionTitle className="mt-10">Job Details</SectionTitle>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            <fieldset>
              <legend className="mb-2 text-sm font-medium text-neutral-700">
                Service
              </legend>
              <div className="flex gap-2">
                <Chip
                  active={form.service === "repair"}
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      service: "repair",
                      // reset battery fields when leaving battery
                      batteryType: "",
                      batteryOther: "",
                      warrantyDate: "",
                    }))
                  }
                  icon={<Wrench className="h-4 w-4" />}
                >
                  Repair
                </Chip>
                <Chip
                  active={form.service === "battery"}
                  onClick={() => setForm((f) => ({ ...f, service: "battery" }))}
                  icon={<BatteryCharging className="h-4 w-4" />}
                >
                  Battery
                </Chip>
              </div>
            </fieldset>

            <fieldset className="md:col-span-2">
              <legend className="mb-2 text-sm font-medium text-neutral-700">
                Status
              </legend>
              <div className="inline-grid grid-cols-3 overflow-hidden rounded-xl ring-1 ring-neutral-300">
                <SegButton
                  active={form.status === "pending"}
                  onClick={() => setForm((f) => ({ ...f, status: "pending" }))}
                  color="yellow"
                  icon={<Clock className="h-4 w-4" />}
                >
                  Pending
                </SegButton>
                <SegButton
                  active={form.status === "delivered"}
                  onClick={() =>
                    setForm((f) => ({ ...f, status: "delivered" }))
                  }
                  color="green"
                  icon={<Truck className="h-4 w-4" />}
                >
                  Delivered
                </SegButton>
                <SegButton
                  active={form.status === "finished"}
                  onClick={() =>
                    setForm((f) => ({ ...f, status: "finished" }))
                  }
                  color="red"
                  icon={<CheckCircle2 className="h-4 w-4" />}
                >
                  Finished
                </SegButton>
              </div>
            </fieldset>
          </div>

          {/* 🔋 Battery Options (chip-styled) */}
          {form.service === "battery" && (
            <div className="mt-6 space-y-6">
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-neutral-700">
                  Battery Type
                </legend>

                <div className="flex flex-wrap gap-2">
                  <Chip
                    active={form.batteryType === "4V"}
                    onClick={() =>
                      setForm((f) => ({ ...f, batteryType: "4V", batteryOther: "" }))
                    }
                    icon={<Battery className="h-4 w-4" />}
                  >
                    4V
                  </Chip>

                  <Chip
                    active={form.batteryType === "6V"}
                    onClick={() =>
                      setForm((f) => ({ ...f, batteryType: "6V", batteryOther: "" }))
                    }
                    icon={<Battery className="h-4 w-4" />}
                  >
                    6V
                  </Chip>

                  <Chip
                    active={form.batteryType === "other"}
                    onClick={() =>
                      setForm((f) => ({ ...f, batteryType: "other" }))
                    }
                    icon={<BatteryCharging className="h-4 w-4" />}
                  >
                    Other
                  </Chip>
                </div>

                {errors.batteryType && (
                  <p className="mt-1 text-xs text-red-600">{errors.batteryType}</p>
                )}

                {form.batteryType === "other" && (
                  <div className="mt-3 max-w-md">
                    <InputField
                      label="Battery details"
                      icon={<BatteryCharging className="h-4 w-4" />}
                      value={form.batteryOther}
                      onChange={onChange("batteryOther")}
                      placeholder="e.g., 12V Li-ion / custom size"
                      error={errors.batteryOther}
                    />
                  </div>
                )}
              </fieldset>

              {/* Warranty with calendar */}
              <fieldset>
                <legend className="mb-2 text-sm font-medium text-neutral-700">
                  Warranty Expiry
                </legend>
                <div className="relative max-w-md">
                  <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                    <CalendarIcon className="h-4 w-4" />
                  </div>
                  <input
                    type="date"
                    // ⬇️ disallow today and past dates
                    min={(() => {
                      const d = new Date();
                      d.setDate(d.getDate() + 1); // tomorrow
                      return d.toISOString().split("T")[0];
                    })()}
                    value={form.warrantyDate}
                    onChange={onChange("warrantyDate")}
                    className={`h-11 w-full rounded-lg border bg-white ps-9 pe-3 text-sm outline-none
                      transition-all duration-200
                      ${
                        errors.warrantyDate
                          ? "border-red-400 focus:ring-red-200"
                          : "border-neutral-300 focus:ring-orange-500/20"
                      }
                      focus:ring-4 hover:shadow-md`}
                  />
                </div>
                {errors.warrantyDate && (
                  <p className="mt-1 text-xs text-red-600">{errors.warrantyDate}</p>
                )}
              </fieldset>

            </div>
          )}

          {/* Price */}
          <div className="mt-6 max-w-sm">
            <InputField
              label="Price (LKR)"
              icon={<BadgeDollarSign className="h-4 w-4" />}
              value={form.price}
              onChange={onChange("price")}
              onBlur={onPriceBlur}
              placeholder="e.g., 2,000"
              error={errors.price}
              inputMode="decimal"
            />
          </div>

          {/* Photos */}
          <SectionTitle className="mt-10">Scale Photos</SectionTitle>
          <PhotoDropzone
            onFiles={onPickFiles}
            dragActive={dragActive}
            setDragActive={setDragActive}
            count={photos.length}
          />
          {previews.length > 0 && (
            <ul className="mt-6 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {previews.map((p, i) => (
                <li key={i} className="relative group">
                  <img
                    src={p.url}
                    alt={p.name}
                    className="h-36 w-full rounded-xl object-cover ring-1 ring-neutral-200 shadow transition-transform duration-150 group-hover:scale-[1.01]"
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

          {errors.submit && (
            <p className="mt-6 text-sm text-red-600">{errors.submit}</p>
          )}

          {/* Footer buttons */}
          <div className="mt-10 flex justify-end gap-3">
            <Link
              to="/dashboard"
              className="rounded-lg border px-6 py-3 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
            >
              Cancel
            </Link>
            <PrimaryButton type="submit" disabled={submitting}>
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {submitting ? "Saving…" : "Save"}
            </PrimaryButton>
          </div>
        </form>
      </main>

      {/* Page error toast (rare) */}
      <Toast
        show={!!pageToastMsg}
        message={pageToastMsg}
        onClose={() => setPageToastMsg("")}
      />
    </div>
  );
}

/* ---------- Shared UI Pieces ---------- */
function SectionTitle({ children, className = "" }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="h-px flex-1 bg-neutral-200/70" />
      <h2 className="text-sm font-semibold text-neutral-700">{children}</h2>
      <div className="h-px flex-1 bg-neutral-200/70" />
    </div>
  );
}

function InputField({ label, icon, error, className = "", inputRef, ...props }) {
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
          className={`h-11 w-full rounded-lg border bg-white ps-9 pe-3 text-sm outline-none
            transition-all duration-200
            ${error ? "border-red-400 focus:ring-red-200" : "border-neutral-300 focus:ring-orange-500/20"}
            focus:ring-4 hover:shadow-md`}
        />
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function TextareaField({ label, icon, error, className = "", rows = 4, ...props }) {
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
          className={`w-full rounded-lg border bg-white ps-9 pe-3 py-2 text-sm outline-none
            transition-all duration-200
            ${error ? "border-red-400 focus:ring-red-200" : "border-neutral-300 focus:ring-orange-500/20"}
            focus:ring-4 hover:shadow-md`}
        />
      </div>
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

function Chip({ active, onClick, children, icon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition
      ${active ? "bg-orange-600 text-white border-orange-600 shadow" : "bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50 hover:shadow-sm"}`}
    >
      {icon}
      {children}
    </button>
  );
}

function SegButton({ active, onClick, children, icon, color }) {
  const map = {
    yellow: active
      ? "bg-yellow-500 text-white"
      : "hover:bg-yellow-50 text-yellow-800",
    green: active
      ? "bg-green-600 text-white"
      : "hover:bg-green-50 text-green-800",
    red: active
      ? "bg-rose-600 text-white"
      : "hover:bg-rose-50 text-rose-800",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors ${map[color]}`}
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
      className={`relative rounded-2xl border-2 border-dashed p-10 text-center transition-all
                  bg-gradient-to-br from-orange-50/70 to-amber-50/70
                  ${dragActive ? "border-orange-500 shadow-md scale-[1.005]" : "border-orange-300 hover:shadow-lg hover:scale-[1.01]"}`}
    >
      <UploadCloud className="mx-auto h-8 w-8 text-orange-600" />
      <p className="mt-2 text-sm text-neutral-700">Insert Scale Photos</p>
      <p className="text-xs text-neutral-500">Drag & drop or click to upload (max 6)</p>

      <PrimaryButton type="button" onClick={() => inputRef.current?.click()} className="mt-4">
        <Plus className="h-4 w-4" />
        Add photos
      </PrimaryButton>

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

// src/pages/login.jsx
import React, { useState } from "react";
import { Eye, EyeOff, Mail, Lock, ArrowRight } from "lucide-react";
import logo from "../assets/logo2.png";
const API_URL = import.meta.env.VITE_API_URL;

export default function LoginCard() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!email || !pass) return setErr("Please enter email and password.");
    setErr("");

    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email, password: pass }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setErr(data?.error || "Login failed");
        return;
      }

      window.location.href = "/dashboard";
    } catch (e) {
      console.error(e);
      setErr("Network error. Please try again.");
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-[linear-gradient(180deg,#f6f6f6,rgba(255,255,255,0.8))]">
      {/* ambient blobs */}
      <div className="pointer-events-none absolute -top-40 -left-32 h-[28rem] w-[28rem] rounded-full bg-orange-300/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-40 -right-32 h-[26rem] w-[26rem] rounded-full bg-amber-400/25 blur-3xl" />

      {/* center the card */}
      <div className="relative z-10 grid min-h-screen place-items-center px-4">
        <div className="w-full max-w-5xl">
          <div className="grid overflow-hidden rounded-[36px] bg-white/70 backdrop-blur-xl ring-1 ring-black/5 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.3)] md:grid-cols-2">
            {/* Left – form */}
            <div className="relative p-8 sm:p-12 md:p-14">
              {/* subtle top highlight */}
              <div className="pointer-events-none absolute inset-x-0 -top-14 mx-auto h-28 w-[85%] rounded-full bg-white/30 blur-2xl" />
              <h1 className="mb-2 text-4xl font-extrabold tracking-tight text-neutral-900">
                Login
              </h1>
              <p className="mb-8 text-sm text-neutral-500">
                Welcome back! Please enter your details.
              </p>

              <form className="space-y-5" onSubmit={submit}>
                {/* Email */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-neutral-700">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-neutral-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full h-12 rounded-2xl bg-neutral-100/90 px-12 text-[15px] text-neutral-900 placeholder:text-neutral-400 outline-none ring-1 ring-transparent focus:ring-2 focus:ring-orange-400 transition"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-neutral-700">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-neutral-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={pass}
                      onChange={(e) => setPass(e.target.value)}
                      placeholder="••••••••"
                      className="w-full h-12 rounded-2xl bg-neutral-100/90 px-12 pr-12 text-[15px] text-neutral-900 placeholder:text-neutral-400 outline-none ring-1 ring-transparent focus:ring-2 focus:ring-orange-400 transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-2 hover:bg-black/5 transition"
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                    >
                      {showPassword ? (
                        <EyeOff className="h-5 w-5 text-neutral-600" />
                      ) : (
                        <Eye className="h-5 w-5 text-neutral-600" />
                      )}
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between text-sm">
                    <label className="inline-flex items-center gap-2 text-neutral-600">
                      <input
                        type="checkbox"
                        className="size-4 rounded-md accent-orange-500"
                      />
                      Remember me
                    </label>
                  </div>
                </div>

                {/* Error */}
                {err && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
                    {err}
                  </div>
                )}

                {/* CTA */}
                <div className="pt-1">
                  <button
                    type="submit"
                    className="group inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-gradient-to-tr from-orange-500 to-amber-500 px-10 font-semibold text-white shadow-[0_12px_30px_-12px_rgba(245,117,33,0.85)] transition hover:shadow-[0_16px_45px_-10px_rgba(245,117,33,0.95)] focus:outline-none focus-visible:ring-4 focus-visible:ring-orange-500/30"
                  >
                    Sign in
                    <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </div>

                <p className="text-xs text-neutral-500">
                  By continuing you agree to our Terms &amp; Privacy Policy.
                </p>
              </form>
            </div>

            {/* Right – brand panel with curved wave */}
            <div className="relative overflow-hidden bg-gradient-to-br from-orange-500 to-amber-500">
              {/* white stripe */}
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-40 sm:h-48 bg-white/95 flex items-center justify-center px-6 shadow-inner">
                <img
                  src={logo}
                  alt="Primier ENTERPRISES"
                  className="max-h-24 sm:max-h-28 object-contain drop-shadow-sm"
                />
              </div>

              {/* decorative arcs */}
              <div className="pointer-events-none absolute -right-24 -top-24 size-48 rounded-full border-8 border-white/25" />
              <div className="pointer-events-none absolute -right-8 top-14 size-28 rounded-full border-8 border-white/25" />

              {/* animated wave curve at top */}
              <svg
                className="absolute -top-1 left-0 w-full"
                viewBox="0 0 1200 80"
                preserveAspectRatio="none"
              >
                <path
                  d="M0,40 C200,0 400,80 600,40 C800,0 1000,80 1200,40 L1200,0 L0,0 Z"
                  className="fill-white/15 animate-[pulse_6s_ease-in-out_infinite]"
                />
              </svg>

              {/* keep corner rounding */}
              <div className="hidden md:block h-full rounded-[36px]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

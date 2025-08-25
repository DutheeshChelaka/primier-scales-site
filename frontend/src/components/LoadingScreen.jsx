import React from "react";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import logo from "../assets/logo__.png";

export default function LoadingScreen() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-white text-gray-900">
      {/* Animated background blobs */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -top-32 -left-24 h-[28rem] w-[28rem] rounded-full bg-blue-200/60 blur-3xl animate-[spin_30s_linear_infinite]" />
        <div className="absolute -bottom-32 -right-20 h-[26rem] w-[26rem] rounded-full bg-orange-200/60 blur-3xl animate-[spin_45s_linear_infinite_reverse]" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 h-[22rem] w-[22rem] rounded-full bg-indigo-100/60 blur-3xl animate-[pulseGlow_6s_ease-in-out_infinite]" />
      </div>

      {/* Center card */}
      <main className="relative z-10 mx-auto flex min-h-screen max-w-4xl items-center justify-center px-6">
        <section
          className={[
            "w-full rounded-3xl bg-white/80 backdrop-blur-md",
            "shadow-[0_40px_80px_-20px_rgba(0,0,0,0.2)] ring-1 ring-black/5",
            "p-8 md:p-12 text-center",
            "motion-safe:animate-fadeUp",
          ].join(" ")}
        >
          {/* Logo with soft glow */}
          <div className="relative inline-block">
            <img
              src={logo}
              alt="Primier Enterprises"
              className="mx-auto w-80 md:w-[34rem] h-auto drop-shadow-sm"
            />
            <span className="pointer-events-none absolute inset-0 -z-10 mx-auto block h-[70%] w-[70%] translate-y-4 rounded-full bg-gradient-to-t from-blue-200/50 to-transparent blur-2xl" />
          </div>

          {/* Tagline */}
          <p className="mt-4 text-sm md:text-base text-gray-600">
            Preparing your experience…
          </p>

          {/* Lottie loader + halo */}
          <div className="relative mx-auto mt-5 flex w-fit items-center justify-center">
            <span className="absolute -inset-6 rounded-full bg-gradient-to-tr from-blue-500/10 to-orange-500/10 blur-2xl" />
            <DotLottieReact
              src="https://lottie.host/66f61c1f-3d39-457a-b34e-41bc8eab1999/icwAp5LgnZ.lottie"
              loop
              autoplay
              className="w-36 h-36 md:w-44 md:h-44"
              aria-label="Loading animation"
            />
          </div>

          {/* Subtle helper text */}
          <div className="mt-6 text-xs text-gray-400">
            Optimizing assets • Connecting to services • Securing session
          </div>
        </section>
      </main>

      {/* Footer mini copyright */}
      <footer className="relative z-10 pb-6 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} Primier Enterprises
      </footer>
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from "react";
import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import logo from "../assets/logo__.png";

export default function LoadingScreen({ duration = 2200, onComplete }) {
  const [progress, setProgress] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const raf = useRef(null);
  const start = useRef(null);

  const tips = useMemo(
    () => [
      "Optimizing assets…",
      "Connecting to services…",
      "Securing session…",
      "Preparing your experience…",
    ],
    []
  );

  // Smooth progress animation
  useEffect(() => {
    const step = (ts) => {
      if (!start.current) start.current = ts;
      const elapsed = ts - start.current;
      const pct = Math.min(1, elapsed / duration);
      setProgress(Math.floor(pct * 100));
      if (pct < 1) {
        raf.current = requestAnimationFrame(step);
      } else {
        onComplete?.();
      }
    };
    raf.current = requestAnimationFrame(step);
    return () => raf.current && cancelAnimationFrame(raf.current);
  }, [duration, onComplete]);

  // Rotate helper tips
  useEffect(() => {
    const id = setInterval(() => {
      setTipIndex((i) => (i + 1) % tips.length);
    }, 1200);
    return () => clearInterval(id);
  }, [tips.length]);

  return (
    <div
      className={[
        "relative min-h-screen overflow-hidden text-gray-900",
        "bg-[radial-gradient(1200px_600px_at_70%_-10%,#fff,transparent)]",
        "bg-gradient-to-b from-orange-50 via-white to-amber-50",
      ].join(" ")}
    >
      {/* Animated background blobs */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-28 -left-24 h-[26rem] w-[26rem] rounded-full bg-orange-400/25 blur-3xl animate-[spin_28s_linear_infinite]" />
        <div className="absolute -bottom-32 -right-20 h-[24rem] w-[24rem] rounded-full bg-amber-400/25 blur-3xl animate-[spin_40s_linear_infinite_reverse]" />
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 h-[22rem] w-[22rem] rounded-full bg-orange-200/40 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(1200px_500px_at_50%_120%,rgba(0,0,0,0.06),transparent)]" />
      </div>

      {/* Center card */}
      <main className="relative z-10 mx-auto flex min-h-screen max-w-5xl items-center justify-center px-6">
        <section
          className={[
            "w-full rounded-3xl bg-white/60 backdrop-blur-xl",
            "ring-1 ring-white/40 shadow-[0_30px_80px_-20px_rgba(16,24,40,0.25)]",
            "p-8 md:p-12 text-center",
            "relative before:absolute before:inset-0 before:-z-10 before:rounded-[1.5rem]",
            "before:bg-[conic-gradient(at_20%_20%,rgba(255,140,0,0.18),transparent_25%,rgba(255,191,0,0.18)_50%,transparent_75%)]",
            "before:blur-xl",
          ].join(" ")}
        >
          {/* Logo */}
          <div className="relative inline-block">
            <img
              src={logo}
              alt="Primier Enterprises"
              className="mx-auto w-72 md:w-[30rem] h-auto drop-shadow-sm"
            />
            <span className="pointer-events-none absolute inset-0 -z-10 mx-auto block h-[68%] w-[68%] translate-y-3 rounded-full bg-gradient-to-t from-orange-300/50 to-transparent blur-2xl" />
          </div>

          {/* Loader */}
          <div className="relative mx-auto mt-6 flex w-fit items-center justify-center">
            <span className="absolute -inset-7 rounded-full bg-gradient-to-tr from-orange-500/15 to-amber-500/15 blur-2xl" />
            <DotLottieReact
              src="https://lottie.host/66f61c1f-3d39-457a-b34e-41bc8eab1999/icwAp5LgnZ.lottie"
              loop
              autoplay
              className="w-28 h-28 md:w-36 md:h-36"
              aria-label="Loading animation"
            />
          </div>

          {/* Progress bar */}
          <div className="mx-auto mt-6 w-full max-w-md">
            <div className="h-2.5 w-full rounded-full bg-neutral-200/80 backdrop-blur-sm ring-1 ring-white/40">
              <div
                className={[
                  "h-2.5 rounded-full transition-[width] duration-150",
                  "bg-[length:22px_22px] animate-[progressMove_1.2s_linear_infinite]",
                  "bg-gradient-to-r from-orange-500 to-amber-500",
                ].join(" ")}
                style={{
                  width: `${progress}%`,
                  backgroundImage:
                    "repeating-linear-gradient(45deg, rgba(255,255,255,.25) 0 8px, transparent 8px 16px)",
                }}
              />
            </div>
            <div className="mt-2 text-xs font-medium tracking-wide text-neutral-500">
              {progress}%
            </div>
          </div>

          {/* Rotating tip */}
          <p className="mt-4 text-sm md:text-base text-neutral-600 min-h-[1.5rem]">
            {tips[tipIndex]}
          </p>

          {/* Optional mini text */}
          <div className="mt-4 text-[11px] text-neutral-400">
            Please wait while we warm up the app.
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 pb-6 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} Primier Enterprises
      </footer>

      {/* keyframes for progress stripes */}
      <style>{`
        @keyframes progressMove {
          0% { background-position: 0 0; }
          100% { background-position: 22px 0; }
        }
      `}</style>
    </div>
  );
}

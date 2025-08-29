// src/App.jsx
import React, { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";

import LoadingScreen from "./components/LoadingScreen";
import LoginCard from "./pages/login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import InsertDetails from "./pages/InsertDetails";
import PendingRepairs from "./pages/repairs/PendingRepairs.jsx";
import DeliveredRepairs from "./pages/repairs/DeliveredRepairs.jsx";
import FinishedRepairs from "./pages/repairs/FinishedRepairs.jsx";
import BatteryRepairs from "./pages/repairs/BatteryRepairs.jsx";
import FindCustomer from "./pages/customers/FindCustomer.jsx";
import JobDetails from "./pages/repairs/JobDetails.jsx";
import EditRepair from "./pages/repairs/EditRepair.jsx"; // NEW

const API_URL = import.meta.env.VITE_API_URL;

/* -------------- Auth wrappers -------------- */

function Protected({ children }) {
  const [state, setState] = useState({ loading: true, ok: false });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/auth/me`, {
          credentials: "include",
        });
        const data = await res.json();
        if (!alive) return;
        setState({ loading: false, ok: !!data?.user });
      } catch {
        if (!alive) return;
        setState({ loading: false, ok: false });
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (state.loading) return null; // or a small inline spinner
  return state.ok ? children : <Navigate to="/login" replace />;
}

// Redirects away from /login if already signed in
function LoginPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/auth/me`, {
          credentials: "include",
        });
        const data = await res.json();
        if (!alive) return;
        if (data?.user) return navigate("/dashboard", { replace: true });
      } finally {
        if (alive) setChecking(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [navigate]);

  if (checking) return null;
  return <LoginCard />;
}

/* -------------- Optional splash (once per tab) -------------- */

function SplashOnce({ children, ms = 1500 }) {
  const [show, setShow] = useState(
    () => sessionStorage.getItem("seenSplash") !== "1"
  );

  useEffect(() => {
    if (!show) return;
    const t = setTimeout(() => {
      sessionStorage.setItem("seenSplash", "1");
      setShow(false);
    }, ms);
    return () => clearTimeout(t);
  }, [show, ms]);

  return show ? <LoadingScreen /> : children;
}

/* -------------- App Routes -------------- */

export default function App() {
  return (
    <BrowserRouter>
      <AnimatedRoutes />
    </BrowserRouter>
  );
}

// Animated Routes wrapper
function AnimatedRoutes() {
  const location = useLocation();

  return (
    <>
      {/* Page transitions */}
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3, ease: "easeInOut" }}
          className="min-h-screen bg-gray-50"
        >
          <Routes location={location}>
            {/* Root: splash (once) → protected dashboard */}
            <Route
              path="/"
              element={
                <SplashOnce ms={1500}>
                  <Protected>
                    <Dashboard />
                  </Protected>
                </SplashOnce>
              }
            />

            {/* Auth */}
            <Route path="/login" element={<LoginPage />} />

            {/* Main dashboard */}
            <Route
              path="/dashboard"
              element={
                <Protected>
                  <Dashboard />
                </Protected>
              }
            />

            {/* Repairs */}
            <Route
              path="/repairs/new"
              element={
                <Protected>
                  <InsertDetails />
                </Protected>
              }
            />
            <Route
              path="/repairs/pending"
              element={
                <Protected>
                  <PendingRepairs />
                </Protected>
              }
            />
            <Route
              path="/repairs/delivered"
              element={
                <Protected>
                  <DeliveredRepairs />
                </Protected>
              }
            />
            <Route
              path="/repairs/finished"
              element={
                <Protected>
                  <FinishedRepairs />
                </Protected>
              }
            />

            {/* Job Details */}
            <Route
              path="/repairs/:jobId"
              element={
                <Protected>
                  <JobDetails />
                </Protected>
              }
            />

            {/* Edit Repair (NEW) */}
            <Route
              path="/repairs/:jobId/edit"
              element={
                <Protected>
                  <EditRepair />
                </Protected>
              }
            />

            {/* Battery */}
            <Route
              path="/battery"
              element={
                <Protected>
                  <BatteryRepairs />
                </Protected>
              }
            />

            {/* Customers */}
            <Route
              path="/customers/find"
              element={
                <Protected>
                  <FindCustomer />
                </Protected>
              }
            />

            {/* Catch-all to dashboard (protected) */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </>
  );
}

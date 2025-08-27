// src/App.jsx
import React, { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
  Link,
} from "react-router-dom";
import LoadingScreen from "./components/LoadingScreen";
import LoginCard from "./pages/login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import InsertDetails from "./pages/InsertDetails";
import PendingRepairs from "./pages/repairs/PendingRepairs.jsx";
import DeliveredRepairs from "./pages/repairs/DeliveredRepairs.jsx";
import FinishedRepairs from "./pages/repairs/FinishedRepairs.jsx";
import BatteryRepairs from "./pages/repairs/BatteryRepairs.jsx";
import FindCustomer from "./pages/customers/FindCustomer.jsx";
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

/* -------------- Placeholder Pending page -------------- */
/* Replace with your real list when ready */
function RepairsPending() {
  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-xl font-semibold">Pending Repairs</h1>
        <Link
          to="/repairs/new"
          className="rounded-lg bg-orange-600 text-white px-4 py-2 font-medium hover:bg-orange-700"
        >
          + New
        </Link>
      </div>
      <p className="text-neutral-600">
        TODO: fetch and list pending repairs here.
      </p>
    </div>
  );
}

/* -------------- App Routes -------------- */

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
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
        <Route
          path="/battery"
          element={
            <Protected>
              <BatteryRepairs />
            </Protected>
          }
        />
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
    </BrowserRouter>
  );
}

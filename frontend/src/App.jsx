// src/App.jsx
import React, { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useNavigate,
} from "react-router-dom";
import LoadingScreen from "./components/LoadingScreen";
import LoginCard from "./pages/login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import InsertDetails from "./pages/InsertDetails"; // <-- the file we built

const API_URL = import.meta.env.VITE_API_URL;

function Protected({ children }) {
  const [state, setState] = useState({ loading: true, ok: false });

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/auth/me`, {
          credentials: "include",
        });
        const data = await res.json();
        setState({ loading: false, ok: !!data?.user });
      } catch {
        setState({ loading: false, ok: false });
      }
    })();
  }, []);

  if (state.loading) return null; // or <LoadingScreen />
  return state.ok ? children : <Navigate to="/login" replace />;
}

// wraps your existing login to redirect if already logged-in
function LoginPage() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/api/auth/me`, {
          credentials: "include",
        });
        const data = await res.json();
        if (data?.user) return navigate("/dashboard", { replace: true });
      } finally {
        setChecking(false);
      }
    })();
  }, [navigate]);

  if (checking) return null;
  return <LoginCard />;
}

// optional splash on first load (5s)
function SplashThen({ children }) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 5000);
    return () => clearTimeout(t);
  }, []);
  return loading ? <LoadingScreen /> : children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* default route -> splash -> protected dashboard */}
        <Route
          path="/"
          element={
            <SplashThen>
              <Protected>
                <Dashboard />
              </Protected>
            </SplashThen>
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/dashboard"
          element={
            <Protected>
              <Dashboard />
            </Protected>
          }
        />
        {/* fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/repairs/new" element={<InsertDetails />} />
      </Routes>
    </BrowserRouter>
  );
}

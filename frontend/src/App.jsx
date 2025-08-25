import React, { useState, useEffect } from "react";
import LoadingScreen from "./components/LoadingScreen"; // your existing loading component
import LoginCard from "../src/pages/login"; // the login UI I gave you

export default function App() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Show loading screen for 2 seconds, then switch
    const timer = setTimeout(() => setLoading(false), 5000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="min-h-screen w-full">
      {loading ? <LoadingScreen /> : <LoginCard />}
    </div>
  );
}

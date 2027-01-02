import React, { useEffect, useRef } from "react";
import "./App.css";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import HomePage from "./pages/HomePage";
import LandingPage from "./pages/LandingPage";
import ComingSoonPage from "./pages/ComingSoonPage";
import AuthPage from "./pages/AuthPage";
import CreditsPage from "./pages/CreditsPage";
import AdminPage from "./pages/AdminPage";
import { useCourseStore } from "./store/courseStore";
import { useAuthStore } from "./store/authStore";

const COMING_SOON =
  String(import.meta.env.VITE_COMING_SOON || "").trim().toLowerCase() === "true";

function RequireAuth({ children }) {
  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.initialized);
  const location = useLocation();

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-off)]">
        <Loader2 size={24} className="animate-spin text-[var(--color-brand)]" />
      </div>
    );
  }

  if (!user) {
    if (COMING_SOON) {
      return <Navigate to="/" replace />;
    }
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  return children;
}

function BypassRoute() {
  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.initialized);

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-off)]">
        <Loader2 size={24} className="animate-spin text-[var(--color-brand)]" />
      </div>
    );
  }

  if (user) {
    return <Navigate to="/home" replace />;
  }

  if (!COMING_SOON) {
    return <Navigate to="/auth" replace />;
  }

  return <AuthPage defaultDestination="/home" isPreviewBypass />;
}

function RootRoute() {
  const user = useAuthStore((state) => state.user);
  if (COMING_SOON && !user) {
    return <ComingSoonPage />;
  }
  return <LandingPage />;
}

function App() {
  const courses = useCourseStore((state) => state.courses);
  const user = useAuthStore((state) => state.user);
  const initialized = useAuthStore((state) => state.initialized);
  const fetchMe = useAuthStore((state) => state.fetchMe);
  const navigate = useNavigate();
  const location = useLocation();

  const hasFetched = useRef(false);
  const hasAutoRedirected = useRef(false);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;
    fetchMe();
  }, [fetchMe]);

  useEffect(() => {
    if (!initialized || hasAutoRedirected.current) return;
    hasAutoRedirected.current = true;

    if (location.state?.skipRedirect) return;

    if (user && location.pathname === "/" && courses.length > 0) {
      navigate("/home", { replace: true });
    }
  }, [initialized, user, courses.length, navigate, location.state, location.pathname]);

  return (
    <>
      <Routes>
        <Route
          path="/home"
          element={
            <RequireAuth>
              <HomePage />
            </RequireAuth>
          }
        />
        <Route
          path="/credits"
          element={
            <RequireAuth>
              <CreditsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/auth"
          element={COMING_SOON && !user ? <Navigate to="/" replace /> : <AuthPage />}
        />
        <Route path="/bypass" element={<BypassRoute />} />
        <Route
          path="/admin"
          element={
            <RequireAuth>
              <AdminPage />
            </RequireAuth>
          }
        />
        <Route path="/" element={<RootRoute />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;

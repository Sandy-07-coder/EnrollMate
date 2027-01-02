import React, { useEffect, useRef } from "react";
import "./App.css";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import HomePage from "./pages/HomePage";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import CreditsPage from "./pages/CreditsPage";
import AdminPage from "./pages/AdminPage";
import { useCourseStore } from "./store/courseStore";
import { useAuthStore } from "./store/authStore";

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
    return <Navigate to="/auth" replace state={{ from: location.pathname }} />;
  }

  return children;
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
        <Route path="/auth" element={<AuthPage />} />
        <Route
          path="/admin"
          element={
            <RequireAuth>
              <AdminPage />
            </RequireAuth>
          }
        />
        <Route path="/" element={<LandingPage />} />
      </Routes>
    </>
  );
}

export default App;

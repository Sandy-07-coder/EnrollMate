import React, { useEffect, useRef } from "react";
import "./App.css";
import { Routes, Route, useNavigate, useLocation } from "react-router-dom";
import HomePage from "./pages/HomePage";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import VerifyEmailPage from "./pages/VerifyEmailPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import CreditsPage from "./pages/CreditsPage";
import AdminPage from "./pages/AdminPage";
import { useCourseStore } from "./store/courseStore";
import { useAuthStore } from "./store/authStore";

function App() {
  const courses = useCourseStore(state => state.courses);
  const fetchMe = useAuthStore(state => state.fetchMe);
  const navigate = useNavigate();
  const location = useLocation();

  const hasInitialized = useRef(false);

  useEffect(() => {
    if (hasInitialized.current) return;
    hasInitialized.current = true;

    // Non-blocking session check so guests never wait on backend cold start
    fetchMe();

    if (location.state?.skipRedirect) return;

    if (location.pathname === "/" && courses.length > 0) {
      navigate('/home', { replace: true });
    }
  }, [courses, navigate, location.state, location.pathname, fetchMe]);

  return (
    <>
      <Routes>
        <Route path="/home" element={<HomePage />} />
        <Route path="/credits" element={<CreditsPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="/" element={<LandingPage />} />
      </Routes>
    </>
  );
}

export default App;

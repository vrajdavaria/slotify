import React, { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import LoginPage from "./pages/Loginpage";
import DashboardPage from "./pages/DashboardPage";
import SlotsPage from "./pages/SlotsPage";
import CreateSlotsPage from "./pages/CreateSlotsPage";
import MyBookingsPage from "./pages/MyBookingsPage";
import HomePage from "./pages/HomePage";
import ResourcesPage from "./pages/ResourcesPage";
import LiveClassPage from "./pages/LiveClassPage";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import FeaturesPage from "./pages/FeaturesPage";
import FaqPage from "./pages/FaqPage";
import Loader from "./components/Loader";
import ProtectedRoute from "./components/ProtectedRoute";
import api from "./services/api";
import { getToken, isAuthenticated } from "./services/session";

function RootRoute() {
  return isAuthenticated() ? <Navigate to="/dashboard" replace /> : <LoginPage />;
}

function App() {
  const [loading, setLoading] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 4500);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const validateSession = async () => {
      const token = getToken();

      if (!token) {
        setSessionReady(true);
        return;
      }

      // Local demo sessions are intentionally non-JWT and should remain usable.
      if (token.startsWith("local-")) {
        setSessionReady(true);
        return;
      }

      try {
        await api.get("/api/auth/me");
      } catch (error) {
        // Keep session state; route-level calls can recover and retry.
      } finally {
        setSessionReady(true);
      }
    };

    validateSession();
  }, []);

  if (loading || !sessionReady) {
    return <Loader variant="startup" />;
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<RootRoute />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/slots"
          element={
            <ProtectedRoute>
              <SlotsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/create-slots"
          element={
            <ProtectedRoute>
              <CreateSlotsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-bookings"
          element={
            <ProtectedRoute>
              <MyBookingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/resources"
          element={
            <ProtectedRoute>
              <ResourcesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/live-class/:roomId"
          element={
            <ProtectedRoute>
              <LiveClassPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;

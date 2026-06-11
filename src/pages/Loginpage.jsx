import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import { DEMO_ACCOUNTS } from "../services/demoAccounts";
import { isAuthenticated, saveSession } from "../services/session";
import Loader from "../components/Loader";
import SiteFooter from "../components/SiteFooter";

const highlights = [
  "Faculty + student login",
  "Live session control",
  "Role-based access",
  "Secure password auth",
  "Fast booking flow",
];

const landingStats = [
  {
    label: "Roles Supported",
    value: "3",
    tone: "lime",
  },
  {
    label: "Live Booking Flow",
    value: "100%",
    tone: "orange",
  },
  {
    label: "Demo Accounts",
    value: "3",
    tone: "cyan",
  },
];

const landingShowcase = [
  {
    label: "Login Flow",
    title: "Direct role access",
    copy: "Faculty, student, and admin users enter Slotify with simple email-password sign in and demo shortcuts.",
    symbol: "01",
    accent: "showcase-card-accent-1",
  },
  {
    label: "Meet Sessions",
    title: "Live class control",
    copy: "Faculty can start the room and students join the same live meeting from the booking flow.",
    symbol: "02",
    accent: "showcase-card-accent-2",
  },
  {
    label: "Bookings",
    title: "Slot-first scheduling",
    copy: "Availability, bookings, and upcoming sessions stay organized around one clean scheduling timeline.",
    symbol: "03",
    accent: "showcase-card-accent-3",
  },
  {
    label: "Support",
    title: "No OTP, no friction",
    copy: "The experience stays lightweight with direct login, real Meet links, and no extra setup prompts.",
    symbol: "04",
    accent: "showcase-card-accent-4",
  },
];

const initialForm = {
  email: "",
  password: "",
  role: "STUDENT",
};

const getNextPath = () => "/dashboard";
const demoRoles = ["ADMIN", "FACULTY", "STUDENT"];
const LOGIN_SPLASH_DURATION = 4500;
const LOGIN_MIN_VISIBLE_DURATION = 1800;

const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

function LoginPage() {
  const navigate = useNavigate();
  const authenticated = isAuthenticated();
  const [form, setForm] = useState(initialForm);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);

  useEffect(() => {
    if (loginOpen) {
      setForm(initialForm);
      setError("");
      setMessage("");
    }
  }, [loginOpen]);

  useEffect(() => {
    if (!loginOpen && !loading) {
      return undefined;
    }

    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
    };
  }, [loginOpen, loading]);

  useEffect(() => {
    const nodes = document.querySelectorAll(".reveal-on-scroll");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [authenticated, loginOpen]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    const startedAt = Date.now();
    let nextRoute = "";

    try {
      const response = await api.post("/api/auth/login", {
        email: form.email,
        password: form.password,
        role: form.role,
      });
      saveSession(response.data);
      nextRoute = getNextPath();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to sign in. Please check your email and password.");
    } finally {
      const elapsed = Date.now() - startedAt;
      const requiredDuration = nextRoute ? LOGIN_SPLASH_DURATION : LOGIN_MIN_VISIBLE_DURATION;
      if (elapsed < requiredDuration) {
        await wait(requiredDuration - elapsed);
      }
      setLoading(false);
      if (nextRoute) {
        navigate(nextRoute);
      }
    }
  };

  const handleDemoLogin = async (role) => {
    setLoading(true);
    setError("");
    setMessage("");
    const startedAt = Date.now();
    let nextRoute = "";

    try {
      const creds = DEMO_ACCOUNTS[role];
      if (!creds) {
        throw new Error("Demo credentials are not configured.");
      }

      const response = await api.post("/api/auth/login", {
        email: creds.email,
        password: creds.password,
        role,
      });

      saveSession(response.data);
      nextRoute = getNextPath();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || "Unable to sign in with demo account.");
    } finally {
      const elapsed = Date.now() - startedAt;
      const requiredDuration = nextRoute ? LOGIN_SPLASH_DURATION : LOGIN_MIN_VISIBLE_DURATION;
      if (elapsed < requiredDuration) {
        await wait(requiredDuration - elapsed);
      }
      setLoading(false);
      if (nextRoute) {
        navigate(nextRoute);
      }
    }
  };

  return (
    <div className="landing-page">
      <section className="landing-hero reveal-on-scroll">
        <header className="landing-topbar landing-topbar-full">
          <div className="wordmark-block">
            <Link to={authenticated ? getNextPath() : "/"} className="slotify-wordmark-link">
              <h1 className="slotify-wordmark">SLOTIFY</h1>
            </Link>
            <span className="wordmark-kicker">Faculty and student access</span>
          </div>

          {!authenticated ? (
            <nav className="landing-nav-bar landing-nav-bar-inline">
              <ul className="landing-nav-list">
                <li><Link to="/features" className="landing-nav-link">Features</Link></li>
                <li><Link to="/about" className="landing-nav-link">About Us</Link></li>
                <li><Link to="/contact" className="landing-nav-link">Contact</Link></li>
                <li><Link to="/faq" className="landing-nav-link">FAQ</Link></li>
              </ul>
            </nav>
          ) : null}

          {!authenticated ? (
            <div className="landing-top-actions">
              <button type="button" className="primary-button" onClick={() => setLoginOpen(true)}>
                Login
              </button>
            </div>
          ) : null}
        </header>

        <div className="landing-copy-grid">
          <div className="landing-copy">
            <p className="hero-mini">Structured booking. Fast doubt resolution.</p>
            <h2 className="hero-title">Sign in to reach your role dashboard quickly.</h2>
            <p className="hero-text">Use your email and password to access the booking system.</p>

            <div className="highlight-row">
              {highlights.map((item) => (
                <span key={item} className="highlight-pill">
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>

        <section className="section-card reveal-on-scroll landing-showcase-section">
          <div className="section-header landing-showcase-header">
            <div>
              <p className="eyebrow">Our Flow</p>
              <h3>Slotify at a glance</h3>
              <p className="glance-callout">
                A compact view of how the website works: access, meetings, bookings, and support, all in one place.
              </p>
            </div>
          </div>

          <div className="landing-showcase-grid">
            {landingShowcase.map((item) => (
              <article key={item.title} className={`showcase-card ${item.accent}`}>
                <div className="showcase-symbol" aria-hidden="true">
                  <span>{item.symbol}</span>
                </div>
                <div className="showcase-copy">
                  <p className="showcase-label">{item.label}</p>
                  <h4>{item.title}</h4>
                  <p>{item.copy}</p>
                </div>
                <span className="showcase-arrow" aria-hidden="true">↗</span>
              </article>
            ))}
          </div>
        </section>

        <section className="stats-grid landing-stats-grid reveal-on-scroll">
          {landingStats.map((card) => (
            <article key={card.label} className={`stat-card stat-card-${card.tone}`}>
              <strong>{card.value}</strong>
              <p>{card.label}</p>
            </article>
          ))}
        </section>

      </section>

      {!authenticated && loginOpen && !loading
        ? createPortal(
          <div className="login-modal-backdrop" onClick={() => setLoginOpen(false)}>
            <div className="login-modal" onClick={(event) => event.stopPropagation()}>
              <button type="button" className="login-modal-close" onClick={() => setLoginOpen(false)} aria-label="Close login">
                x
              </button>
              <form className="login-panel" autoComplete="off" onSubmit={handleSubmit}>
              <input type="text" name="username" autoComplete="username" tabIndex="-1" aria-hidden="true" style={{ display: "none" }} />
              <input type="password" name="password" autoComplete="current-password" tabIndex="-1" aria-hidden="true" style={{ display: "none" }} />
              <div className="login-heading">
                <div>
                  <p className="eyebrow">Access</p>
                  <h2>
                    Sign in to your account
                  </h2>
                  <p className="page-subtitle">
                    Enter your email and password to continue.
                  </p>
                </div>
              </div>

              <label className="field-group">
                <span>Email</span>
                <input
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={updateField}
                  placeholder="your.email@college.edu"
                  autoComplete="new-password"
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  required
                />
              </label>

              <label className="field-group">
                <span>Password</span>
                <input
                  name="password"
                  type="password"
                  value={form.password}
                  onChange={updateField}
                  placeholder="Enter your password"
                  autoComplete="new-password"
                  spellCheck={false}
                  required
                />
              </label>

              <label className="field-group">
                <span>Role</span>
                <select name="role" value={form.role} onChange={updateField}>
                  <option value="STUDENT">Student</option>
                  <option value="FACULTY">Faculty</option>
                </select>
              </label>

              <div className="demo-login-list">
                {demoRoles.map((role) => (
                  <button
                    key={role}
                    type="button"
                    className="demo-login-item"
                    onClick={() => handleDemoLogin(role)}
                    disabled={loading}
                  >
                    <strong>Demo {role.toLowerCase()}</strong>
                    <span>{DEMO_ACCOUNTS[role]?.email}</span>
                  </button>
                ))}
              </div>

              {message ? <p className="status-banner status-success">{message}</p> : null}
              {error ? <p className="status-banner status-error">{error}</p> : null}

              <button className="primary-button primary-button-wide" type="submit" disabled={loading}>
                {loading ? "Please wait..." : "Sign In"}
              </button>
              </form>
            </div>
          </div>
          ,
          document.body
        )
        : null}

      {!authenticated && loginOpen && loading
        ? createPortal(
          <div className="login-modal-backdrop login-modal-backdrop-loading" onClick={(event) => event.preventDefault()}>
            <div className="login-modal login-modal-loading" onClick={(event) => event.stopPropagation()}>
              <Loader subtitle="Signing you in" variant="login" showProgress embedded />
            </div>
          </div>,
          document.body
        )
        : null}

      <SiteFooter />
    </div>
  );
}

export default LoginPage;

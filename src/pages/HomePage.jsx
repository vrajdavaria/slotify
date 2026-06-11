import React from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/AppShell";
import { getUser } from "../services/session";

const homeCards = [
  {
    title: "Role-based control",
    copy: "Admins, faculty, and students each get their own path with the right tools exposed first.",
  },
  {
    title: "Live scheduling",
    copy: "Slots, bookings, and session flow stay centered on live data instead of static placeholders.",
  },
  {
    title: "Demo-ready access",
    copy: "Use the built-in test accounts to cross-check sign-in flows without exposing credentials on the page.",
  },
];

const quickLinks = [
  { label: "Open dashboard", to: "/dashboard" },
  { label: "Browse slots", to: "/slots" },
  { label: "Create slots", to: "/create-slots" },
];

function HomePage() {
  const user = getUser();
  const role = user?.role || "STUDENT";

  const roleSummary = {
    ADMIN: {
      title: "Admin command center",
      copy: "Review people, slots, bookings, and the roadmap items that still need backend support.",
    },
    FACULTY: {
      title: "Faculty launch pad",
      copy: "Set availability, publish sessions, and keep your teaching flow organized from one place.",
    },
    STUDENT: {
      title: "Student launch pad",
      copy: "Find live availability, book a session, and follow your upcoming sessions without clutter.",
    },
  };

  const selectedRole = roleSummary[role] || roleSummary.STUDENT;

  return (
    <AppShell title={`Welcome, ${user?.name || "there"}`} subtitle={selectedRole.copy}>
      <section className="home-hero reveal-on-scroll">
        <div className="home-hero-copy">
          <p className="eyebrow">Slotify workspace</p>
          <h2 className="home-title">A cleaner home page for role-based scheduling.</h2>
          <p className="home-text">
            This page is the entry point after sign-in. It keeps the product simple: one clear concept, one clear role,
            and fast access to the tools you actually need.
          </p>
        </div>
        <div className="home-hero-visual">
          <div className="floating-orb floating-orb-large"></div>
          <div className="floating-orb floating-orb-mid"></div>
          <div className="floating-orb floating-orb-small"></div>
        </div>
      </section>

      <section className="home-card-grid reveal-on-scroll">
        {homeCards.map((card) => (
          <article key={card.title} className="home-card">
            <p className="feature-tag">{card.title}</p>
            <h3>{card.title}</h3>
            <p>{card.copy}</p>
          </article>
        ))}
      </section>

      <section className="section-card reveal-on-scroll">
        <p className="eyebrow">Current role</p>
        <h3>{selectedRole.title}</h3>
        <p>{selectedRole.copy}</p>
        <div className="page-actions">
          {quickLinks.map((item) => (
            <Link key={item.to} className="ghost-button anchor-button" to={item.to}>
              {item.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="section-card reveal-on-scroll">
        <p className="eyebrow">What is live now</p>
        <div className="compact-list compact-list-tight">
          <div className="module-pill">
            <strong>Live users</strong>
            <p>Authentication, session storage, and role-based routing are active.</p>
          </div>
          <div className="module-pill">
            <strong>Live slots and bookings</strong>
            <p>Slots and bookings are fetched from the backend when it is available.</p>
          </div>
          <div className="module-pill">
            <strong>Roadmap items</strong>
            <p>Feedback, analytics, waitlists, chaos mode, and knowledge base features remain clearly marked as pending backend work.</p>
          </div>
        </div>
      </section>
    </AppShell>
  );
}

export default HomePage;

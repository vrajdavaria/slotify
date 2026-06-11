import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import SiteFooter from "../components/SiteFooter";

const faqItems = [
  {
    question: "How do students book a slot?",
    answer: "Students sign in, open available slots, and confirm a booking from the slots flow.",
  },
  {
    question: "Can faculty manage their own availability?",
    answer: "Yes. Faculty users can create and manage slot timing directly from their dashboard tools.",
  },
  {
    question: "Is OTP required for login?",
    answer: "No. Slotify currently uses direct email and password login for all supported roles.",
  },
  {
    question: "Does the Contact form send real emails?",
    answer: "The current Contact form is a preview flow and only shows a simulated success message.",
  },
  {
    question: "Can I try the system without creating an account?",
    answer: "Yes. Demo login buttons are available on the landing login flow.",
  },
  {
    question: "Does Slotify work on mobile?",
    answer: "Yes, the interface is responsive and supports mobile and desktop usage.",
  },
];

function FaqPage() {
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [openIndex, setOpenIndex] = useState(0);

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
  }, []);

  const filteredFaqs = useMemo(() => {
    const term = query.trim().toLowerCase();

    if (!term) {
      return faqItems;
    }

    return faqItems.filter((item) => {
      return item.question.toLowerCase().includes(term) || item.answer.toLowerCase().includes(term);
    });
  }, [query]);

  useEffect(() => {
    setOpenIndex(filteredFaqs.length ? 0 : -1);
  }, [query, filteredFaqs.length]);

  return (
    <div className="landing-page">
      <section className="landing-hero reveal-on-scroll">
        <header className="landing-topbar landing-topbar-full">
          <div className="wordmark-block">
            <Link to="/" className="slotify-wordmark-link">
              <h1 className="slotify-wordmark">SLOTIFY</h1>
            </Link>
            <span className="wordmark-kicker">Faculty and student access</span>
          </div>

          <nav className="landing-nav-bar landing-nav-bar-inline">
            <ul className="landing-nav-list">
              <li><Link to="/features" className={`landing-nav-link ${location.pathname === "/features" ? "is-active" : ""}`.trim()}>Features</Link></li>
              <li><Link to="/about" className={`landing-nav-link ${location.pathname === "/about" ? "is-active" : ""}`.trim()}>About Us</Link></li>
              <li><Link to="/contact" className={`landing-nav-link ${location.pathname === "/contact" ? "is-active" : ""}`.trim()}>Contact</Link></li>
              <li><Link to="/faq" className={`landing-nav-link ${location.pathname === "/faq" ? "is-active" : ""}`.trim()}>FAQ</Link></li>
            </ul>
          </nav>
        </header>

        <section className="section-card reveal-on-scroll public-page-section">
          <div className="section-header landing-showcase-header">
            <div>
              <p className="eyebrow">FAQ</p>
              <h3>Common questions</h3>
            </div>
          </div>

          <div className="faq-search-wrap">
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search FAQ (booking, login, contact...)"
              aria-label="Search frequently asked questions"
            />
          </div>

          <div className="faq-list">
            {filteredFaqs.length ? (
              filteredFaqs.map((item, index) => {
                const expanded = index === openIndex;

                return (
                  <article key={item.question} className={`faq-item ${expanded ? "is-open" : ""}`.trim()}>
                    <button
                      type="button"
                      className="faq-question"
                      onClick={() => setOpenIndex(expanded ? -1 : index)}
                    >
                      <span>{item.question}</span>
                      <span className="faq-indicator" aria-hidden="true">{expanded ? "-" : "+"}</span>
                    </button>
                    {expanded ? <p className="faq-answer">{item.answer}</p> : null}
                  </article>
                );
              })
            ) : (
              <p className="faq-empty">No matching FAQ found for this search.</p>
            )}
          </div>
        </section>
      </section>

      <SiteFooter />
    </div>
  );
}

export default FaqPage;

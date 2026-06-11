import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import SiteFooter from "../components/SiteFooter";

const initialContactForm = {
  name: "",
  email: "",
  subject: "",
  message: "",
};

function ContactPage() {
  const location = useLocation();
  const [contactForm, setContactForm] = useState(initialContactForm);
  const [contactMessage, setContactMessage] = useState("");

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

  const updateContactField = (event) => {
    const { name, value } = event.target;
    setContactForm((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleContactSubmit = (event) => {
    event.preventDefault();
    setContactMessage("Your info has been sent to email.");
    setContactForm(initialContactForm);
  };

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

        <section className="section-card reveal-on-scroll landing-contact-section">
          <div className="section-header landing-showcase-header">
            <div>
              <p className="eyebrow">Contact</p>
              <h3>Reach Us</h3>
            </div>
          </div>

          <form className="reach-form" onSubmit={handleContactSubmit}>
            <div className="reach-form-grid">
              <label className="field-group">
                <span>Your name</span>
                <input
                  name="name"
                  type="text"
                  value={contactForm.name}
                  onChange={updateContactField}
                  placeholder="Enter your name"
                  required
                />
              </label>

              <label className="field-group">
                <span>Your email</span>
                <input
                  name="email"
                  type="email"
                  value={contactForm.email}
                  onChange={updateContactField}
                  placeholder="you@example.com"
                  required
                />
              </label>
            </div>

            <label className="field-group">
              <span>Subject</span>
              <input
                name="subject"
                type="text"
                value={contactForm.subject}
                onChange={updateContactField}
                placeholder="What do you want to talk about?"
              />
            </label>

            <label className="field-group">
              <span>Message</span>
              <textarea
                name="message"
                value={contactForm.message}
                onChange={updateContactField}
                placeholder="Write your message here"
                rows="6"
                required
              />
            </label>

            {contactMessage ? <p className="status-banner status-success">{contactMessage}</p> : null}

            <button type="submit" className="primary-button primary-button-wide">
              Send Message
            </button>
          </form>
        </section>
      </section>

      <SiteFooter />
    </div>
  );
}

export default ContactPage;

import React from "react";
import { Link } from "react-router-dom";
import { isAuthenticated } from "../services/session";

const quickLinks = [
  { label: "Home", to: "/home" },
  { label: "Dashboard", to: "/dashboard" },
  { label: "Slots", to: "/slots" },
  { label: "My Bookings", to: "/my-bookings" },
];

const supportLinks = [
  { label: "Resources", to: "/resources" },
  { label: "Create Slots", to: "/create-slots" },
  { label: "About Us", to: "/about" },
  { label: "Contact", to: "/contact" },
];

const legalLinks = [
  { label: "Privacy", href: "https://policies.google.com/privacy" },
  { label: "Terms", href: "https://policies.google.com/terms" },
  { label: "Security", href: "https://safety.google/security" },
];

function SiteFooter() {
  const authenticated = isAuthenticated();
  const homePath = authenticated ? "/home" : "/";
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="site-footer-top">
        <div className="site-footer-brand">
          <Link to={homePath} className="site-footer-brand-link">
            <div className="site-footer-mark">S</div>
            <div>
              <h3>SLOTIFY</h3>
              <p>Smart academic mobility for student-faculty sessions.</p>
            </div>
          </Link>
        </div>

        <div className="site-footer-columns">
          <section className="site-footer-column">
            <h4>Quick Links</h4>
            <ul>
              {quickLinks.map((item) => (
                <li key={item.label}>
                  <Link to={authenticated ? item.to : "/"}>{item.label}</Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="site-footer-column">
            <h4>Support</h4>
            <ul>
              {supportLinks.map((item) => (
                <li key={item.label}>
                  {item.to ? (
                    <Link to={authenticated ? item.to : "/"}>{item.label}</Link>
                  ) : (
                    <a href={item.href} target="_blank" rel="noreferrer">
                      {item.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="site-footer-column">
            <h4>Legal</h4>
            <ul>
              {legalLinks.map((item) => (
                <li key={item.label}>
                  <a href={item.href} target="_blank" rel="noreferrer">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </div>

      </div>

      <div className="site-footer-bottom">
        <p className="site-footer-copy">Copyright {year} SLOTIFY. All rights reserved.</p>
        <div className="site-footer-links" />
      </div>
    </footer>
  );
}

export default SiteFooter;

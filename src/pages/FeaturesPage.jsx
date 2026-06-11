import React, { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import SiteFooter from "../components/SiteFooter";

const featureItems = [
  {
    title: "Role Based Access",
    category: "Security",
    copy: "Separate experiences for admin, faculty, and student users with scoped permissions.",
  },
  {
    title: "Fast Slot Booking",
    category: "Scheduling",
    copy: "Students can quickly book upcoming faculty slots from one clean timeline.",
  },
  {
    title: "Faculty Slot Creation",
    category: "Scheduling",
    copy: "Faculty can create, update, and manage availability without complex setup.",
  },
  {
    title: "Live Meeting Join",
    category: "Sessions",
    copy: "Users can start or join sessions directly from booking context.",
  },
  {
    title: "Demo Account Access",
    category: "Experience",
    copy: "Instantly test the system with ready demo logins for all roles.",
  },
  {
    title: "Responsive Interface",
    category: "Experience",
    copy: "Works on desktop and mobile with polished layout consistency.",
  },
];

const categories = ["All", "Security", "Scheduling", "Sessions", "Experience"];

function FeaturesPage() {
  const location = useLocation();
  const [activeCategory, setActiveCategory] = useState("All");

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

  const visibleFeatures = useMemo(() => {
    if (activeCategory === "All") {
      return featureItems;
    }

    return featureItems.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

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
              <p className="eyebrow">Features</p>
              <h3>What Slotify gives you</h3>
            </div>
            <p className="about-team-copy">
              Use the category filters to view specific platform capabilities.
            </p>
          </div>

          <div className="feature-filter-row">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={`feature-filter-btn ${activeCategory === category ? "is-active" : ""}`.trim()}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="public-feature-grid">
            {visibleFeatures.map((item) => (
              <article key={item.title} className="public-feature-card">
                <p className="public-feature-tag">{item.category}</p>
                <h4>{item.title}</h4>
                <p>{item.copy}</p>
              </article>
            ))}
          </div>
        </section>
      </section>

      <SiteFooter />
    </div>
  );
}

export default FeaturesPage;

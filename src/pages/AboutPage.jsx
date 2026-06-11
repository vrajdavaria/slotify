import React, { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import SiteFooter from "../components/SiteFooter";

const teamMembers = [
  {
    name: "SWAPNIL BHISADE",
    role: "QA and Integration",
    copy: "Tests the flow end-to-end, checks stability, and keeps the release path reliable.",
    initials: "SB",
    image: "/team/swapnil-bhisade.jpg",
    accent: "team-card-accent-1",
  },
  {
    name: "EESHAN TANDEL",
    role: "Backend Developer",
    copy: "Owns APIs, meeting flow, authentication logic, and the booking data layer.",
    initials: "ET",
    image: "/team/eeshan-tandel.jpg",
    accent: "team-card-accent-2",
  },
  {
    name: "SWAYAM DARJI",
    role: "Frontend Developer",
    copy: "Shapes the UI, interaction flow, and the polished student and faculty experience.",
    initials: "SD",
    image: "/team/swayam-darji.jpg",
    accent: "team-card-accent-3",
  },
  {
    name: "VRAJ DAVARIA",
    role: "Project Lead",
    copy: "Steers product direction, ensures the feature set stays organized, and keeps the final delivery clean.",
    initials: "VD",
    image: "/team/vraj-davaria.jpg",
    accent: "team-card-accent-4",
  },
];

const teamGroup = {
  name: "SLOTIFY TEAM",
  role: "Whole Team",
  copy: "The complete team together, building a smooth faculty-student booking experience.",
  image: "/team/team-group.jpg",
};

function AboutPage() {
  const location = useLocation();
  const [imageErrors, setImageErrors] = useState({});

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

        <section className="section-card reveal-on-scroll about-team-section about-team-open">
          <div className="section-header">
            <div>
              <p className="eyebrow">About Us</p>
              <h3>Meet the team behind Slotify</h3>
            </div>
          </div>

          <div className="team-marquee" aria-label="Team members scrolling showcase">
            <div className="team-marquee-track">
              {[...teamMembers, ...teamMembers].map((member, index) => (
                <article key={`${member.name}-${index}`} className={`team-card team-marquee-card ${member.accent}`}>
                  <div className="team-photo-frame">
                    {!imageErrors[member.name] ? (
                      <img
                        src={member.image}
                        alt={`${member.name} profile`}
                        className="team-photo"
                        loading="lazy"
                        onError={() => {
                          setImageErrors((current) => ({ ...current, [member.name]: true }));
                        }}
                      />
                    ) : null}
                    {imageErrors[member.name] ? (
                      <div className="team-avatar">
                        <span>{member.initials}</span>
                      </div>
                    ) : null}
                    <div className="team-photo-sheen"></div>
                  </div>
                  <div className="team-card-copy">
                    <p className="team-role">{member.role}</p>
                    <h4>{member.name}</h4>
                    <p>{member.copy}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="team-flex-section reveal-on-scroll" aria-label="Whole team photo section">
            <article className="team-card team-group-card team-group-card-wide">
              <div className="team-photo-frame team-group-photo-frame">
                {!imageErrors[teamGroup.name] ? (
                  <img
                    src={teamGroup.image}
                    alt="Whole team photo"
                    className="team-photo"
                    loading="lazy"
                    onError={() => {
                      setImageErrors((current) => ({ ...current, [teamGroup.name]: true }));
                    }}
                  />
                ) : null}
                {imageErrors[teamGroup.name] ? (
                  <div className="team-avatar team-avatar-group">
                    <span>TEAM</span>
                  </div>
                ) : null}
                <div className="team-photo-sheen"></div>
              </div>
              <div className="team-card-copy">
                <p className="team-role">{teamGroup.role}</p>
                <h4>{teamGroup.name}</h4>
                <p>{teamGroup.copy}</p>
              </div>
            </article>
          </div>
        </section>
      </section>

      <SiteFooter />
    </div>
  );
}

export default AboutPage;

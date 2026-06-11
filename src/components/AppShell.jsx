import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { clearSession, getUser } from "../services/session";
import { getRealtimeSocket } from "../services/realtime";
import SiteFooter from "./SiteFooter";

const buildNav = (role) => {
  if (role === "ADMIN") {
    return [
      { to: "/dashboard", label: "Admin Dashboard" },
      { to: "/slots", label: "All Slots" },
    ];
  }

  if (role === "FACULTY") {
    return [
      { to: "/home", label: "Home" },
      { to: "/dashboard", label: "Faculty Dashboard" },
      { to: "/slots", label: "Sessions" },
      { to: "/my-bookings", label: "My Bookings" },
      { to: "/create-slots", label: "Create Slots" },
      { to: "/resources", label: "Resources" },
    ];
  }

  return [
    { to: "/home", label: "Home" },
    { to: "/dashboard", label: "Student Dashboard" },
    { to: "/slots", label: "Book Slots" },
    { to: "/my-bookings", label: "My Bookings" },
    { to: "/resources", label: "Resources" },
  ];
};

const buildQuickActions = (role) => {
  if (role === "ADMIN") {
    return [
      { to: "/dashboard", label: "System Pulse" },
      { to: "/slots", label: "Slot Matrix" },
    ];
  }

  if (role === "FACULTY") {
    return [
      { to: "/create-slots", label: "Publish Window" },
      { to: "/my-bookings", label: "Session Queue" },
      { to: "/resources", label: "Teaching Kit" },
    ];
  }

  return [
    { to: "/slots", label: "Find Slot" },
    { to: "/my-bookings", label: "Join Session" },
    { to: "/resources", label: "Prep Zone" },
  ];
};

const buildAlerts = () => {
  return [];
};

function AppShell({ title, subtitle, actions, children }) {
  const user = getUser();
  const navigate = useNavigate();
  const location = useLocation();
  const role = user?.role || "STUDENT";
  const navItems = buildNav(role);
  const quickActions = buildQuickActions(role);
  const homePath = role === "ADMIN" ? "/dashboard" : "/home";
  const [profileOpen, setProfileOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [alerts, setAlerts] = useState(() => buildAlerts(role));
  const [hasUnreadAlerts, setHasUnreadAlerts] = useState(false);
  const [liveToast, setLiveToast] = useState("");
  const [headerHidden, setHeaderHidden] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [liveTime, setLiveTime] = useState(() =>
    new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit" }).format(new Date())
  );
  const profileMenuRef = useRef(null);

  useEffect(() => {
    let lastY = window.scrollY;
    let rafId = null;

    const handleScroll = () => {
      if (rafId) {
        return;
      }

      rafId = window.requestAnimationFrame(() => {
        const currentY = window.scrollY;
        const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
        setScrollProgress(Math.min(100, Math.max(0, (currentY / maxScroll) * 100)));

        if (currentY < 40) {
          setHeaderHidden(false);
        } else if (currentY > lastY) {
          setHeaderHidden(true);
          setProfileOpen(false);
          setQuickOpen(false);
        } else if (currentY < lastY) {
          setHeaderHidden(false);
        }

        lastY = currentY;
        rafId = null;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafId) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, []);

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
  }, [location.pathname]);

  useEffect(() => {
    setProfileOpen(false);
    setQuickOpen(false);
    setAlertsOpen(false);
    setNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    setAlerts(buildAlerts(role));
    setHasUnreadAlerts(false);
    setLiveToast("");
  }, [role]);

  useEffect(() => {
    if (role !== "ADMIN" && role !== "FACULTY" && role !== "STUDENT") {
      return undefined;
    }

    const socket = getRealtimeSocket();
    let toastTimer = null;

    const pushLiveAlert = ({ title, detail, to = "/dashboard" }) => {
      setLiveToast(`${title} - ${detail}`);
      if (toastTimer) {
        window.clearTimeout(toastTimer);
      }

      toastTimer = window.setTimeout(() => {
        setLiveToast("");
      }, 4500);

      if (role !== "ADMIN") {
        setAlertsOpen(true);
      }

      setAlerts((current) => [
        {
          id: `${role.toLowerCase()}-live-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
          title,
          detail,
          to,
        },
        ...current,
      ].slice(0, 12));

      setHasUnreadAlerts(true);
    };

    if (role === "ADMIN") {
      const handleSlotsUpdated = (payload = {}) => {
        if (payload.action === "created") {
          const createdCount = Number(payload.count) > 0 ? Number(payload.count) : null;
          const countText = createdCount ? `${createdCount} new ${createdCount === 1 ? "slot" : "slots"}` : "New slots";

          pushLiveAlert({
            title: "Faculty published slots",
            detail: `${countText} were added and are ready for review.`,
            to: "/slots",
          });
          return;
        }

        if (payload.action === "booked") {
          pushLiveAlert({
            title: "A slot was booked",
            detail: payload.studentEmail ? `${payload.studentEmail} booked a slot.` : "A student booked a slot.",
            to: "/slots",
          });
        }
      };

      const handleBookingsUpdated = (payload = {}) => {
        if (payload.action === "cancelled") {
          pushLiveAlert({
            title: "Booking cancelled",
            detail: payload.promotedBookingId ? "A cancellation triggered a waitlist promotion." : "A booking was cancelled.",
            to: "/my-bookings",
          });
        }

        if (payload.action === "no-show") {
          pushLiveAlert({
            title: "No-show recorded",
            detail: payload.absentRole ? `${payload.absentRole} was marked as no-show.` : "A no-show was recorded.",
            to: "/dashboard",
          });
        }
      };

      const handleWaitlistUpdated = (payload = {}) => {
        if (payload.action === "waiting") {
          pushLiveAlert({
            title: "Waitlist updated",
            detail: payload.studentEmail ? `${payload.studentEmail} joined a waitlist.` : "A student joined the waitlist.",
            to: "/slots",
          });
        }
      };

      const handleWaitlistPromoted = (payload = {}) => {
        pushLiveAlert({
          title: "Waitlist promotion",
          detail: payload.studentEmail ? `${payload.studentEmail} was promoted into a slot.` : "A waitlisted student was promoted.",
          to: "/slots",
        });
      };

      const handleMeetingsUpdated = (payload = {}) => {
        if (payload.action === "started") {
          pushLiveAlert({
            title: "Class is live",
            detail: payload.facultyEmail ? `${payload.facultyEmail} started a class.` : "A faculty started a class.",
            to: "/my-bookings",
          });
        }

        if (payload.action === "ended") {
          pushLiveAlert({
            title: "Class ended",
            detail: payload.facultyEmail ? `${payload.facultyEmail} ended a class.` : "A class was ended.",
            to: "/my-bookings",
          });
        }
      };

      socket.on("slots:updated", handleSlotsUpdated);
      socket.on("bookings:updated", handleBookingsUpdated);
      socket.on("waitlist:updated", handleWaitlistUpdated);
      socket.on("waitlist:promoted", handleWaitlistPromoted);
      socket.on("meetings:updated", handleMeetingsUpdated);

      return () => {
        socket.off("slots:updated", handleSlotsUpdated);
        socket.off("bookings:updated", handleBookingsUpdated);
        socket.off("waitlist:updated", handleWaitlistUpdated);
        socket.off("waitlist:promoted", handleWaitlistPromoted);
        socket.off("meetings:updated", handleMeetingsUpdated);
        if (toastTimer) {
          window.clearTimeout(toastTimer);
        }
      };
    }

    if (role === "FACULTY") {
      const handleFacultySlotsUpdated = (payload = {}) => {
        if (payload.action === "created") {
          const createdCount = Number(payload.count) > 0 ? Number(payload.count) : null;

          if (payload.facultyEmail && payload.facultyEmail === user?.email) {
            pushLiveAlert({
              title: "Slots published",
              detail: createdCount
                ? `You published ${createdCount} new ${createdCount === 1 ? "slot" : "slots"}.`
                : "Your new slots are now live.",
              to: "/slots",
            });
            return;
          }

          pushLiveAlert({
            title: "New slots published",
            detail: createdCount
              ? `${createdCount} new ${createdCount === 1 ? "slot is" : "slots are"} now available.`
              : "New slots are now available.",
            to: "/slots",
          });
          return;
        }

        if (payload.action !== "booked") {
          return;
        }

        if (payload.facultyEmail && payload.facultyEmail !== user?.email) {
          return;
        }

        pushLiveAlert({
          title: "Student booked your slot",
          detail: payload.studentEmail ? `${payload.studentEmail} booked one of your sessions.` : "A student booked one of your sessions.",
          to: "/slots",
        });
      };

      const handleFacultyMeetingUpdates = (payload = {}) => {
        if (payload.facultyEmail && payload.facultyEmail !== user?.email) {
          return;
        }

        if (payload.action === "participant-joined" && payload.participantRole === "STUDENT") {
          pushLiveAlert({
            title: "Student joined live class",
            detail: payload.participantEmail ? `${payload.participantEmail} joined your live room.` : "A student joined your live room.",
            to: "/my-bookings",
          });
        }
      };

      socket.on("slots:updated", handleFacultySlotsUpdated);
      socket.on("meetings:updated", handleFacultyMeetingUpdates);

      return () => {
        socket.off("slots:updated", handleFacultySlotsUpdated);
        socket.off("meetings:updated", handleFacultyMeetingUpdates);
        if (toastTimer) {
          window.clearTimeout(toastTimer);
        }
      };
    }

    const handleStudentSlotCreated = (payload = {}) => {
      if (payload.action !== "created") {
        return;
      }

      const createdCount = Number(payload.count) > 0 ? Number(payload.count) : null;

      pushLiveAlert({
        title: "New slots published",
        detail: createdCount
          ? `${createdCount} new ${createdCount === 1 ? "slot is" : "slots are"} now available.`
          : "New slots are now available.",
        to: "/slots",
      });
    };

    const handleStudentMeetingUpdates = (payload = {}) => {
      const addressedToStudent = !payload.studentEmail || payload.studentEmail === user?.email;
      if (!addressedToStudent) {
        return;
      }

      if (payload.action === "started") {
        pushLiveAlert({
          title: "Class started",
          detail: "Your faculty just started the live class. Join now.",
          to: "/my-bookings",
        });
      }

      if (payload.action === "ended") {
        pushLiveAlert({
          title: "Class ended",
          detail: "This live class has ended.",
          to: "/my-bookings",
        });
      }
    };

    socket.on("slots:updated", handleStudentSlotCreated);
    socket.on("meetings:updated", handleStudentMeetingUpdates);

    return () => {
      socket.off("slots:updated", handleStudentSlotCreated);
      socket.off("meetings:updated", handleStudentMeetingUpdates);
      if (toastTimer) {
        window.clearTimeout(toastTimer);
      }
    };
  }, [role, user?.email]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveTime(new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit" }).format(new Date()));
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const handleKeys = (event) => {
      if (event.key === "Escape") {
        setAlertsOpen(false);
        setQuickOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, []);

  useEffect(() => {
    const handleOutside = (event) => {
      if (!profileMenuRef.current) {
        return;
      }

      if (!profileMenuRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    window.addEventListener("pointerdown", handleOutside);
    return () => window.removeEventListener("pointerdown", handleOutside);
  }, []);

  const handleLogout = () => {
    clearSession();
    navigate("/");
  };

  const alertsButtonClass = ["ghost-button", "site-alert-button", alertsOpen ? "site-alert-button-active" : "", hasUnreadAlerts ? "quick-toggle-has-unread" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="site-shell">
      <div className="scroll-progress-shell" aria-hidden="true">
        <div className="scroll-progress-fill" style={{ width: `${scrollProgress}%` }}></div>
      </div>
      <div className="scene-noise" aria-hidden="true"></div>

      {liveToast ? (
        <div className="live-toast live-toast-visible" role="status" aria-live="polite">
          <strong>{liveToast.split(" - ")[0]}</strong>
          <span>{liveToast.split(" - ").slice(1).join(" - ")}</span>
        </div>
      ) : null}

      <header className={headerHidden ? "site-header site-header-hidden" : "site-header"}>
        <div className="site-brand-cluster">
          <Link to={homePath} className="site-logo">
            SLOTIFY
          </Link>
          <div className="site-meta-row">
            <span className="site-role-pill">{role}</span>
            <span className="site-time-pill">{liveTime}</span>
          </div>
        </div>

        <button
          type="button"
          className="site-menu-toggle"
          onClick={() => setNavOpen((current) => !current)}
          aria-label="Toggle menu"
          aria-expanded={navOpen}
        >
          {navOpen ? "Close" : "Menu"}
        </button>

        <nav className={navOpen ? "site-nav site-nav-open" : "site-nav"}>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => (isActive ? "site-nav-link site-nav-link-active" : "site-nav-link")}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="site-header-actions">
          <button
            type="button"
            className={quickOpen ? "ghost-button quick-toggle quick-toggle-active" : "ghost-button quick-toggle"}
            onClick={() => setQuickOpen((current) => !current)}
            aria-label="Quick actions"
          >
            Quick
          </button>
          {role === "ADMIN" || role === "FACULTY" || role === "STUDENT" ? (
            <button
              type="button"
              className={alertsButtonClass}
              onClick={() => {
                setAlertsOpen((current) => {
                  const nextOpen = !current;
                  if (nextOpen) {
                    setHasUnreadAlerts(false);
                  }
                  return nextOpen;
                });
              }}
              aria-label={role === "ADMIN" ? "Open admin notifications" : role === "FACULTY" ? "Open faculty notifications" : "Open student notifications"}
              title={role === "ADMIN" ? "Admin notifications" : role === "FACULTY" ? "Faculty notifications" : "Student notifications"}
            >
              <span className="site-alert-button-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 4a4 4 0 0 0-4 4v3.2c0 .8-.2 1.6-.6 2.3L6.2 15a1 1 0 0 0 .9 1.5h9.8a1 1 0 0 0 .9-1.5l-1.2-1.5c-.4-.7-.6-1.5-.6-2.3V8a4 4 0 0 0-4-4Z" />
                  <path d="M9.4 18a2.8 2.8 0 0 0 5.2 0" />
                </svg>
              </span>
              {alerts.length ? <span className="site-alert-badge">{alerts.length}</span> : null}
            </button>
          ) : null}
          <div className="profile-menu-shell" ref={profileMenuRef}>
            <button
              className="profile-avatar"
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              aria-expanded={profileOpen}
              aria-label="Open profile menu"
            >
              {user?.name?.[0] || "U"}
            </button>

            {profileOpen ? (
              <section className="profile-popover profile-popover-visible">
                <p className="eyebrow">Profile</p>
                <p>{user?.name}</p>
                <p>{user?.email}</p>
                <p>{user?.role}</p>
                <div className="profile-popover-actions">
                  <button className="ghost-button" onClick={() => setProfileOpen(false)}>
                    Close
                  </button>
                  <button className="primary-button" onClick={handleLogout}>
                    Log out
                  </button>
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </header>

      {quickOpen ? (
        <section className="quick-panel reveal-on-scroll is-visible">
          <p className="eyebrow">Quick Actions</p>
          <div className="quick-grid">
            {quickActions.map((item) => (
              <Link key={item.to} to={item.to} className="quick-chip">
                {item.label}
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      {alertsOpen ? (
        <section className="quick-panel reveal-on-scroll is-visible">
          <p className="eyebrow">{role === "ADMIN" ? "Admin feed" : role === "FACULTY" ? "Faculty feed" : "Student updates"}</p>
          {alerts.length ? (
            <div className="quick-grid">
              {alerts.map((alert) => (
                <Link key={alert.id} to={alert.to} className="quick-chip quick-chip-alert">
                  <strong>{alert.title}</strong>
                  <span>{alert.detail}</span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="empty-state">No live updates yet.</p>
          )}
        </section>
      ) : null}

      <main className="site-main">
        {title || subtitle || actions ? (
          <header className="page-header">
            <div>
              {title ? <h2>{title}</h2> : null}
              {subtitle ? <p className="page-subtitle">{subtitle}</p> : null}
            </div>
            {actions ? <div className="page-actions">{actions}</div> : null}
          </header>
        ) : null}
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

export default AppShell;

import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/AppShell";
import api from "../services/api";
import { getUser } from "../services/session";
import { getRealtimeSocket } from "../services/realtime";

const formatCountLabel = (count, singular, plural = `${singular}s`) => `${count} ${count === 1 ? singular : plural}`;

const sortByStartTime = (first, second) => new Date(first.startTime) - new Date(second.startTime);

const csvSafe = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

const downloadCsv = (filename, rows) => {
  const csvContent = rows.map((row) => row.map(csvSafe).join(",")).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const formatLastSeen = (dateValue) => {
  if (!dateValue) {
    return "Never";
  }

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return "Unknown";
  }

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin <= 0) {
    return "Just now";
  }

  if (diffMin < 60) {
    return `${diffMin}m ago`;
  }

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
};

const isLiveNow = (dateValue) => {
  if (!dateValue) {
    return false;
  }

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) {
    return false;
  }

  return Date.now() - date.getTime() <= 5 * 60 * 1000;
};

function DashboardPage() {
  const user = getUser();
  const role = user?.role || "STUDENT";
  const isAdmin = role === "ADMIN";
  const isFaculty = role === "FACULTY";

  const [summary, setSummary] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [slots, setSlots] = useState([]);
  const [users, setUsers] = useState([]);
  const [liveMeetings, setLiveMeetings] = useState([]);
  const [error, setError] = useState("");
  const [meetingBusyBookingId, setMeetingBusyBookingId] = useState("");

  const loadDashboard = async () => {
    try {
      setError("");
      if (isAdmin) {
        const [usersResponse, bookingsResponse, slotsResponse] = await Promise.all([
          api.get("/api/users"),
          api.get("/api/bookings/all"),
          api.get("/api/slots"),
        ]);

        const liveMeetingsResponse = await api.get("/api/meetings/live").catch(() => ({ data: [] }));

        setUsers(usersResponse.data);
        setBookings(bookingsResponse.data);
        setSlots(slotsResponse.data);
        setLiveMeetings(liveMeetingsResponse.data || []);
        return;
      }

      const [summaryResponse, bookingsResponse, slotsResponse] = await Promise.all([
        api.get("/api/dashboard/summary"),
        api.get("/api/bookings/me"),
        api.get("/api/slots"),
      ]);

      setSummary(summaryResponse.data);
      setBookings(bookingsResponse.data);
      setSlots(slotsResponse.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load dashboard right now.");
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [isAdmin]);

  useEffect(() => {
    const socket = getRealtimeSocket();
    const syncDashboard = () => loadDashboard();

    socket.on("slots:updated", syncDashboard);
    socket.on("bookings:updated", syncDashboard);
    socket.on("waitlist:updated", syncDashboard);
    socket.on("waitlist:promoted", syncDashboard);
    socket.on("meetings:updated", syncDashboard);

    return () => {
      socket.off("slots:updated", syncDashboard);
      socket.off("bookings:updated", syncDashboard);
      socket.off("waitlist:updated", syncDashboard);
      socket.off("waitlist:promoted", syncDashboard);
      socket.off("meetings:updated", syncDashboard);
    };
  }, [isAdmin]);

  const liveSlots = useMemo(() => [...slots].sort(sortByStartTime), [slots]);
  const availableSlots = useMemo(() => liveSlots.filter((slot) => !slot.isBooked), [liveSlots]);
  const bookedSlots = useMemo(() => liveSlots.filter((slot) => slot.isBooked), [liveSlots]);
  const adminFaculties = useMemo(() => users.filter((account) => account.role === "FACULTY"), [users]);
  const adminStudents = useMemo(() => users.filter((account) => account.role === "STUDENT"), [users]);
  const adminLiveUsers = useMemo(() => users.filter((account) => isLiveNow(account.lastActiveAt)).length, [users]);
  const adminBookingCountByFaculty = useMemo(() => {
    const counts = {};
    bookings.forEach((booking) => {
      if (!booking.facultyEmail) {
        return;
      }

      counts[booking.facultyEmail] = (counts[booking.facultyEmail] || 0) + 1;
    });
    return counts;
  }, [bookings]);

  const adminBookingCountByStudent = useMemo(() => {
    const counts = {};
    bookings.forEach((booking) => {
      if (!booking.studentEmail) {
        return;
      }

      counts[booking.studentEmail] = (counts[booking.studentEmail] || 0) + 1;
    });
    return counts;
  }, [bookings]);
  const nextBooking = summary?.upcomingMeeting || bookings[0] || null;

  const myFacultySlots = useMemo(() => {
    if (!isFaculty) {
      return [];
    }

    return liveSlots.filter(
      (slot) => slot.facultyEmail === user?.email || slot.facultyName === user?.name || slot.facultyId === user?.id
    );
  }, [isFaculty, liveSlots, user?.email, user?.id, user?.name]);

  const facultyUpcoming = useMemo(
    () => bookings.filter((booking) => new Date(booking.startTime) >= new Date()),
    [bookings]
  );

  const studentUpcoming = useMemo(
    () => bookings.filter((booking) => new Date(booking.startTime) >= new Date()),
    [bookings]
  );

  const adminStats = [
    { label: "Faculties", value: adminFaculties.length, tone: "lime" },
    { label: "Students", value: adminStudents.length, tone: "orange" },
    { label: "Live users", value: adminLiveUsers, tone: "cyan" },
    { label: "Live meetings", value: liveMeetings.length, tone: "orange" },
    { label: "Available slots", value: availableSlots.length, tone: "cyan" },
    { label: "Booked slots", value: bookedSlots.length, tone: "lime" },
    { label: "Bookings", value: bookings.length, tone: "orange" },
    { label: "Upcoming sessions", value: bookings.filter((booking) => new Date(booking.startTime) >= new Date()).length, tone: "cyan" },
  ];

  const facultyStats = [
    { label: "Upcoming slots", value: myFacultySlots.filter((slot) => new Date(slot.startTime) >= new Date()).length, tone: "lime" },
    { label: "Booked sessions", value: facultyUpcoming.length, tone: "orange" },
    { label: "Presence", value: "Online", tone: "cyan" },
    { label: "Solved doubts", value: "Ready", tone: "lime" },
  ];

  const studentStats = [
    { label: "Live slots", value: availableSlots.length, tone: "lime" },
    { label: "Your bookings", value: bookings.length, tone: "orange" },
    { label: "Priority score", value: "82", tone: "cyan" },
    { label: "Badges", value: "3", tone: "lime" },
  ];

  const handleExportBookingsCsv = () => {
    if (!bookings.length) {
      setError("No booking history available to export.");
      return;
    }

    const rows = [
      [
        "Booking ID",
        "Status",
        "Date Label",
        "Time Label",
        "Start Time",
        "End Time",
        "Student Name",
        "Student Email",
        "Faculty Name",
        "Faculty Email",
        "Location",
        "Meeting Link",
        "Calendar URL",
        "Created At",
      ],
      ...bookings.map((booking) => [
        booking._id,
        booking.status,
        booking.dateLabel,
        booking.timeLabel,
        booking.startTime,
        booking.endTime,
        booking.studentName,
        booking.studentEmail,
        booking.facultyName,
        booking.facultyEmail,
        booking.location,
        booking.meetingLink,
        booking.calendarUrl,
        booking.createdAt,
      ]),
    ];

    const stamp = new Date().toISOString().slice(0, 10);
    downloadCsv(`slotify-booking-history-${stamp}.csv`, rows);
  };

  const handleJoinMeeting = async (booking) => {
    setMeetingBusyBookingId(booking._id);
    setError("");

    try {
      const response = await api.post("/api/meetings/join", { bookingId: booking._id });
      if (response.data?.redirectUrl) {
        window.open(response.data.redirectUrl, "_blank", "noopener,noreferrer");
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to join meeting right now.");
    } finally {
      setMeetingBusyBookingId("");
    }
  };

  if (isAdmin) {
    const adminActionCards = [
      {
        title: "View all faculties",
        copy: `${formatCountLabel(adminFaculties.length, "faculty account")}`,
      },
      {
        title: "View all students",
        copy: `${formatCountLabel(adminStudents.length, "student account")}`,
      },
      {
        title: "View all available slots (real-time)",
        copy: `${formatCountLabel(availableSlots.length, "live slot")}`,
      },
      {
        title: "View all booked slots",
        copy: `${formatCountLabel(bookedSlots.length, "booked slot")}`,
      },
      {
        title: "View cancelled & no-show sessions",
        copy: "Requires a status field or dedicated backend route.",
      },
      {
        title: "View completed sessions",
        copy: "Requires completion tracking in bookings.",
      },
      {
        title: "View solved doubts & knowledge base",
        copy: "Needs a knowledge-base table or API.",
      },
      {
        title: "View feedback (anonymous & non-anonymous)",
        copy: "Needs a feedback service in the backend.",
      },
      {
        title: "Faculty performance analytics",
        copy: "Needs analytics aggregation.",
      },
      {
        title: "Student discipline analytics",
        copy: "Needs attendance and penalty data.",
      },
      {
        title: "Peak hours & demand heatmap",
        copy: "Needs historical slot activity.",
      },
      {
        title: "Subject-wise doubt trends",
        copy: "Needs doubt metadata and reporting.",
      },
      {
        title: "Enable / disable any account",
        copy: "Needs account status support.",
      },
      {
        title: "Chaos Control Mode (exam time)",
        copy: "Limit bookings and lock low-priority slots with a dedicated settings API.",
      },
      {
        title: "Global system settings",
        copy: "Slot durations, max bookings, penalties, and waitlist rules need a settings model.",
      },
    ];

    return (
      <AppShell
        title={`Admin command center, ${user?.name || "there"}`}
        subtitle="Live registry for people, slots, and bookings. Advanced analytics and controls are listed as pending backend work so the dashboard stays accurate."
        actions={
          <div className="page-actions">
            <Link className="primary-button" to="/slots">
              Review all slots
            </Link>
            <button className="ghost-button" type="button" onClick={handleExportBookingsCsv}>
              Export booking history (CSV)
            </button>
          </div>
        }
      >
        {error ? <p className="status-banner status-error">{error}</p> : null}

        <section className="stats-grid">
          {adminStats.map((card) => (
            <article key={card.label} className={`stat-card stat-card-${card.tone}`}>
              <p>{card.label}</p>
              <strong>{card.value}</strong>
            </article>
          ))}
        </section>

        <section className="dashboard-grid admin-dashboard-grid">
          <article className="feature-card">
            <p className="eyebrow">Live registry</p>
            <h3>All people in the system</h3>
            <p>Use these counts and lists to cross-check who is registered right now.</p>
          </article>

          <article className="feature-card accent-card">
            <p className="eyebrow">Control surface</p>
            <h3>Global settings and emergency response</h3>
            <p>Chaos mode, waitlist rules, no-show penalties, and system limits are exposed here as roadmap items until the backend stores them.</p>
          </article>
        </section>

        <section className="dashboard-collections-grid">
          <article className="section-card">
            <div className="section-header">
              <div>
                <p className="eyebrow">Faculties</p>
                <h3>View all faculties</h3>
              </div>
            </div>
            <div className="compact-list">
              {adminFaculties.length ? (
                adminFaculties.map((account) => (
                  <article key={account._id} className="compact-list-item">
                    <strong>{account.name}</strong>
                    <p>{account.email}</p>
                    <p>Bookings: {adminBookingCountByFaculty[account.email] || 0}</p>
                    <p>{isLiveNow(account.lastActiveAt) ? "Live now" : `Last seen: ${formatLastSeen(account.lastActiveAt)}`}</p>
                    <p>Last login: {formatLastSeen(account.lastLoginAt)}</p>
                  </article>
                ))
              ) : (
                <p className="empty-state">No faculty accounts found.</p>
              )}
            </div>
          </article>

          <article className="section-card">
            <div className="section-header">
              <div>
                <p className="eyebrow">Students</p>
                <h3>View all students</h3>
              </div>
            </div>
            <div className="compact-list">
              {adminStudents.length ? (
                adminStudents.map((account) => (
                  <article key={account._id} className="compact-list-item">
                    <strong>{account.name}</strong>
                    <p>{account.email}</p>
                    <p>Bookings: {adminBookingCountByStudent[account.email] || 0}</p>
                    <p>{isLiveNow(account.lastActiveAt) ? "Live now" : `Last seen: ${formatLastSeen(account.lastActiveAt)}`}</p>
                    <p>Last login: {formatLastSeen(account.lastLoginAt)}</p>
                  </article>
                ))
              ) : (
                <p className="empty-state">No student accounts found.</p>
              )}
            </div>
          </article>

          <article className="section-card">
            <div className="section-header">
              <div>
                <p className="eyebrow">Available slots</p>
                <h3>View all available slots (real-time)</h3>
              </div>
            </div>
            <div className="compact-list">
              {availableSlots.length ? (
                availableSlots.slice(0, 8).map((slot) => (
                  <article key={slot._id} className="compact-list-item">
                    <strong>{slot.timeLabel || slot.startTime}</strong>
                    <p>{slot.facultyName || slot.facultyEmail || "Faculty not listed"}</p>
                  </article>
                ))
              ) : (
                <p className="empty-state">No available slots right now.</p>
              )}
            </div>
          </article>

          <article className="section-card">
            <div className="section-header">
              <div>
                <p className="eyebrow">Booked slots</p>
                <h3>View all booked slots</h3>
              </div>
            </div>
            <div className="compact-list">
              {bookedSlots.length ? (
                bookedSlots.slice(0, 8).map((slot) => (
                  <article key={slot._id} className="compact-list-item">
                    <strong>{slot.timeLabel || slot.startTime}</strong>
                    <p>{slot.bookedByName || slot.bookedBy || "Booking not named"}</p>
                  </article>
                ))
              ) : (
                <p className="empty-state">No booked slots yet.</p>
              )}
            </div>
          </article>

          <article className="section-card">
            <div className="section-header">
              <div>
                <p className="eyebrow">Bookings</p>
                <h3>Recent booking log</h3>
              </div>
            </div>
            <div className="compact-list">
              {bookings.length ? (
                bookings.slice(0, 8).map((booking) => (
                  <article key={booking._id} className="compact-list-item">
                    <strong>{booking.timeLabel || booking.startTime}</strong>
                    <p>
                      {booking.studentName || booking.studentEmail || "Student not listed"} | {booking.facultyName || "Faculty not listed"}
                    </p>
                  </article>
                ))
              ) : (
                <p className="empty-state">No bookings recorded yet.</p>
              )}
            </div>
          </article>

          <article className="section-card">
            <div className="section-header">
              <div>
                <p className="eyebrow">Live meetings</p>
                <h3>Meetings currently in progress</h3>
              </div>
            </div>
            <div className="compact-list">
              {liveMeetings.length ? (
                liveMeetings.slice(0, 10).map((meeting) => (
                  <article key={meeting.id || meeting.bookingId} className="compact-list-item">
                    <strong>{meeting.timeLabel || meeting.startTime || "Live session"}</strong>
                    <p>Faculty: {meeting.facultyName || meeting.facultyEmail || "Not listed"}</p>
                    <p>Student: {meeting.studentName || meeting.studentEmail || "Not listed"}</p>
                    <p>Participants: {meeting.participantCount || 0}</p>
                    <p>Started: {meeting.startedAt ? new Date(meeting.startedAt).toLocaleTimeString() : "Just now"}</p>
                    {meeting.meetingLink ? (
                      <a className="tag-button anchor-button" href={meeting.meetingLink} target="_blank" rel="noreferrer">
                        Open live meeting
                      </a>
                    ) : null}
                  </article>
                ))
              ) : (
                <p className="empty-state">No live meetings right now.</p>
              )}
            </div>
          </article>

          <article className="section-card">
            <div className="section-header">
              <div>
                <p className="eyebrow">Planned modules</p>
                <h3>Roadmap items shown clearly as pending</h3>
              </div>
            </div>
            <div className="compact-list compact-list-tight">
              {adminActionCards.map((item) => (
                <div key={item.title} className="module-pill">
                  <strong>{item.title}</strong>
                  <p>{item.copy}</p>
                </div>
              ))}
            </div>
          </article>
        </section>
      </AppShell>
    );
  }

  if (isFaculty) {
    const facultyCards = [
      {
        title: "Set availability",
        copy: "Date, start time, end time, and slot duration belong in the slot builder.",
      },
      {
        title: "Choose slot duration",
        copy: "10 or 15 minutes can be selected when the backend supports it.",
      },
      {
        title: "Auto-generate slots",
        copy: "Use the create-slots flow to publish a slot range.",
      },
      {
        title: "Emergency Busy Mode",
        copy: "A dedicated backend toggle is needed to pause new bookings.",
      },
      {
        title: "Calendar view",
        copy: `${formatCountLabel(myFacultySlots.length, "slot")} in your current calendar feed.`,
      },
      {
        title: "Faculty presence",
        copy: "Online / Idle / Offline indicator ready for a future presence store.",
      },
      {
        title: "Join session button",
        copy: "Attach meeting links and jump into a live session from the dashboard.",
      },
      {
        title: "One-minute grace window",
        copy: "No-show auto-exit must be enforced by the backend timer.",
      },
      {
        title: "Solve doubts",
        copy: "Text, whiteboard, micro-video, and file upload are listed as supported modes.",
      },
      {
        title: "Session auto-recording",
        copy: "Optional recording can be exposed once media storage exists.",
      },
      {
        title: "Knowledge base",
        copy: "Solved doubts should automatically flow into the shared knowledge base.",
      },
      {
        title: "Ratings and stats",
        copy: "Feedback and performance exports need a statistics endpoint.",
      },
    ];

    return (
      <AppShell
        title={`Faculty dashboard, ${user?.name || "there"}`}
        subtitle="Manage availability, session flow, and doubt solving from a single workspace."
        actions={
          <div className="page-actions">
            <Link className="primary-button" to="/create-slots">
              Set availability
            </Link>
            <Link className="ghost-button" to="/slots">
              View bookings
            </Link>
          </div>
        }
      >
        {error ? <p className="status-banner status-error">{error}</p> : null}

        <section className="stats-grid">
          {facultyStats.map((card) => (
            <article key={card.label} className={`stat-card stat-card-${card.tone}`}>
              <p>{card.label}</p>
              <strong>{card.value}</strong>
            </article>
          ))}
        </section>

        <section className="dashboard-grid">
          <article className="feature-card">
            <p className="eyebrow">Live slot builder</p>
            <h3>Set availability and auto-generate slots</h3>
            <p>Use the slot builder to define a date, start time, end time, and duration before publishing your range.</p>
            <Link className="ghost-button anchor-button" to="/create-slots">
              Open slot builder
            </Link>
          </article>

          <article className="feature-card accent-card">
            <p className="eyebrow">Session control</p>
            <h3>Busy mode, join button, and presence indicator</h3>
            <p>Online, Idle, Offline, and one-minute no-show handling belong here once the backend timer is connected.</p>
          </article>
        </section>

        <section className="dashboard-collections-grid">
          <article className="section-card">
            <div className="section-header">
              <div>
                <p className="eyebrow">Bookings</p>
                <h3>View bookings in calendar view</h3>
              </div>
            </div>
            <div className="compact-list">
              {facultyUpcoming.length ? (
                facultyUpcoming.slice(0, 8).map((booking) => (
                  <article key={booking._id} className="compact-list-item">
                    <strong>{booking.timeLabel || booking.startTime}</strong>
                    <p>{booking.studentName || booking.studentEmail || "Student not listed"}</p>
                  </article>
                ))
              ) : (
                <p className="empty-state">No upcoming bookings yet.</p>
              )}
            </div>
          </article>

          <article className="section-card">
            <div className="section-header">
              <div>
                <p className="eyebrow">Teaching toolkit</p>
                <h3>Solve doubts with your preferred method</h3>
              </div>
            </div>
            <div className="compact-list compact-list-tight">
              {facultyCards.map((item) => (
                <div key={item.title} className="module-pill">
                  <strong>{item.title}</strong>
                  <p>{item.copy}</p>
                </div>
              ))}
            </div>
          </article>
        </section>
      </AppShell>
    );
  }

  const studentCards = [
    {
      title: "View live available slots in real time",
      copy: `${formatCountLabel(availableSlots.length, "available slot")}.`,
    },
    {
      title: "Slot demand indicator",
      copy: bookedSlots.length > availableSlots.length ? "High" : bookedSlots.length > 0 ? "Medium" : "Low",
    },
    {
      title: "Filter slots by faculty, subject, and time",
      copy: "Filter controls should connect to the slots API and query state.",
    },
    {
      title: "Book slots for 10 or 15 minutes",
      copy: "Duration selection belongs to the booking flow.",
    },
    {
      title: "Two-faculty booking rule",
      copy: "Backend must allow two different faculty bookings if both are available.",
    },
    {
      title: "Smart recommendations",
      copy: "Least waiting time and best faculty suggestions need ranking logic.",
    },
    {
      title: "Waiting list",
      copy: "Auto-assignment on cancellation needs a waitlist service.",
    },
    {
      title: "Join session countdown",
      copy: "Countdown timer can start when a booking is confirmed.",
    },
    {
      title: "Submit doubts",
      copy: "Text and voice submission should be connected to a doubt intake route.",
    },
    {
      title: "Feedback system",
      copy: "Anonymous feedback needs a feedback API.",
    },
    {
      title: "Shared knowledge base",
      copy: "Solved doubts need a searchable knowledge base.",
    },
    {
      title: "Priority score and gamification",
      copy: "Attendance, discipline, badges, and streaks need student activity tracking.",
    },
  ];

  return (
    <AppShell
      title={`Student dashboard, ${user?.name || "there"}`}
      subtitle="Discover live slots, book faster, and keep your doubt history and attendance in one place."
      actions={
        <div className="page-actions">
          <Link className="primary-button" to="/slots">
            Book slots
          </Link>
          <Link className="ghost-button" to="/dashboard">
            Refresh overview
          </Link>
        </div>
      }
    >
      {error ? <p className="status-banner status-error">{error}</p> : null}

      <section className="stats-grid">
        {studentStats.map((card) => (
          <article key={card.label} className={`stat-card stat-card-${card.tone}`}>
            <p>{card.label}</p>
            <strong>{card.value}</strong>
          </article>
        ))}
      </section>

      <section className="dashboard-grid">
        <article className="feature-card">
          <p className="eyebrow">Next booking</p>
          <h3>{nextBooking ? nextBooking.timeLabel : "No session booked yet"}</h3>
          <p>
            {nextBooking
              ? `${nextBooking.dateLabel} with ${nextBooking.facultyName || "your faculty"}`
              : "Open the slots page to book a live session."}
          </p>
          {role === "STUDENT" && nextBooking ? (
            <button
              type="button"
              className="ghost-button"
              onClick={() => handleJoinMeeting(nextBooking)}
              disabled={meetingBusyBookingId === nextBooking._id}
            >
              {meetingBusyBookingId === nextBooking._id ? "Joining..." : "Join session"}
            </button>
          ) : nextBooking?.meetingLink ? (
            <a className="ghost-button anchor-button" href={nextBooking.meetingLink} target="_blank" rel="noreferrer">
              Join session
            </a>
          ) : null}
        </article>

        <article className="feature-card accent-card">
          <p className="eyebrow">Booking rules</p>
          <h3>No double booking and auto-lock after booking</h3>
          <p>One-minute no-show handling, waitlist rules, and penalties depend on the backend booking policies you wire next.</p>
        </article>
      </section>

      <section className="dashboard-collections-grid">
        <article className="section-card">
          <div className="section-header">
            <div>
              <p className="eyebrow">Live slots</p>
              <h3>View and search available sessions</h3>
            </div>
          </div>
          <div className="compact-list">
            {availableSlots.length ? (
              availableSlots.slice(0, 8).map((slot) => (
                <article key={slot._id} className="compact-list-item">
                  <strong>{slot.timeLabel || slot.startTime}</strong>
                  <p>{slot.facultyName || slot.facultyEmail || "Faculty not listed"}</p>
                </article>
              ))
            ) : (
              <p className="empty-state">No open slots are available right now.</p>
            )}
          </div>
        </article>

        <article className="section-card">
          <div className="section-header">
            <div>
              <p className="eyebrow">Student toolkit</p>
              <h3>Search solved doubts before booking</h3>
            </div>
          </div>
          <div className="compact-list compact-list-tight">
            {studentCards.map((item) => (
              <div key={item.title} className="module-pill">
                <strong>{item.title}</strong>
                <p>{item.copy}</p>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="section-card">
        <div className="section-header">
          <div>
            <p className="eyebrow">Recent activity</p>
            <h3>Your booked sessions</h3>
          </div>
        </div>

        <div className="booking-list">
          {studentUpcoming.length ? (
            studentUpcoming.slice(0, 6).map((booking) => (
              <article key={booking._id} className="booking-row">
                <div>
                  <strong>{booking.timeLabel}</strong>
                  <p>{booking.dateLabel} | {booking.facultyName || "Faculty not listed"}</p>
                </div>
                <div className="booking-row-actions">
                  {role === "STUDENT" ? (
                    <button
                      type="button"
                      className="tag-button"
                      onClick={() => handleJoinMeeting(booking)}
                      disabled={meetingBusyBookingId === booking._id}
                    >
                      {meetingBusyBookingId === booking._id ? "Joining..." : "Join Meet"}
                    </button>
                  ) : booking.meetingLink ? (
                    <a href={booking.meetingLink} target="_blank" rel="noreferrer" className="tag-button">
                      Join Meet
                    </a>
                  ) : (
                    <span className="tag-muted">Meeting link pending</span>
                  )}
                </div>
              </article>
            ))
          ) : (
            <p className="empty-state">No bookings yet. Your first session will appear here.</p>
          )}
        </div>
      </section>
    </AppShell>
  );
}

export default DashboardPage;

import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/AppShell";
import api from "../services/api";
import { getUser } from "../services/session";
import { getRealtimeSocket } from "../services/realtime";

function SlotsPage() {
  const user = getUser();
  const isAdmin = user?.role === "ADMIN";
  const isStudent = user?.role === "STUDENT";
  const [slots, setSlots] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loadingId, setLoadingId] = useState("");
  const [meetingLoadingId, setMeetingLoadingId] = useState("");
  const [adminStatusFilter, setAdminStatusFilter] = useState("all");
  const [adminFacultyFilter, setAdminFacultyFilter] = useState("");
  const [adminDateFilter, setAdminDateFilter] = useState("");
  const [studentTimeQuery, setStudentTimeQuery] = useState("");
  const [studentTimePreset, setStudentTimePreset] = useState("all");

  const getEnrolledCount = (slot) => {
    if (typeof slot.enrolledCount === "number") {
      return slot.enrolledCount;
    }

    if (Array.isArray(slot.enrolledStudents)) {
      return slot.enrolledStudents.length;
    }

    if (typeof slot.bookingsCount === "number") {
      return slot.bookingsCount;
    }

    return slot.isBooked ? 1 : 0;
  };

  const getTimeBucket = (slot) => {
    const timeLabel = `${slot.timeLabel || slot.startTime || ""}`.toLowerCase();

    if (/\b(6|7|8|9|10|11)\s*(am|a\.m\.)\b/.test(timeLabel) || /\bmorning\b/.test(timeLabel)) {
      return "morning";
    }

    if (/\b(12|1|2|3|4|5)\s*(pm|p\.m\.)\b/.test(timeLabel) || /\bafternoon\b/.test(timeLabel)) {
      return "afternoon";
    }

    if (/\b(6|7|8|9)\s*(pm|p\.m\.)\b/.test(timeLabel) || /\bevening\b/.test(timeLabel)) {
      return "evening";
    }

    if (/\b(10|11|12)\s*(pm|p\.m\.)\b/.test(timeLabel) || /\bnight\b/.test(timeLabel)) {
      return "night";
    }

    return "all";
  };

  const fetchSlots = async () => {
    try {
      const response = await api.get("/api/slots");
      setSlots(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to fetch slots.");
    }
  };

  useEffect(() => {
    fetchSlots();

    const socket = getRealtimeSocket();
    const refetch = () => fetchSlots();

    socket.on("slots:updated", refetch);
    socket.on("waitlist:updated", refetch);
    socket.on("waitlist:promoted", refetch);
    socket.on("bookings:updated", refetch);

    return () => {
      socket.off("slots:updated", refetch);
      socket.off("waitlist:updated", refetch);
      socket.off("waitlist:promoted", refetch);
      socket.off("bookings:updated", refetch);
    };
  }, []);

  const sortedSlots = useMemo(
    () =>
      [...slots].sort((first, second) => new Date(first.startTime) - new Date(second.startTime)),
    [slots]
  );

  const adminFilteredSlots = useMemo(() => {
    if (!isAdmin) {
      return sortedSlots;
    }

    return sortedSlots.filter((slot) => {
      if (adminStatusFilter === "available" && slot.isBooked) {
        return false;
      }

      if (adminStatusFilter === "booked" && !slot.isBooked) {
        return false;
      }

      const facultyText = `${slot.facultyName || ""} ${slot.facultyEmail || ""}`.toLowerCase();
      if (adminFacultyFilter.trim() && !facultyText.includes(adminFacultyFilter.trim().toLowerCase())) {
        return false;
      }

      if (adminDateFilter && slot.dateLabel !== adminDateFilter) {
        return false;
      }

      return true;
    });
  }, [isAdmin, sortedSlots, adminStatusFilter, adminFacultyFilter, adminDateFilter]);

  const studentFilteredSlots = useMemo(() => {
    if (!isStudent) {
      return sortedSlots;
    }

    const query = studentTimeQuery.trim().toLowerCase();

    return sortedSlots.filter((slot) => {
      if (studentTimePreset !== "all" && getTimeBucket(slot) !== studentTimePreset) {
        return false;
      }

      if (!query) {
        return true;
      }

      const searchableText = `${slot.timeLabel || ""} ${slot.dateLabel || ""} ${slot.facultyName || ""} ${slot.facultyEmail || ""} ${slot.location || ""} ${slot.startTime || ""}`.toLowerCase();
      return searchableText.includes(query);
    });
  }, [isStudent, sortedSlots, studentTimeQuery, studentTimePreset]);

  const liveAvailableCount = useMemo(() => sortedSlots.filter((slot) => !slot.isBooked).length, [sortedSlots]);
  const liveBookedCount = useMemo(() => sortedSlots.filter((slot) => slot.isBooked).length, [sortedSlots]);

  const handleBook = async (slotId) => {
    setLoadingId(slotId);
    setMessage("");
    setError("");

    try {
      const response = await api.post("/api/slots/book", { slotId });
      if (response.status === 202 || response.data?.waitlist) {
        setMessage(response.data?.message || "Slot is full, you were added to waitlist.");
      } else {
        setMessage("Slot booked. Your live Google Meet access will appear when class starts.");
      }
      await fetchSlots();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to book that slot.");
    } finally {
      setLoadingId("");
    }
  };

  const handleClear = async () => {
    setMessage("");
    setError("");

    try {
      await api.delete("/api/slots/clear");
      setMessage("All of your created slots have been cleared.");
      await fetchSlots();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to clear slots.");
    }
  };

  const handleStartMeeting = async (slot) => {
    setMeetingLoadingId(slot._id);
    setMessage("");
    setError("");

    try {
      const response = await api.post("/api/meetings/start", {
        slotId: slot._id,
        waitingRoomEnabled: true,
      });

      if (response.data?.redirectUrl) {
        window.open(response.data.redirectUrl, "_blank", "noopener,noreferrer");
      }

      setMessage(response.data?.message || "Meeting started.");
      await fetchSlots();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to start Google Meet.");
    } finally {
      setMeetingLoadingId("");
    }
  };

  const handleJoinMeeting = async (slot) => {
    setMeetingLoadingId(slot._id);
    setMessage("");
    setError("");

    try {
      const response = await api.post("/api/meetings/join", {
        slotId: slot._id,
      });

      if (response.data?.redirectUrl) {
        window.open(response.data.redirectUrl, "_blank", "noopener,noreferrer");
      }

      setMessage(response.data?.message || "Joining live class...");
      await fetchSlots();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Class has not started yet.");
    } finally {
      setMeetingLoadingId("");
    }
  };

  return (
    <AppShell
      title={user?.role === "FACULTY" ? "Session control room" : "Choose your next session"}
      subtitle={
        user?.role === "FACULTY"
          ? "Review the slots you created and the sessions already claimed."
          : isAdmin
            ? "Monitor all slots in a compact admin list view."
            : "Pick an available time and move straight into live booking."
      }
      actions={
        user?.role === "FACULTY" ? (
          <div className="page-actions">
            <Link className="primary-button" to="/create-slots">
              Create slots
            </Link>
            <button className="ghost-button" onClick={handleClear}>
              Clear mine
            </button>
          </div>
        ) : null
      }
    >
      {message ? <p className="status-banner status-success">{message}</p> : null}
      {error ? <p className="status-banner status-error">{error}</p> : null}

      {isAdmin ? (
        <section className="section-card">
          <div className="section-header">
            <div>
              <p className="eyebrow">Admin Slot Registry</p>
              <h3>All slots in list view</h3>
            </div>
          </div>

          <div className="admin-slot-toolbar">
            <div className="admin-slot-filters">
              <select value={adminStatusFilter} onChange={(event) => setAdminStatusFilter(event.target.value)}>
                <option value="all">All statuses</option>
                <option value="available">Available</option>
                <option value="booked">Booked</option>
              </select>
              <input
                className="slot-filter-input"
                value={adminFacultyFilter}
                onChange={(event) => setAdminFacultyFilter(event.target.value)}
                placeholder="Filter by faculty name/email"
              />
              <input type="date" value={adminDateFilter} onChange={(event) => setAdminDateFilter(event.target.value)} />
            </div>

            <div className="slot-list-summary">
              <span>Total: {sortedSlots.length}</span>
              <span>Live Available: {liveAvailableCount}</span>
              <span>Booked: {liveBookedCount}</span>
            </div>
          </div>

          <div className="slot-list">
            {adminFilteredSlots.length ? (
              adminFilteredSlots.map((slot) => (
                <article key={slot._id} className="slot-list-row">
                  <div>
                    <span className={slot.isBooked ? "slot-status booked" : "slot-status available"}>
                      {slot.isBooked ? "Booked" : "Available"}
                    </span>
                  </div>

                  <div>
                    <strong>{slot.timeLabel}</strong>
                    <p>{slot.dateLabel}</p>
                  </div>

                  <div>
                    <strong>{slot.facultyName}</strong>
                    <p>Students enrolled: {getEnrolledCount(slot)}</p>
                  </div>

                  <div>
                    <strong>{slot.location}</strong>
                    <p>{slot.bookedByName ? `Booked by ${slot.bookedByName}` : "Not booked"}</p>
                  </div>

                  <div className="slot-list-actions">
                    {slot.meetingLink ? (
                      <a href={slot.meetingLink} className="ghost-button anchor-button" target="_blank" rel="noreferrer">
                        Open meeting link
                      </a>
                    ) : slot.isBooked ? (
                      <span className="tag-muted">Booked session ready for faculty to start</span>
                    ) : (
                      <span className="tag-muted">Google Meet will appear when the slot is started</span>
                    )}
                  </div>
                </article>
              ))
            ) : (
              <p className="empty-state">No slots matched your filters.</p>
            )}
          </div>
        </section>
      ) : (
        <section className="slot-grid">
          {isStudent ? (
            <div className="student-slot-toolbar section-card">
              <div className="section-header student-slot-toolbar-header">
                <div>
                  <p className="eyebrow">Student time finder</p>
                  <h3>Search slots by time</h3>
                </div>
                <span className="tag-muted">{studentFilteredSlots.length} visible</span>
              </div>

              <div className="student-slot-filters">
                <input
                  className="slot-filter-input"
                  value={studentTimeQuery}
                  onChange={(event) => setStudentTimeQuery(event.target.value)}
                  placeholder="Search time, date, faculty, or place"
                />

                <div className="student-time-presets" role="group" aria-label="Time of day filters">
                  {[
                    ["all", "All"],
                    ["morning", "Morning"],
                    ["afternoon", "Afternoon"],
                    ["evening", "Evening"],
                    ["night", "Night"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      className={studentTimePreset === value ? "time-chip active" : "time-chip"}
                      onClick={() => setStudentTimePreset(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {(isStudent ? studentFilteredSlots : sortedSlots).length ? (
            (isStudent ? studentFilteredSlots : sortedSlots).map((slot) => {
              const isOwner = user?.email === slot.facultyEmail;
              const canBook = !slot.isBooked && user?.role === "STUDENT";
              const isBookedByCurrentStudent = user?.role === "STUDENT" && slot.isBooked && slot.bookedBy === user?.email;

              return (
                <article key={slot._id} className="slot-card">
                  <div className="slot-card-top">
                    <span className={slot.isBooked ? "slot-status booked" : "slot-status available"}>
                      {slot.isBooked ? "Booked" : "Available"}
                    </span>
                    <strong>{slot.timeLabel}</strong>
                  </div>

                  <p className="slot-date">{slot.dateLabel}</p>
                  <h3>{slot.facultyName}</h3>
                  <p>{slot.location}</p>
                  <p>Students enrolled: {getEnrolledCount(slot)}</p>

                  {slot.bookedByName ? (
                    <p className="slot-meta">Booked by {slot.bookedByName}</p>
                  ) : (
                    <p className="slot-meta">No student has claimed this session yet.</p>
                  )}

                  <div className="slot-actions">
                    {canBook ? (
                      <button
                        className="primary-button"
                        onClick={() => handleBook(slot._id)}
                        disabled={loadingId === slot._id}
                      >
                        {loadingId === slot._id ? "Booking..." : "Book this slot"}
                      </button>
                    ) : null}

                    {slot.isBooked && isOwner ? (
                      <button
                        type="button"
                        className="primary-button"
                        onClick={() => handleStartMeeting(slot)}
                        disabled={meetingLoadingId === slot._id}
                      >
                        {meetingLoadingId === slot._id ? "Starting..." : "Start Meeting"}
                      </button>
                    ) : isBookedByCurrentStudent ? (
                      <button
                        type="button"
                        className="primary-button"
                        onClick={() => handleJoinMeeting(slot)}
                        disabled={meetingLoadingId === slot._id}
                      >
                        {meetingLoadingId === slot._id ? "Joining..." : "Join Class"}
                      </button>
                    ) : slot.meetingLink ? (
                      <a href={slot.meetingLink} className="ghost-button anchor-button" target="_blank" rel="noreferrer">
                        {slot.isBooked || isOwner ? "Open meeting link" : "Preview link"}
                      </a>
                    ) : (
                      <span className="tag-muted">Google Meet will be created when the faculty starts the session</span>
                    )}
                  </div>
                </article>
              );
            })
          ) : (
            <div className="section-card">
              <p className="empty-state">
                No slots exist yet. {user?.role === "FACULTY" ? "Create a fresh range to get started." : "Check back after a teacher publishes availability."}
              </p>
            </div>
          )}
        </section>
      )}
    </AppShell>
  );
}

export default SlotsPage;

import React, { useEffect, useState } from "react";
import AppShell from "../components/AppShell";
import BookingCard from "../components/BookingCard";
import api from "../services/api";
import { getUser } from "../services/session";
import { getRealtimeSocket } from "../services/realtime";

function MyBookingsPage() {
  const user = getUser();
  const [bookings, setBookings] = useState([]);
  const [waitlist, setWaitlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchBookings = async () => {
    try {
      const response = await api.get("/api/bookings/me");
      setBookings(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to fetch bookings");
    } finally {
      setLoading(false);
    }
  };

  const fetchWaitlist = async () => {
    if (user?.role !== "STUDENT") {
      setWaitlist([]);
      return;
    }

    try {
      const response = await api.get("/api/waitlist/me");
      setWaitlist(response.data || []);
    } catch (requestError) {
      setWaitlist([]);
    }
  };

  useEffect(() => {
    fetchBookings();
    fetchWaitlist();

    const socket = getRealtimeSocket();
    const syncAll = () => {
      fetchBookings();
      fetchWaitlist();
    };

    socket.on("slots:updated", syncAll);
    socket.on("waitlist:updated", syncAll);
    socket.on("waitlist:promoted", syncAll);
    socket.on("bookings:updated", syncAll);
    socket.on("meetings:updated", syncAll);

    return () => {
      socket.off("slots:updated", syncAll);
      socket.off("waitlist:updated", syncAll);
      socket.off("waitlist:promoted", syncAll);
      socket.off("bookings:updated", syncAll);
      socket.off("meetings:updated", syncAll);
    };
  }, []);

  const upcomingBookings = bookings.filter((b) => new Date(b.startTime) >= new Date());
  const pastBookings = bookings.filter((b) => new Date(b.startTime) < new Date());

  return (
    <AppShell>
      <div className="site-main">
        <div className="page-header">
          <div>
            <p className="eyebrow">My Schedule</p>
            <h2>Your Bookings</h2>
          </div>
        </div>

        {error && <p className="status-banner status-error">{error}</p>}
        <p className="status-banner status-info">Google Meet automation is active. Faculty can start instantly and students join the same live room.</p>

        {loading ? (
          <p style={{ color: "var(--muted)", textAlign: "center", padding: "40px" }}>Loading bookings...</p>
        ) : upcomingBookings.length > 0 ? (
          <>
            <div style={{ marginTop: "24px", marginBottom: "40px" }}>
              <h3 style={{ marginBottom: "16px" }}>Upcoming Sessions</h3>
              <div style={{ display: "grid", gap: "16px" }}>
                {upcomingBookings.map((booking) => (
                  <BookingCard
                    key={booking._id}
                    booking={booking}
                    studentView={user?.role === "STUDENT"}
                    onBookingUpdated={() => {
                      fetchBookings();
                      fetchWaitlist();
                    }}
                  />
                ))}
              </div>
            </div>

            {pastBookings.length > 0 && (
              <div>
                <h3 style={{ marginBottom: "16px", color: "var(--muted)" }}>Past Sessions</h3>
                <div style={{ display: "grid", gap: "12px", opacity: 0.6 }}>
                  {pastBookings.map((booking) => (
                    <BookingCard
                      key={booking._id}
                      booking={booking}
                      studentView={user?.role === "STUDENT"}
                      onBookingUpdated={fetchBookings}
                    />
                  ))}
                </div>
              </div>
            )}

            {user?.role === "STUDENT" && waitlist.length > 0 ? (
              <div style={{ marginTop: "26px" }}>
                <h3 style={{ marginBottom: "12px" }}>Waitlist Queue</h3>
                <div className="compact-list">
                  {waitlist.map((item) => (
                    <article key={item._id} className="compact-list-item">
                      <strong>Position #{item.position}</strong>
                      <p>{item.facultyEmail}</p>
                      <p>Status: {item.status}</p>
                    </article>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <div style={{ textAlign: "center", padding: "60px 20px", color: "var(--muted)" }}>
            <p>No bookings yet. Browse available slots to get started.</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default MyBookingsPage;

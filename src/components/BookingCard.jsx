import React, { useEffect, useMemo, useState } from "react";
import api from "../services/api";
import { getUser } from "../services/session";

function BookingCard({ booking, studentView = false, onBookingUpdated }) {
  const user = getUser();
  const [actionLoading, setActionLoading] = useState(false);
  const [meetingBusy, setMeetingBusy] = useState(false);
  const [meetingState, setMeetingState] = useState({ status: "NOT_STARTED", waitingRoomEnabled: true });
  const [message, setMessage] = useState("");

  const isHost = useMemo(
    () => user?.role === "ADMIN" || (user?.role === "FACULTY" && user?.email === booking.facultyEmail),
    [user?.role, user?.email, booking.facultyEmail]
  );

  const loadMeetingState = async () => {
    try {
      const response = await api.get(`/api/meetings/by-booking/${booking._id}`);
      setMeetingState(response.data || { status: "NOT_STARTED", waitingRoomEnabled: true });
    } catch (error) {
      setMeetingState({ status: "NOT_STARTED", waitingRoomEnabled: true });
    }
  };

  useEffect(() => {
    loadMeetingState();
  }, [booking._id]);

  const meetingLink = meetingState?.meetingLink || booking.meetingLink;
  const timeUntilMeeting = new Date(booking.startTime) - new Date();
  const minutesUntil = Math.floor(timeUntilMeeting / 60000);
  const isUpcoming = minutesUntil > 0 && minutesUntil <= 60;
  const meetingStatus = meetingState?.status || "NOT_STARTED";
  const isStudentParticipant = user?.role === "STUDENT" && user?.email === booking.studentEmail;

  const openMeeting = (url) => {
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCancelBooking = async () => {
    setActionLoading(true);
    setMessage("");
    try {
      const response = await api.post(`/api/bookings/${booking._id}/cancel`);
      setMessage(response.data?.message || "Booking cancelled.");
      if (onBookingUpdated) {
        onBookingUpdated();
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to cancel booking");
    } finally {
      setActionLoading(false);
    }
  };

  const handleNoShow = async () => {
    setActionLoading(true);
    setMessage("");
    try {
      const response = await api.post(`/api/bookings/${booking._id}/no-show`, {
        absentRole: "STUDENT",
        minutesLate: 1,
      });
      setMessage(response.data?.message || "No-show recorded.");
      if (onBookingUpdated) {
        onBookingUpdated();
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to mark no-show");
    } finally {
      setActionLoading(false);
    }
  };

  const handleStartMeeting = async () => {
    setMeetingBusy(true);
    setMessage("");
    try {
      const response = await api.post("/api/meetings/start", {
        bookingId: booking._id,
        waitingRoomEnabled: true,
      });
      setMeetingState(response.data?.meeting || meetingState);
      if (response.data?.redirectUrl) {
        openMeeting(response.data.redirectUrl);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to start meeting");
    } finally {
      setMeetingBusy(false);
    }
  };

  const handleJoinMeeting = async () => {
    setMeetingBusy(true);
    setMessage("");
    try {
      const response = await api.post("/api/meetings/join", { bookingId: booking._id });
      setMeetingState(response.data?.meeting || meetingState);
      if (response.data?.redirectUrl) {
        openMeeting(response.data.redirectUrl);
        return;
      }
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to join class right now");
      await loadMeetingState();
    } finally {
      setMeetingBusy(false);
    }
  };

  const handleEndMeeting = async () => {
    setMeetingBusy(true);
    setMessage("");
    try {
      const response = await api.post("/api/meetings/end", { bookingId: booking._id });
      setMeetingState(response.data?.meeting || { ...meetingState, status: "ENDED" });
      setMessage(response.data?.message || "Meeting ended");
    } catch (error) {
      setMessage(error.response?.data?.message || "Unable to end meeting");
    } finally {
      setMeetingBusy(false);
    }
  };

  return (
    <div className="booking-card">
      <div className="booking-header">
        <div>
          <p className="eyebrow">{studentView ? "Faculty" : "Student"}</p>
          <h4>{studentView ? booking.facultyName : booking.studentName}</h4>
          <p className="booking-time">{booking.timeLabel}</p>
          <p className={`meeting-state meeting-state-${meetingStatus.toLowerCase()}`}>Meeting: {meetingStatus.replace("_", " ")}</p>
        </div>
        {isUpcoming && <span className="live-badge">Starting in {minutesUntil}m</span>}
      </div>

      <div className="booking-meeting">
        {isHost || user?.role === "ADMIN" ? (
          <a
            href={meetingLink}
            target="_blank"
            rel="noopener noreferrer"
            className="open-meet-link"
          >
            Open Google Meet
          </a>
        ) : isStudentParticipant ? (
          meetingStatus === "LIVE" ? (
            <button type="button" className="open-meet-link" onClick={handleJoinMeeting} disabled={meetingBusy}>
              {meetingBusy ? "Joining..." : "Join Class"}
            </button>
          ) : (
            <p className="no-meeting">
              {meetingStatus === "ENDED"
                ? "Class ended"
                : meetingState?.waitingRoomEnabled
                  ? "Waiting for faculty to start the class"
                  : "Class has not started yet"}
            </p>
          )
        ) : (
          <p className="no-meeting">No meeting link assigned</p>
        )}
      </div>

      <div className="booking-meeting-controls">
        {isHost ? (
          <>
            {meetingStatus !== "LIVE" ? (
              <button type="button" className="join-meeting-button" onClick={handleStartMeeting} disabled={meetingBusy}>
                {meetingBusy ? "Starting..." : "Start Meeting"}
              </button>
            ) : (
              <>
                <button type="button" className="join-meeting-button" onClick={handleJoinMeeting} disabled={meetingBusy}>
                  {meetingBusy ? "Joining..." : "Join Google Meet"}
                </button>
                <button type="button" className="calendar-sync-button" onClick={handleEndMeeting} disabled={meetingBusy}>
                  End Meeting
                </button>
              </>
            )}
          </>
        ) : (
          <>
            {meetingStatus === "LIVE" ? (
              <button type="button" className="join-meeting-button" onClick={handleJoinMeeting} disabled={meetingBusy}>
                {meetingBusy ? "Joining..." : "Join Class"}
              </button>
            ) : (
              <span className="tag-muted">
                {meetingStatus === "ENDED"
                  ? "Class ended"
                  : meetingState?.waitingRoomEnabled
                    ? "Waiting room: faculty has not started yet"
                    : "Class has not started yet"}
              </span>
            )}
          </>
        )}
      </div>

      <div className="booking-actions">
        {booking.status === "BOOKED" ? (
          <button
            type="button"
            className="calendar-sync-button"
            onClick={handleCancelBooking}
            disabled={actionLoading}
          >
            {actionLoading ? "Working..." : "Cancel Booking"}
          </button>
        ) : null}

        {user?.role === "FACULTY" && booking.status === "BOOKED" ? (
          <button
            type="button"
            className="calendar-sync-button"
            onClick={handleNoShow}
            disabled={actionLoading}
          >
            {actionLoading ? "Working..." : "Mark Student No-show"}
          </button>
        ) : null}

        {message && <p className={message.includes("✓") || /ended|started/i.test(message) ? "success" : "error"}>{message}</p>}
      </div>
    </div>
  );
}

export default BookingCard;

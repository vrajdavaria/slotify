import React from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/AppShell";

function LiveClassPage() {
  const meetingUrl = "";

  return (
    <AppShell
      title="Live Class Room"
      subtitle="Open the Google Meet link from your booking to join the live session."
      actions={
        <div className="page-actions">
          <Link className="ghost-button" to="/my-bookings">
            Back to bookings
          </Link>
        </div>
      }
    >
      <section className="section-card live-class-shell">
        <p className="status-banner status-info">
          Google Meet launches from your booking card when the class starts. If it did not open, return to My Bookings and use the Join Google Meet button.
        </p>
      </section>
    </AppShell>
  );
}

export default LiveClassPage;

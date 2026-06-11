import React from "react";
import AppShell from "../components/AppShell";

const resources = [
  {
    title: "Google Meet Quick Join",
    detail: "Open My Bookings to launch your meeting instantly from inside the platform.",
  },
  {
    title: "Calendar Workflow",
    detail: "Use Open Calendar Invite to add sessions directly to Google Calendar with reminders.",
  },
  {
    title: "Student Booking Rules",
    detail: "Choose non-overlapping slots and keep your schedule clear to avoid no-show penalties.",
  },
  {
    title: "Faculty Session Prep",
    detail: "Publish slot ranges with 10 or 15 minute segments and keep your meeting links active.",
  },
];

function ResourcesPage() {
  return (
    <AppShell title="Learning Resources" subtitle="Tools, reminders, and guidance for smoother doubt-solving sessions.">
      <section className="dashboard-collections-grid reveal-on-scroll">
        {resources.map((item) => (
          <article key={item.title} className="section-card compact-list-item">
            <strong>{item.title}</strong>
            <p>{item.detail}</p>
          </article>
        ))}
      </section>
    </AppShell>
  );
}

export default ResourcesPage;

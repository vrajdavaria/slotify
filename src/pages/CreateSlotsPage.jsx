import React, { useState } from "react";
import { Navigate } from "react-router-dom";
import AppShell from "../components/AppShell";
import api from "../services/api";
import { DEMO_ACCOUNTS } from "../services/demoAccounts";
import { getUser, saveSession } from "../services/session";

const initialForm = {
  date: "",
  start: "",
  end: "",
  durationMinutes: 15,
  meetingLink: "",
  location: "Google Meet / Online",
};

function CreateSlotsPage() {
  const user = getUser();
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user?.role !== "FACULTY") {
    return <Navigate to="/dashboard" replace />;
  }

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await api.post("/api/slots/create-range", form);
      setMessage(`${response.data.slots.length} slots created and ready to book.`);
      setForm(initialForm);
    } catch (requestError) {
      if (requestError.response?.status === 401 && user?.role && DEMO_ACCOUNTS[user.role]) {
        try {
          const creds = DEMO_ACCOUNTS[user.role];
          const loginResponse = await api.post("/api/auth/login", {
            email: creds.email,
            password: creds.password,
            role: user.role,
          });
          saveSession(loginResponse.data);

          const retryResponse = await api.post("/api/slots/create-range", form);
          setMessage(`${retryResponse.data.slots.length} slots created and ready to book.`);
          setForm(initialForm);
          return;
        } catch (retryError) {
          setError(retryError.response?.data?.message || "Session refreshed but slot publish failed.");
          return;
        }
      }

      if (requestError.response?.status === 503) {
        setError(
          requestError.response?.data?.message ||
            "Backend database is offline. Check MongoDB Atlas IP whitelist and restart backend."
        );
      } else if (!requestError.response) {
        setError("Cannot reach backend server. Ensure backend is running on port 5000.");
      } else {
        setError(requestError.response?.data?.message || "Unable to create slots.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell
      title="Create your availability"
      subtitle="Design slot ranges with a meeting link and a clean handoff for every student."
    >
      <section className="form-layout">
        <form className="section-card form-card" onSubmit={handleSubmit}>
          <div>
            <p className="eyebrow">Slot builder</p>
            <h3>Publish a focused schedule block</h3>
          </div>

          <label className="field-group">
            <span>Date</span>
            <input type="date" name="date" value={form.date} onChange={updateField} required />
          </label>

          <div className="field-row">
            <label className="field-group">
              <span>Start time</span>
              <input type="time" name="start" value={form.start} onChange={updateField} required />
            </label>

            <label className="field-group">
              <span>End time</span>
              <input type="time" name="end" value={form.end} onChange={updateField} required />
            </label>
          </div>

          <label className="field-group">
            <span>Duration per slot (minutes)</span>
            <input
              type="number"
              min="5"
              step="5"
              name="durationMinutes"
              value={form.durationMinutes}
              onChange={updateField}
              required
            />
          </label>

          <label className="field-group">
            <span>Meeting link</span>
            <input
              type="url"
              name="meetingLink"
              value={form.meetingLink}
              onChange={updateField}
              placeholder="Optional: Google Meet link"
            />
          </label>

          <label className="field-group">
            <span>Location label</span>
            <input
              name="location"
              value={form.location}
              onChange={updateField}
              placeholder="Online / Room number"
            />
          </label>

          {message ? <p className="status-banner status-success">{message}</p> : null}
          {error ? <p className="status-banner status-error">{error}</p> : null}

          <button className="primary-button primary-button-wide" type="submit" disabled={loading}>
            {loading ? "Creating..." : "Publish slot range"}
          </button>
        </form>

        <aside className="section-card info-card">
          <p className="eyebrow">Integration note</p>
          <h3>Google Meet can be created from the Start Meeting button.</h3>
          <p>
            Leave the meeting link blank if you want the system to create the Google Meet when class starts.
            The Start Meeting button opens the live Google Meet session directly.
          </p>
        </aside>
      </section>
    </AppShell>
  );
}

export default CreateSlotsPage;

import { useState, useEffect, useCallback } from 'react';
import api from '../api/client';
import ReadingForm from '../components/ReadingForm';
import ReportCards from '../components/ReportCards';
import GlucoseChart from '../components/GlucoseChart';

function getTodayLocal() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function Dashboard({ user, onLogout }) {
  const [selectedDate, setSelectedDate] = useState(getTodayLocal());
  const [reports, setReports] = useState(null);
  const [editingReading, setEditingReading] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchReports = useCallback(async (dateToFetch) => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/reports?date=${dateToFetch}`);
      setReports(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReports(selectedDate);
  }, [selectedDate, fetchReports]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this reading?')) return;
    try {
      await api.delete(`/readings/${id}`);
      if (editingReading?.id === id) setEditingReading(null);
      fetchReports(selectedDate);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete reading.');
    }
  };

  const handleSaved = (savedDate) => {
    setEditingReading(null);
    if (savedDate !== selectedDate) {
      setSelectedDate(savedDate);
    } else {
      fetchReports(selectedDate);
    }
  };

  const dailyReadings = reports?.daily?.readings || [];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">🩸 <strong>Sweety</strong></div>
        <div className="user-actions">
          <span>Hi, {user.name}</span>
          <button onClick={onLogout} className="btn-secondary btn-sm">Logout</button>
        </div>
      </header>

      <main className="container">
        <div className="date-bar card">
          <div>
            <h2>Glucose Overview</h2>
            <p className="subtitle">Select a date to view daily, month-to-date, and monthly reports</p>
          </div>
          <div className="date-picker-wrapper">
            <label htmlFor="report-date">Selected Date:</label>
            <input
              id="report-date"
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setEditingReading(null);
              }}
            />
          </div>
        </div>

        {error && <div className="error-banner">{error}</div>}

{loading ? (
  <p className="loading-text">Loading reports...</p>
) : (
  <>
    <ReportCards reports={reports} />
    <GlucoseChart trend={reports?.trend} />
  </>
)}


        <div className="main-grid">
          <ReadingForm
            selectedDate={selectedDate}
            editingReading={editingReading}
            onCancelEdit={() => setEditingReading(null)}
            onSaved={handleSaved}
          />

          <div className="card">
            <h3>Readings for {selectedDate} ({dailyReadings.length}/4)</h3>
            {dailyReadings.length === 0 ? (
              <div className="empty-state">
                No readings logged for this date yet. Add up to 4 readings using the form.
              </div>
            ) : (
              <ul className="readings-list">
                {dailyReadings.map((r) => (
                  <li key={r.id} className="reading-item">
                    <div>
                      <span className="slot-badge">{r.slot}</span>
                      <strong className="glucose-val">{r.value} mg/dl</strong>
                    </div>
                    <div className="item-actions">
                      <button
                        className="btn-secondary btn-sm"
                        onClick={() => setEditingReading(r)}
                      >
                        Edit
                      </button>
                      <button
                        className="btn-danger btn-sm"
                        onClick={() => handleDelete(r.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

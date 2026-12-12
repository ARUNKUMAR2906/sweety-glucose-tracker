import { useState, useEffect } from 'react';
import api from '../api/client';

const SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

export default function ReadingForm({ selectedDate, editingReading, onCancelEdit, onSaved }) {
  const [date, setDate] = useState(selectedDate);
  const [slot, setSlot] = useState(SLOTS[0]);
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingReading) {
      setDate(editingReading.reading_date);
      setSlot(editingReading.slot);
      setValue(String(editingReading.value));
      setError('');
    } else {
      setDate(selectedDate);
      setSlot(SLOTS[0]);
      setValue('');
      setError('');
    }
  }, [editingReading, selectedDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Client-side validation matching required exact messages
    if (value === '' || value === null) {
      setError('Please enter a glucose value.');
      return;
    }

    const num = Number(value);
    if (!Number.isInteger(num) || num < 40 || num > 600) {
      setError('Value must be between 40 and 600 mg/dl.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = { reading_date: date, slot, value: num };
      if (editingReading) {
        await api.put(`/readings/${editingReading.id}`, payload);
      } else {
        await api.post('/readings', payload);
      }
      setValue('');
      onSaved(date);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save reading.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <h3>{editingReading ? 'Edit Glucose Reading' : 'Add Glucose Reading'}</h3>

      {error && <div className="error-banner">{error}</div>}

      <form onSubmit={handleSubmit} className="reading-form">
        <div className="form-group">
          <label>Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label>Time Slot</label>
          <select value={slot} onChange={(e) => setSlot(e.target.value)}>
            {SLOTS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Glucose Value (mg/dl)</label>
          <input
            type="number"
            step="any"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="e.g. 110"
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : editingReading ? 'Update Reading' : 'Save Reading'}
          </button>
          {editingReading && (
            <button type="button" className="btn-secondary" onClick={onCancelEdit}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

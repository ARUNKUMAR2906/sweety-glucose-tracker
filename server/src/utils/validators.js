const VALID_SLOTS = [
  'Morning (fasting)',
  'After breakfast',
  'After lunch',
  'After dinner',
];

function getTodayIST() {
  // Returns YYYY-MM-DD in Asia/Kolkata timezone
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function validateReadingInput({ reading_date, slot, value }) {
  if (!reading_date || !/^\d{4}-\d{2}-\d{2}$/.test(reading_date)) {
    return 'Please select a valid date.';
  }

  if (reading_date > getTodayIST()) {
    return 'Date cannot be in the future.';
  }

  if (!slot || !VALID_SLOTS.includes(slot)) {
    return 'Please select a valid time slot.';
  }

  if (value === undefined || value === null || value === '') {
    return 'Please enter a glucose value.';
  }

  const numValue = Number(value);
  if (!Number.isInteger(numValue) || numValue < 40 || numValue > 600) {
    return 'Value must be between 40 and 600 mg/dl.';
  }

  return null;
}

module.exports = { VALID_SLOTS, validateReadingInput, getTodayIST };

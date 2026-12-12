const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const { getTodayIST } = require('../utils/validators');

const router = express.Router();
router.use(auth);

function getDateRanges(selectedDate) {
  const [yearStr, monthStr] = selectedDate.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr); // 1-12

  // Month-to-date: 1st of selected month -> selectedDate
  const mtdStart = `${yearStr}-${monthStr}-01`;
  const mtdEnd = selectedDate;

  // Previous month: 1st -> last day of previous month
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  const prevMonthStr = String(prevMonth).padStart(2, '0');
  const lastDayOfPrevMonth = new Date(prevYear, prevMonth, 0).getDate();

  const prevMonthStart = `${prevYear}-${prevMonthStr}-01`;
  const prevMonthEnd = `${prevYear}-${prevMonthStr}-${String(lastDayOfPrevMonth).padStart(2, '0')}`;

  return { mtdStart, mtdEnd, prevMonthStart, prevMonthEnd };
}

async function getStatsForRange(userId, startDate, endDate) {
  const result = await db.query(
    `SELECT
       COUNT(*)::int AS count,
       MAX(value) AS highest,
       MIN(value) AS lowest,
       ROUND(AVG(value), 1)::float AS average
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, startDate, endDate]
  );
  return result.rows[0];
}

// GET /api/reports?date=YYYY-MM-DD
router.get('/', async (req, res) => {
  try {
    const selectedDate = req.query.date || getTodayIST();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
      return res.status(400).json({ error: 'Invalid date format. Use YYYY-MM-DD.' });
    }

    const { mtdStart, mtdEnd, prevMonthStart, prevMonthEnd } = getDateRanges(selectedDate);

    const [dailyStats, dailyReadings, mtdStats, monthlyStats, trendRes] = await Promise.all([
      getStatsForRange(req.user.id, selectedDate, selectedDate),
      db.query(
        `SELECT id, reading_date, slot, value
         FROM readings
         WHERE user_id = $1 AND reading_date = $2
         ORDER BY CASE slot
           WHEN 'Morning (fasting)' THEN 1
           WHEN 'After breakfast' THEN 2
           WHEN 'After lunch' THEN 3
           WHEN 'After dinner' THEN 4
         END ASC`,
        [req.user.id, selectedDate]
      ),
      getStatsForRange(req.user.id, mtdStart, mtdEnd),
      getStatsForRange(req.user.id, prevMonthStart, prevMonthEnd),
      db.query(
        `SELECT
           reading_date AS date,
           ROUND(AVG(value), 1)::float AS average,
           MAX(value) AS highest,
           MIN(value) AS lowest
         FROM readings
         WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
         GROUP BY reading_date
         ORDER BY reading_date ASC`,
        [req.user.id, mtdStart, mtdEnd]
      ),
    ]);

    res.json({
      selectedDate,
      daily: {
        range: { start: selectedDate, end: selectedDate },
        ...dailyStats,
        readings: dailyReadings.rows,
      },
      monthToDate: {
        range: { start: mtdStart, end: mtdEnd },
        ...mtdStats,
      },
      monthly: {
        range: { start: prevMonthStart, end: prevMonthEnd },
        ...monthlyStats,
      },
      trend: trendRes.rows,
    });
  } catch (err) {
    console.error('Reports error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

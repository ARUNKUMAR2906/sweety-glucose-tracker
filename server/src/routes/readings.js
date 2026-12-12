const express = require('express');
const db = require('../db');
const auth = require('../middleware/auth');
const { validateReadingInput } = require('../utils/validators');

const router = express.Router();
router.use(auth);

// GET /api/readings?date=YYYY-MM-DD (optional filter)
router.get('/', async (req, res) => {
  try {
    const { date } = req.query;
    let query = `
      SELECT id, reading_date, slot, value, created_at
      FROM readings
      WHERE user_id = $1
    `;
    const params = [req.user.id];

    if (date) {
      query += ' AND reading_date = $2';
      params.push(date);
    }

    query += `
      ORDER BY reading_date DESC,
      CASE slot
        WHEN 'Morning (fasting)' THEN 1
        WHEN 'After breakfast' THEN 2
        WHEN 'After lunch' THEN 3
        WHEN 'After dinner' THEN 4
      END ASC
    `;

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Get readings error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/readings
router.post('/', async (req, res) => {
  try {
    const { reading_date, slot, value } = req.body;
    const validationError = validateReadingInput({ reading_date, slot, value });
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const existing = await db.query(
      'SELECT id, slot FROM readings WHERE user_id = $1 AND reading_date = $2',
      [req.user.id, reading_date]
    );

    if (existing.rows.some((r) => r.slot === slot)) {
      return res
        .status(400)
        .json({ error: `You already have an ${slot} reading for this date.` });
    }

    if (existing.rows.length >= 4) {
      return res.status(400).json({ error: 'You can add only 4 readings per day.' });
    }

    const result = await db.query(
      `INSERT INTO readings (user_id, reading_date, slot, value)
       VALUES ($1, $2, $3, $4)
       RETURNING id, reading_date, slot, value, created_at`,
      [req.user.id, reading_date, slot, Number(value)]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Create reading error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/readings/:id
router.put('/:id', async (req, res) => {
  try {
    const readingId = Number(req.params.id);
    const { reading_date, slot, value } = req.body;

    const validationError = validateReadingInput({ reading_date, slot, value });
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    // Verify ownership
    const current = await db.query(
      'SELECT id FROM readings WHERE id = $1 AND user_id = $2',
      [readingId, req.user.id]
    );
    if (current.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    // Check conflicts excluding this reading
    const others = await db.query(
      'SELECT id, slot FROM readings WHERE user_id = $1 AND reading_date = $2 AND id != $3',
      [req.user.id, reading_date, readingId]
    );

    if (others.rows.some((r) => r.slot === slot)) {
      return res
        .status(400)
        .json({ error: `You already have an ${slot} reading for this date.` });
    }

    if (others.rows.length >= 4) {
      return res.status(400).json({ error: 'You can add only 4 readings per day.' });
    }

    const result = await db.query(
      `UPDATE readings
       SET reading_date = $1, slot = $2, value = $3
       WHERE id = $4 AND user_id = $5
       RETURNING id, reading_date, slot, value, created_at`,
      [reading_date, slot, Number(value), readingId, req.user.id]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Update reading error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/readings/:id
router.delete('/:id', async (req, res) => {
  try {
    const readingId = Number(req.params.id);
    const result = await db.query(
      'DELETE FROM readings WHERE id = $1 AND user_id = $2 RETURNING id',
      [readingId, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Reading not found.' });
    }

    res.json({ message: 'Reading deleted successfully.' });
  } catch (err) {
    console.error('Delete reading error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

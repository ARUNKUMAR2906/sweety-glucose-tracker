require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./index');

async function seed() {
  try {
    const email = 'demo@sweety.app';
    const passwordHash = await bcrypt.hash('demo123', 10);

    await db.query('DELETE FROM users WHERE email = $1', [email]);

    const userRes = await db.query(
      'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
      ['Demo Patient', email, passwordHash]
    );
    const userId = userRes.rows[0].id;

    const sampleReadings = [
      // Previous month (Nov 2026)
      ['2026-11-05', 'Morning (fasting)', 98],
      ['2026-11-05', 'After lunch', 142],
      ['2026-11-15', 'Morning (fasting)', 105],
      ['2026-11-15', 'After breakfast', 155],
      ['2026-11-28', 'After dinner', 136],
      // Current month-to-date (Dec 2026)
      ['2026-12-01', 'Morning (fasting)', 94],
      ['2026-12-01', 'After breakfast', 138],
      ['2026-12-06', 'Morning (fasting)', 102],
      ['2026-12-06', 'After lunch', 149],
      ['2026-12-10', 'Morning (fasting)', 96],
      ['2026-12-10', 'After breakfast', 132],
      ['2026-12-10', 'After lunch', 144],
      ['2026-12-10', 'After dinner', 128],
      ['2026-12-12', 'Morning (fasting)', 99],
      ['2026-12-12', 'After breakfast', 141],
    ];

    for (const [date, slot, value] of sampleReadings) {
      await db.query(
        'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
        [userId, date, slot, value]
      );
    }

    console.log('Seed complete! Demo login: demo@sweety.app / demo123');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
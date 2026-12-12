const request = require('supertest');
const app = require('../src/app');
const db = require('../src/db');

let userAToken;
let userBToken;
let createdReadingId;

beforeAll(async () => {
  // Clean up any previous test users
  await db.query("DELETE FROM users WHERE email IN ('testa@sweety.app', 'testb@sweety.app')");
});

afterAll(async () => {
  await db.query("DELETE FROM users WHERE email IN ('testa@sweety.app', 'testb@sweety.app')");
  await db.pool.end();
});

describe('Auth & User Isolation', () => {
  test('registers two users and logs in', async () => {
    const resA = await request(app).post('/api/auth/register').send({
      name: 'Test User A',
      email: 'testa@sweety.app',
      password: 'password123',
    });
    expect(resA.statusCode).toBe(201);
    expect(resA.body.token).toBeDefined();
    userAToken = resA.body.token;

    const resB = await request(app).post('/api/auth/register').send({
      name: 'Test User B',
      email: 'testb@sweety.app',
      password: 'password123',
    });
    expect(resB.statusCode).toBe(201);
    userBToken = resB.body.token;

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'testa@sweety.app',
      password: 'password123',
    });
    expect(loginRes.statusCode).toBe(200);
    expect(loginRes.body.token).toBeDefined();
  });
});

describe('Readings CRUD & Validation Rules', () => {
  const testDate = '2026-10-15';

  test('rejects missing glucose value', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ reading_date: testDate, slot: 'Morning (fasting)', value: '' });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('Please enter a glucose value.');
  });

  test('rejects glucose value outside 40–600 or decimal', async () => {
    const lowRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ reading_date: testDate, slot: 'Morning (fasting)', value: 35 });

    expect(lowRes.statusCode).toBe(400);
    expect(lowRes.body.error).toBe('Value must be between 40 and 600 mg/dl.');

    const decimalRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ reading_date: testDate, slot: 'Morning (fasting)', value: 110.5 });

    expect(decimalRes.statusCode).toBe(400);
    expect(decimalRes.body.error).toBe('Value must be between 40 and 600 mg/dl.');
  });

  test('rejects future dates', async () => {
    const res = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ reading_date: '2099-01-01', slot: 'Morning (fasting)', value: 100 });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('Date cannot be in the future.');
  });

  test('creates valid reading and blocks duplicate slot on same date', async () => {
    const createRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ reading_date: testDate, slot: 'After lunch', value: 145 });

    expect(createRes.statusCode).toBe(201);
    createdReadingId = createRes.body.id;

    const dupRes = await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ reading_date: testDate, slot: 'After lunch', value: 150 });

    expect(dupRes.statusCode).toBe(400);
    expect(dupRes.body.error).toBe('You already have an After lunch reading for this date.');
  });

  test('allows editing existing reading without false duplicate error', async () => {
    const editRes = await request(app)
      .put(`/api/readings/${createdReadingId}`)
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ reading_date: testDate, slot: 'After lunch', value: 140 });

    expect(editRes.statusCode).toBe(200);
    expect(editRes.body.value).toBe(140);
  });

  test('prevents User B from viewing or deleting User A readings', async () => {
    const listB = await request(app)
      .get('/api/readings')
      .set('Authorization', `Bearer ${userBToken}`);
    expect(listB.body).toHaveLength(0);

    const delB = await request(app)
      .delete(`/api/readings/${createdReadingId}`)
      .set('Authorization', `Bearer ${userBToken}`);
    expect(delB.statusCode).toBe(404);
  });
});

describe('Reports Calculation', () => {
  test('calculates daily, month-to-date, and previous month stats accurately', async () => {
    // Seed readings for User A across Sep 2026 and Oct 2026
    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ reading_date: '2026-09-10', slot: 'Morning (fasting)', value: 90 });

    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ reading_date: '2026-09-20', slot: 'After dinner', value: 151 });

    await request(app)
      .post('/api/readings')
      .set('Authorization', `Bearer ${userAToken}`)
      .send({ reading_date: '2026-10-05', slot: 'Morning (fasting)', value: 100 });

    // Query report for 2026-10-15 (already has 140 from earlier test)
    const reportRes = await request(app)
      .get('/api/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${userAToken}`);

    expect(reportRes.statusCode).toBe(200);
    // Daily (15 Oct 2026): [140]
    expect(reportRes.body.daily.count).toBe(1);
    expect(reportRes.body.daily.average).toBe(140);

    // Month-to-date (1 Oct - 15 Oct 2026): [100, 140] -> avg 120
    expect(reportRes.body.monthToDate.count).toBe(2);
    expect(reportRes.body.monthToDate.lowest).toBe(100);
    expect(reportRes.body.monthToDate.highest).toBe(140);
    expect(reportRes.body.monthToDate.average).toBe(120);

    // Monthly (1 Sep - 30 Sep 2026): [90, 151] -> avg 120.5
    expect(reportRes.body.monthly.count).toBe(2);
    expect(reportRes.body.monthly.average).toBe(120.5);
  });
});

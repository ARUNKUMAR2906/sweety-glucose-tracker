const { Pool, types } = require('pg');
require('dotenv').config();

// Return DATE columns (OID 1082) as raw 'YYYY-MM-DD' strings
types.setTypeParser(1082, (val) => val);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
};

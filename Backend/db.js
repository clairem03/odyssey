require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
     user: "rec_admin",
     host: "localhost",
     database: "rec_program_db",
     password: "strongpassword",
     port: 5432,
});

module.exports = pool;

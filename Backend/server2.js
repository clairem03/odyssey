const app = require('./app');
const EXPRESS_SERVER_PORT = process.env.EXPRESS_SERVER_PORT;

require('./utils/scheduler');

app.get('/dbtest', async (req, res) => {
  const pool = require('./db');
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ status: 'Database connected', time: result.rows[0] });
  } catch (err) {
    console.error(err);
    res.status(500).send('Database connection failed');
  }
});

app.listen(EXPRESS_SERVER_PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${EXPRESS_SERVER_PORT}`);
});

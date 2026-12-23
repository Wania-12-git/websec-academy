const db = require('../config/database');

exports.getHealth = async (req, res) => {
  await db.query('SELECT 1');
  res.json({ ok: true, message: 'WebSec Academy and database are connected.' });
};

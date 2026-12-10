const express = require('express');
const { pool } = require('../db/store');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireRole('admin', 'superadmin'));

router.get('/stats', async (req, res) => {
  try {
    const [[userStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalUsers,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS activeUsers,
        COALESCE(SUM(balance), 0) AS totalAum
      FROM users WHERE role = 'user'
    `);
    const [[txStats]] = await pool.query(`
      SELECT
        COUNT(*) AS totalTransactions,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pendingTransactions
      FROM transactions
    `);

    res.json({
      totalUsers: Number(userStats.totalUsers || 0),
      activeUsers: Number(userStats.activeUsers || 0),
      totalAum: Number(userStats.totalAum || 0),
      pendingTransactions: Number(txStats.pendingTransactions || 0),
      totalTransactions: Number(txStats.totalTransactions || 0)
    });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

router.get('/users', async (req, res) => {
  try {
    const query = req.user.role === 'superadmin'
      ? 'SELECT id, name, email, role, status, balance, created_at FROM users ORDER BY created_at DESC'
      : "SELECT id, name, email, role, status, balance, created_at FROM users WHERE role != 'superadmin' ORDER BY created_at DESC";
    const [users] = await pool.query(query);
    res.json({ users });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

router.patch('/users/:id/balance', async (req, res) => {
  try {
    const amount = Number((req.body || {}).balance);
    if (Number.isNaN(amount) || amount < 0) {
      return res.status(400).json({ error: 'Valid non-negative balance required' });
    }
    const [result] = await pool.query('UPDATE users SET balance = ? WHERE id = ?', [amount.toFixed(2), req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'User not found' });
    res.json({ ok: true, balance: Number(amount.toFixed(2)) });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

router.patch('/users/:id/status', async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['active', 'suspended'].includes(status)) {
      return res.status(400).json({ error: 'Status must be active or suspended' });
    }
    const [rows] = await pool.query('SELECT role FROM users WHERE id = ? LIMIT 1', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    if (rows[0].role === 'superadmin') return res.status(403).json({ error: 'Cannot modify superadmin' });

    await pool.query('UPDATE users SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ ok: true, status });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

router.get('/transactions', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, user_id AS userId, user_name AS userName, pair, type, amount, quantity, status, date_label AS date FROM transactions ORDER BY created_at DESC'
    );
    res.json({ transactions: rows });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

router.patch('/transactions/:id', async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['Completed', 'Rejected', 'Pending'].includes(status)) {
      return res.status(400).json({ error: 'Invalid transaction status' });
    }

    const [rows] = await pool.query('SELECT * FROM transactions WHERE id = ? LIMIT 1', [req.params.id]);
    const tx = rows[0];
    if (!tx) return res.status(404).json({ error: 'Transaction not found' });

    await pool.query('UPDATE transactions SET status = ? WHERE id = ?', [status, req.params.id]);

    if (tx.status === 'Pending' && status === 'Completed' && tx.type === 'Deposit') {
      await pool.query('UPDATE users SET balance = balance + ? WHERE id = ?', [tx.amount, tx.user_id]);
    }

    res.json({ ok: true, status });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;

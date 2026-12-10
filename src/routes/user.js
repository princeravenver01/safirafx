const express = require('express');
const { pool } = require('../db/store');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/dashboard', async (req, res) => {
  try {
    const [userRows] = await pool.query(
      'SELECT id, name, email, balance, pnl_percent AS pnlPercent, pnl_amount AS pnlAmount FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    if (!userRows[0]) return res.status(404).json({ error: 'User not found' });

    const [markets] = await pool.query(
      'SELECT symbol, name, price, change_pct AS `change` FROM markets'
    );
    const [transactions] = await pool.query(
      'SELECT id, user_id AS userId, user_name AS userName, pair, type, amount, quantity, status, date_label AS date FROM transactions WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );

    res.json({
      user: {
        ...userRows[0],
        balance: Number(userRows[0].balance || 0),
        pnlPercent: Number(userRows[0].pnlPercent || 0),
        pnlAmount: Number(userRows[0].pnlAmount || 0)
      },
      markets: markets.map((m) => ({ ...m, price: Number(m.price), change: Number(m.change) })),
      transactions
    });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

router.post('/trade', async (req, res) => {
  try {
    const { pair, type, amount } = req.body || {};
    const usdAmount = Number(amount);
    if (!pair || !['Buy', 'Sell'].includes(type) || Number.isNaN(usdAmount) || usdAmount <= 0) {
      return res.status(400).json({ error: 'Valid pair, type, and positive amount required' });
    }

    const [[user]] = await pool.query('SELECT id, name, balance FROM users WHERE id = ? LIMIT 1', [req.user.id]);
    const [[market]] = await pool.query('SELECT symbol, price FROM markets WHERE symbol = ? LIMIT 1', [pair]);
    if (!user || !market) return res.status(404).json({ error: 'User or market not found' });

    const currentBalance = Number(user.balance || 0);
    if (type === 'Buy' && currentBalance < usdAmount) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    const newBalance = type === 'Buy' ? currentBalance - usdAmount : currentBalance + usdAmount;
    const qty = (usdAmount / Number(market.price)).toFixed(5);
    const asset = pair.split('/')[0];
    const dateStr = new Date().toLocaleString('en-US', {
      month: 'short', day: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit', hour12: false
    });
    const txId = 'tx_' + Date.now();

    await pool.query('UPDATE users SET balance = ? WHERE id = ?', [newBalance.toFixed(2), user.id]);
    await pool.query(
      `INSERT INTO transactions (id, user_id, user_name, pair, type, amount, quantity, status, date_label)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'Completed', ?)`,
      [txId, user.id, user.name, pair, type, usdAmount.toFixed(2), `${qty} ${asset}`, dateStr]
    );

    res.json({ ok: true, balance: Number(newBalance.toFixed(2)) });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;

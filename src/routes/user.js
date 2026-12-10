const express = require('express');
const { readDb, writeDb } = require('../db/store');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/dashboard', (req, res) => {
  const db = readDb();
  const user = db.users.find((u) => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const userTx = db.transactions.filter((t) => t.userId === user.id);

  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      balance: user.balance || 0,
      pnlPercent: user.pnlPercent || 0,
      pnlAmount: user.pnlAmount || 0
    },
    markets: db.markets,
    transactions: userTx
  });
});

router.post('/trade', (req, res) => {
  const { pair, type, amount } = req.body || {};
  const usdAmount = Number(amount);
  if (!pair || !['Buy', 'Sell'].includes(type) || Number.isNaN(usdAmount) || usdAmount <= 0) {
    return res.status(400).json({ error: 'Valid pair, type, and positive amount required' });
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === req.user.id);
  const market = db.markets.find((m) => m.symbol === pair);
  if (!user || !market) return res.status(404).json({ error: 'User or market not found' });

  if (type === 'Buy' && (user.balance || 0) < usdAmount) {
    return res.status(400).json({ error: 'Insufficient balance' });
  }

  const qty = (usdAmount / market.price).toFixed(5);
  const asset = pair.split('/')[0];

  if (type === 'Buy') {
    user.balance = Number((user.balance - usdAmount).toFixed(2));
  } else {
    user.balance = Number((user.balance + usdAmount).toFixed(2));
  }

  const now = new Date();
  const dateStr = now.toLocaleString('en-US', {
    month: 'short', day: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false
  });

  const tx = {
    id: 'tx_' + Date.now(),
    userId: user.id,
    userName: user.name,
    pair,
    type,
    amount: usdAmount,
    quantity: `${qty} ${asset}`,
    status: 'Completed',
    date: dateStr
  };

  db.transactions.unshift(tx);
  writeDb(db);

  res.json({ ok: true, balance: user.balance, transaction: tx });
});

module.exports = router;

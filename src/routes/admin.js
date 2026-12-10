const express = require('express');
const { readDb, writeDb } = require('../db/store');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth, requireRole('admin', 'superadmin'));

router.get('/stats', (req, res) => {
  const db = readDb();
  const traders = db.users.filter((u) => u.role === 'user');
  const totalAum = traders.reduce((sum, u) => sum + (Number(u.balance) || 0), 0);
  const pendingTx = db.transactions.filter((t) => t.status === 'Pending').length;

  res.json({
    totalUsers: traders.length,
    activeUsers: traders.filter((u) => u.status === 'active').length,
    totalAum,
    pendingTransactions: pendingTx,
    totalTransactions: db.transactions.length
  });
});

router.get('/users', (req, res) => {
  const db = readDb();
  // Never expose superadmin to regular admin
  const visibleUsers = db.users
    .filter((u) => req.user.role === 'superadmin' || u.role !== 'superadmin')
    .map(({ passwordHash, ...safe }) => safe);
  res.json({ users: visibleUsers });
});

router.patch('/users/:id/balance', (req, res) => {
  const { balance } = req.body || {};
  const amount = Number(balance);
  if (Number.isNaN(amount) || amount < 0) {
    return res.status(400).json({ error: 'Valid non-negative balance required' });
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  user.balance = Number(amount.toFixed(2));
  writeDb(db);
  res.json({ ok: true, balance: user.balance });
});

router.patch('/users/:id/status', (req, res) => {
  const { status } = req.body || {};
  if (!['active', 'suspended'].includes(status)) {
    return res.status(400).json({ error: 'Status must be active or suspended' });
  }

  const db = readDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (user.role === 'superadmin') return res.status(403).json({ error: 'Cannot modify superadmin' });

  user.status = status;
  writeDb(db);
  res.json({ ok: true, status: user.status });
});

router.get('/transactions', (req, res) => {
  const db = readDb();
  res.json({ transactions: db.transactions });
});

router.patch('/transactions/:id', (req, res) => {
  const { status } = req.body || {};
  if (!['Completed', 'Rejected', 'Pending'].includes(status)) {
    return res.status(400).json({ error: 'Invalid transaction status' });
  }

  const db = readDb();
  const tx = db.transactions.find((t) => t.id === req.params.id);
  if (!tx) return res.status(404).json({ error: 'Transaction not found' });

  const prevStatus = tx.status;
  tx.status = status;

  if (prevStatus === 'Pending' && status === 'Completed' && tx.type === 'Deposit') {
    const user = db.users.find((u) => u.id === tx.userId);
    if (user) {
      user.balance = Number(((user.balance || 0) + Number(tx.amount)).toFixed(2));
    }
  }

  writeDb(db);
  res.json({ ok: true, transaction: tx });
});

module.exports = router;

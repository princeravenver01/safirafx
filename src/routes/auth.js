const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db/store');
const { JWT_SECRET, requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { email, password, portal } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const [rows] = await pool.query(
      'SELECT id, name, email, password_hash, role, status FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1',
      [String(email).trim()]
    );
    const user = rows[0];
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (user.status === 'suspended') {
      return res.status(403).json({ error: 'Account is suspended. Contact support.' });
    }

    if (portal === 'admin' && !['admin', 'superadmin'].includes(user.role)) {
      return res.status(403).json({ error: 'Admin privileges required' });
    }
    if (portal === 'superadmin' && user.role !== 'superadmin') {
      return res.status(403).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.cookie('safira_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ error: 'Database error during login' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const [existing] = await pool.query('SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1', [cleanEmail]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const id = 'u_' + Date.now();
    const cleanName = String(name).trim();
    const passwordHash = bcrypt.hashSync(password, 10);

    await pool.query(
      `INSERT INTO users (id, name, email, password_hash, role, status, balance, pnl_percent, pnl_amount)
       VALUES (?, ?, ?, ?, 'user', 'active', 1000.00, 0.00, 0.00)`,
      [id, cleanName, cleanEmail, passwordHash]
    );

    const token = jwt.sign(
      { id, email: cleanEmail, name: cleanName, role: 'user' },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.cookie('safira_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    res.status(201).json({
      user: { id, name: cleanName, email: cleanEmail, role: 'user' }
    });
  } catch (err) {
    res.status(500).json({ error: 'Database error during registration' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie('safira_token');
  res.json({ ok: true });
});

router.get('/me', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, email, role, balance FROM users WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'User not found' });
    res.json({
      id: rows[0].id,
      name: rows[0].name,
      email: rows[0].email,
      role: rows[0].role,
      balance: Number(rows[0].balance || 0)
    });
  } catch (err) {
    res.status(500).json({ error: 'Database error' });
  }
});

module.exports = router;

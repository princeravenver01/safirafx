const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'safirafx',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

async function initDb() {
  const conn = await pool.getConnection();
  try {
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(190) NOT NULL UNIQUE,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('superadmin', 'admin', 'user') NOT NULL DEFAULT 'user',
        status ENUM('active', 'suspended') NOT NULL DEFAULT 'active',
        balance DECIMAL(18, 2) NOT NULL DEFAULT 0.00,
        pnl_percent DECIMAL(8, 2) NOT NULL DEFAULT 0.00,
        pnl_amount DECIMAL(18, 2) NOT NULL DEFAULT 0.00,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS markets (
        symbol VARCHAR(32) PRIMARY KEY,
        name VARCHAR(80) NOT NULL,
        price DECIMAL(18, 4) NOT NULL,
        change_pct DECIMAL(8, 2) NOT NULL
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS transactions (
        id VARCHAR(64) PRIMARY KEY,
        user_id VARCHAR(64) NOT NULL,
        user_name VARCHAR(120) NOT NULL,
        pair VARCHAR(32) NOT NULL,
        type ENUM('Buy', 'Sell', 'Deposit', 'Withdraw', 'Transfer') NOT NULL,
        amount DECIMAL(18, 2) NOT NULL,
        quantity VARCHAR(64) NOT NULL,
        status ENUM('Completed', 'Pending', 'Rejected') NOT NULL DEFAULT 'Completed',
        date_label VARCHAR(64) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_tx_user (user_id),
        CONSTRAINT fk_tx_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS platform_settings (
        id INT PRIMARY KEY,
        progression_days INT NOT NULL DEFAULT 5,
        max_earning_cap DECIMAL(8, 2) NOT NULL DEFAULT 300.00,
        min_withdrawal DECIMAL(18, 2) NOT NULL DEFAULT 5.00,
        gcash_php_rate DECIMAL(10, 2) NOT NULL DEFAULT 58.00,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS packages (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        price DECIMAL(18, 2) NOT NULL DEFAULT 0.00,
        starting_rate DECIMAL(6, 2) NOT NULL DEFAULT 0.80,
        max_rate DECIMAL(6, 2) NOT NULL DEFAULT 1.50,
        days_to_max INT NOT NULL DEFAULT 5,
        sort_order INT NOT NULL DEFAULT 1,
        is_popular TINYINT(1) NOT NULL DEFAULT 0,
        custom_amount_enabled TINYINT(1) NOT NULL DEFAULT 0,
        min_amount DECIMAL(18, 2) DEFAULT 50.00,
        max_amount DECIMAL(18, 2) DEFAULT 1000.00,
        limited_slots_enabled TINYINT(1) NOT NULL DEFAULT 0,
        max_slots INT DEFAULT 50,
        displayed_used_slots INT DEFAULT 0,
        actual_used_slots INT DEFAULT 0,
        purchase_period_enabled TINYINT(1) NOT NULL DEFAULT 0,
        start_date VARCHAR(32) DEFAULT NULL,
        end_date VARCHAR(32) DEFAULT NULL,
        custom_rules_enabled TINYINT(1) NOT NULL DEFAULT 0,
        custom_min_withdrawal DECIMAL(18, 2) DEFAULT 5.00,
        custom_max_cap DECIMAL(8, 2) DEFAULT 300.00,
        status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const [[{ settingsCount }]] = await conn.query('SELECT COUNT(*) AS settingsCount FROM platform_settings');
    if (settingsCount === 0) {
      await conn.query(
        'INSERT INTO platform_settings (id, progression_days, max_earning_cap, min_withdrawal, gcash_php_rate) VALUES (1, 5, 300.00, 5.00, 58.00)'
      );
    }

    const [[{ userCount }]] = await conn.query('SELECT COUNT(*) AS userCount FROM users');
    if (userCount === 0) {
      const hash = (pw) => bcrypt.hashSync(pw, 10);
      await conn.query(
        `INSERT INTO users (id, name, email, password_hash, role, status, balance, pnl_percent, pnl_amount) VALUES
         ('u_super_1', 'System Root', 'superadmin@safirafx.com', ?, 'superadmin', 'active', 0.00, 0.00, 0.00),
         ('u_admin_1', 'Safira Admin', 'admin@safirafx.com', ?, 'admin', 'active', 0.00, 0.00, 0.00),
         ('u_trader_1', 'Mainul', 'mainul@safirafx.com', ?, 'user', 'active', 15453.05, 12.67, 1735.28),
         ('u_trader_2', 'Elena Vance', 'elena@safirafx.com', ?, 'user', 'active', 28910.40, 18.42, 4501.10)`,
        [
          hash('SuperSafira@2026!'),
          hash('AdminSafira@2026!'),
          hash('UserSafira@2026!'),
          hash('UserSafira@2026!')
        ]
      );
    }

    const [[{ marketCount }]] = await conn.query('SELECT COUNT(*) AS marketCount FROM markets');
    if (marketCount === 0) {
      await conn.query(`
        INSERT INTO markets (symbol, name, price, change_pct) VALUES
        ('BTC/USD', 'Bitcoin', 68742.3000, 2.94),
        ('ETH/USD', 'Ethereum', 3512.1600, 3.27),
        ('XAU/USD', 'Gold', 2382.9000, 0.68),
        ('EUR/USD', 'Euro / Dollar', 1.0874, -0.24)
      `);
    }

    const [[{ txCount }]] = await conn.query('SELECT COUNT(*) AS txCount FROM transactions');
    if (txCount === 0) {
      await conn.query(`
        INSERT INTO transactions (id, user_id, user_name, pair, type, amount, quantity, status, date_label) VALUES
        ('tx_1001', 'u_trader_1', 'Mainul', 'BTC/USD', 'Buy', 1000.00, '0.01455 BTC', 'Completed', 'Jan 10, 2025 14:28'),
        ('tx_1002', 'u_trader_1', 'Mainul', 'ETH/USD', 'Buy', 2100.00, '0.5979 ETH', 'Completed', 'Jan 10, 2025 11:15'),
        ('tx_1003', 'u_trader_1', 'Mainul', 'XAU/USD', 'Sell', 500.00, '0.2098 XAU', 'Completed', 'Jan 09, 2025 18:46'),
        ('tx_1004', 'u_trader_2', 'Elena Vance', 'BTC/USD', 'Deposit', 5000.00, '5,000.00 USD', 'Pending', 'Jan 10, 2025 15:10')
      `);
    }
  } finally {
    conn.release();
  }
}

module.exports = { pool, initDb };

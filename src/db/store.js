const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const DB_PATH = path.join(__dirname, '..', '..', 'data', 'db.json');

function createInitialData() {
  const hash = (pw) => bcrypt.hashSync(pw, 10);
  return {
    users: [
      {
        id: 'u_super_1',
        name: 'System Root',
        email: 'superadmin@safirafx.com',
        passwordHash: hash('SuperSafira@2026!'),
        role: 'superadmin',
        status: 'active',
        balance: 0,
        createdAt: new Date().toISOString()
      },
      {
        id: 'u_admin_1',
        name: 'Safira Admin',
        email: 'admin@safirafx.com',
        passwordHash: hash('AdminSafira@2026!'),
        role: 'admin',
        status: 'active',
        balance: 0,
        createdAt: new Date().toISOString()
      },
      {
        id: 'u_trader_1',
        name: 'Mainul',
        email: 'mainul@safirafx.com',
        passwordHash: hash('UserSafira@2026!'),
        role: 'user',
        status: 'active',
        balance: 15453.05,
        pnlPercent: 12.67,
        pnlAmount: 1735.28,
        createdAt: new Date().toISOString()
      },
      {
        id: 'u_trader_2',
        name: 'Elena Vance',
        email: 'elena@safirafx.com',
        passwordHash: hash('UserSafira@2026!'),
        role: 'user',
        status: 'active',
        balance: 28910.40,
        pnlPercent: 18.42,
        pnlAmount: 4501.10,
        createdAt: new Date().toISOString()
      }
    ],
    transactions: [
      {
        id: 'tx_1001',
        userId: 'u_trader_1',
        userName: 'Mainul',
        pair: 'BTC/USD',
        type: 'Buy',
        amount: 1000.00,
        quantity: '0.01455 BTC',
        status: 'Completed',
        date: 'Jan 10, 2025 14:28'
      },
      {
        id: 'tx_1002',
        userId: 'u_trader_1',
        userName: 'Mainul',
        pair: 'ETH/USD',
        type: 'Buy',
        amount: 2100.00,
        quantity: '0.5979 ETH',
        status: 'Completed',
        date: 'Jan 10, 2025 11:15'
      },
      {
        id: 'tx_1003',
        userId: 'u_trader_1',
        userName: 'Mainul',
        pair: 'XAU/USD',
        type: 'Sell',
        amount: 500.00,
        quantity: '0.2098 XAU',
        status: 'Completed',
        date: 'Jan 09, 2025 18:46'
      },
      {
        id: 'tx_1004',
        userId: 'u_trader_2',
        userName: 'Elena Vance',
        pair: 'BTC/USD',
        type: 'Deposit',
        amount: 5000.00,
        quantity: '5,000.00 USD',
        status: 'Pending',
        date: 'Jan 10, 2025 15:10'
      }
    ],
    markets: [
      { symbol: 'BTC/USD', name: 'Bitcoin', price: 68742.30, change: 2.94 },
      { symbol: 'ETH/USD', name: 'Ethereum', price: 3512.16, change: 3.27 },
      { symbol: 'XAU/USD', name: 'Gold', price: 2382.90, change: 0.68 },
      { symbol: 'EUR/USD', name: 'Euro / Dollar', price: 1.0874, change: -0.24 }
    ]
  };
}

function readDb() {
  if (!fs.existsSync(DB_PATH)) {
    const initial = createInitialData();
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(initial, null, 2));
    return initial;
  }
  return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function writeDb(data) {
  const tmpPath = DB_PATH + '.tmp';
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2));
  fs.renameSync(tmpPath, DB_PATH);
}

module.exports = { readDb, writeDb };

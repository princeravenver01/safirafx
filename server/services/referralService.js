const crypto = require('crypto');
const { dbDriver, getPool } = require('../config/db');
const userRepo = require('../repositories/userRepository');

const REFERRAL_LEVELS = [
  { level: 1, pct: 5 },
  { level: 2, pct: 3 },
  { level: 3, pct: 2 },
  { level: 4, pct: 1 },
  { level: 5, pct: 1 },
  { level: 6, pct: 1 },
  { level: 7, pct: 0.5 },
  { level: 8, pct: 0.5 },
  { level: 9, pct: 0.5 },
  { level: 10, pct: 0.5 },
];

function mapRow(r) {
  return {
    id: r.id,
    userPackageUid: r.user_package_uid,
    packageName: r.package_name,
    sourceUsername: r.source_username,
    beneficiaryUsername: r.beneficiary_username,
    beneficiaryCode: r.beneficiary_code || '',
    level: Number(r.level),
    bonusPct: Number(r.bonus_pct),
    bonusUsd: Number(r.bonus_usd),
    createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
  };
}

async function loadAllFromMySql() {
  if (dbDriver !== 'mysql') return null;
  const pool = getPool();
  if (!pool) return null;
  try {
    const [rows] = await pool.execute('SELECT * FROM referral_bonuses ORDER BY created_at DESC');
    return rows.map(mapRow);
  } catch (err) {
    console.error('[referralService] loadAllFromMySql error:', err.message);
    return null;
  }
}

async function persistEntryToMySql(entry) {
  if (dbDriver !== 'mysql') return;
  const pool = getPool();
  if (!pool) return;
  try {
    const [res] = await pool.execute(
      `INSERT IGNORE INTO referral_bonuses
       (id, user_package_uid, package_name, source_username, beneficiary_username, beneficiary_code, level, bonus_pct, bonus_usd, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        String(entry.id),
        String(entry.userPackageUid),
        String(entry.packageName || 'Package'),
        String(entry.sourceUsername),
        String(entry.beneficiaryUsername),
        entry.beneficiaryCode || null,
        Number(entry.level),
        Number(entry.bonusPct),
        Number(entry.bonusUsd),
      ]
    );
    if (res?.affectedRows > 0 && Number(entry.bonusUsd || 0) > 0) {
      await userRepo.addUserReferralBalance(entry.beneficiaryUsername, Number(entry.bonusUsd));
    }
  } catch (err) {
    console.error('[referralService] persistEntryToMySql error:', err.message);
  }
}

async function distributeForPackage(userPackage, devStore) {
  if (!userPackage || !userPackage.uid) return [];
  if (!Array.isArray(devStore.referralBonuses)) devStore.referralBonuses = [];

  const alreadyAwarded = devStore.referralBonuses.some(
    (b) => b.userPackageUid === userPackage.uid
  );
  if (alreadyAwarded) return [];

  const allUsers = await userRepo.getAllUsers();
  const byUsername = new Map();
  const byLookup = new Map();
  for (const u of allUsers) {
    const uname = String(u.username || '').trim().toLowerCase();
    if (uname) {
      byUsername.set(uname, u);
      byLookup.set(uname.toUpperCase(), u);
    }
    if (u.referral_code) {
      byLookup.set(String(u.referral_code).trim().toUpperCase(), u);
    }
    if (u.id != null) {
      byLookup.set(String(u.id).trim().toUpperCase(), u);
    }
  }

  const created = [];
  const visited = new Set();
  const buyerKey = String(userPackage.username || '').trim().toLowerCase();
  let cursor = byUsername.get(buyerKey);
  if (cursor?.username) visited.add(String(cursor.username).trim().toLowerCase());

  const principal = Number(userPackage.amountUsd || 0);
  if (principal <= 0) return [];

  for (const tier of REFERRAL_LEVELS) {
    if (!cursor || !cursor.referred_by) break;
    const refKey = String(cursor.referred_by).trim().replace(/^@/, '').toUpperCase();
    const upline = byLookup.get(refKey);
    const uplineKey = String(upline?.username || '').trim().toLowerCase();
    if (!upline || !uplineKey || visited.has(uplineKey)) break;
    visited.add(uplineKey);

    const bonusUsd = Number(((principal * tier.pct) / 100).toFixed(2));
    const entry = {
      id: `rb-${Date.now()}-${tier.level}-${crypto.randomBytes(3).toString('hex')}`,
      userPackageUid: userPackage.uid,
      packageName: userPackage.packageName || 'Package',
      sourceUsername: userPackage.username,
      beneficiaryUsername: upline.username,
      beneficiaryCode: upline.referral_code || '',
      level: tier.level,
      bonusPct: tier.pct,
      bonusUsd,
      createdAt: new Date().toISOString(),
    };

    devStore.referralBonuses.push(entry);
    await persistEntryToMySql(entry);
    created.push(entry);
    cursor = upline;
  }

  return created;
}

async function backfillMissingBonuses(devStore) {
  const activePkgs = (devStore.userPackages || []).filter(
    (p) => p.status === 'active' || p.status === 'completed'
  );
  for (const pkg of activePkgs) {
    await distributeForPackage(pkg, devStore);
  }
}

module.exports = {
  REFERRAL_LEVELS,
  loadAllFromMySql,
  distributeForPackage,
  backfillMissingBonuses,
};

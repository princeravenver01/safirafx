/**
 * Philippine Calendar Helper (Asia/Manila)
 * Blocks earnings & withdrawals on Saturdays, Sundays, and Philippine Holidays.
 */

// Recurring fixed-date Philippine regular & special non-working holidays (MM-DD)
const FIXED_PH_HOLIDAYS = new Set([
  '01-01', // New Year's Day
  '02-25', // EDSA People Power Revolution Anniversary
  '04-09', // Araw ng Kagitingan (Day of Valor)
  '05-01', // Labor Day
  '06-12', // Independence Day
  '08-21', // Ninoy Aquino Day
  '11-01', // All Saints' Day
  '11-02', // All Souls' Day
  '11-30', // Bonifacio Day
  '12-08', // Feast of the Immaculate Conception
  '12-24', // Christmas Eve
  '12-25', // Christmas Day
  '12-30', // Rizal Day
  '12-31', // Last Day of the Year
]);

// Movable Philippine holidays (YYYY-MM-DD) for 2025-2027 (Holy Week, Chinese New Year, National Heroes Day, Eid)
const MOVABLE_PH_HOLIDAYS = new Set([
  // 2025
  '2025-01-29', '2025-04-17', '2025-04-18', '2025-04-19', '2025-08-25',
  // 2026
  '2026-02-17', '2026-04-02', '2026-04-03', '2026-04-04', '2026-08-31',
  // 2027
  '2027-02-06', '2027-03-25', '2027-03-26', '2027-03-27', '2027-08-30',
]);

function getManilaParts(date = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  return {
    ymd: `${parts.year}-${parts.month}-${parts.day}`,
    md: `${parts.month}-${parts.day}`,
    weekday: parts.weekday, // 'Sat', 'Sun', etc.
  };
}

function isNonTradingDayPH(date = new Date()) {
  const { ymd, md, weekday } = getManilaParts(date);
  if (weekday === 'Sat' || weekday === 'Sun') {
    return { blocked: true, reason: 'Earnings and withdrawals are unavailable on Saturdays and Sundays (PH time).' };
  }
  if (FIXED_PH_HOLIDAYS.has(md) || MOVABLE_PH_HOLIDAYS.has(ymd)) {
    return { blocked: true, reason: `Earnings and withdrawals are unavailable on Philippine Holidays (${ymd}).` };
  }
  return { blocked: false, reason: null };
}

function checkWithdrawalSchedule(category = 'daily_rewards', date = new Date()) {
  const { ymd, md, weekday } = getManilaParts(date);
  if (FIXED_PH_HOLIDAYS.has(md) || MOVABLE_PH_HOLIDAYS.has(ymd)) {
    return { blocked: true, reason: `Withdrawals are unavailable on Philippine Holidays (${ymd}).` };
  }
  if (category === 'daily_rewards' && weekday !== 'Mon') {
    return {
      blocked: true,
      reason: 'Daily Rewards withdrawals are only allowed on Mondays (PH time) and are credited within 24 hours.',
    };
  }
  if (category !== 'introducing_bonus' && (weekday === 'Sat' || weekday === 'Sun')) {
    return { blocked: true, reason: 'Withdrawals are unavailable on Saturdays and Sundays (PH time).' };
  }
  return { blocked: false, reason: null };
}

module.exports = { isNonTradingDayPH, checkWithdrawalSchedule, getManilaParts };

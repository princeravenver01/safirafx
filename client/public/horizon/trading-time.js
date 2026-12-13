// Exchange and trade timestamps remain UTC instants. Reports use Singapore calendar dates.
const tradingTime = (() => {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Singapore',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
  });
  function parts(value) {
    return Object.fromEntries(formatter.formatToParts(new Date(value))
      .filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
  }
  function date(value) {
    const { year, month, day } = parts(value);
    return year + '-' + month + '-' + day;
  }
  function clock(value) {
    const { hour, minute, second } = parts(value);
    return hour + ':' + minute + ':' + second + ' SGT';
  }
  return { date, clock, timestamp: value => date(value) + ' ' + clock(value) };
})();

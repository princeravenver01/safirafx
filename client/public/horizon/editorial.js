const menu = document.querySelector('#menu');
const navigation = document.querySelector('#navigation');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  navigation.classList.toggle('open', open);
}
menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') === 'false'));
navigation.addEventListener('click', () => toggleMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});

const models = [
  ['Market Scanner', 'market-scanner', 'Finds candidate setups.'],
  ['Liquidity Checker', 'liquidity-checker', 'Checks quotes and spreads.'],
  ['Signal Analyst', 'signal-analyst', 'Reviews setup evidence.'],
  ['Risk Guardian', 'risk-guardian', 'Checks exposure and limits.'],
  ['Activity Logger', 'activity-logger', 'Records workflow decisions.']
];
const track = document.querySelector('.agent-track');
const play = document.querySelector('#agent-play');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let rotating = !motion.matches;
let selected = 0;
let timer;

const tiles = models.map(([name, image], index) => {
  const tile = document.createElement('button');
  tile.type = 'button';
  const thumbnail = new Image();
  thumbnail.src = '/agents/' + image + '.jpg';
  thumbnail.alt = '';
  tile.append(thumbnail, document.createTextNode(name));
  tile.onclick = () => showModel(index);
  track.append(tile);
  return tile;
});

function scheduleRotation() {
  clearTimeout(timer);
  play.textContent = rotating ? 'Pause rotation' : 'Play rotation';
  if (rotating && !document.hidden) timer = setTimeout(() => showModel(selected + 1), 2000);
}

function showModel(index) {
  selected = (index + models.length) % models.length;
  const [name, image, description] = models[selected];
  const portrait = document.querySelector('#portrait');
  document.querySelector('#agent-stage').textContent = 'Workflow stage ' + (selected + 1) + ' of ' + models.length;
  portrait.src = '/agents/' + image + '.jpg';
  document.querySelector('#model-name').textContent = name;
  document.querySelector('#model-desc').textContent = description;
  if (!motion.matches) portrait.animate([{opacity:.45,transform:'scale(.96)'},{opacity:1,transform:'scale(1)'}], {duration:300});
  tiles.forEach((tile,i) => tile.setAttribute('aria-pressed', String(i === selected)));
  const tile = tiles[selected];
  track.scrollTo({left:tile.offsetLeft - (track.clientWidth - tile.offsetWidth)/2, behavior:motion.matches?'instant':'smooth'});
  scheduleRotation();
}
document.querySelector('#agent-prev').onclick = () => showModel(selected - 1);
document.querySelector('#agent-next').onclick = () => showModel(selected + 1);
play.onclick = () => { rotating = !rotating; scheduleRotation(); };
motion.addEventListener('change', () => {rotating = !motion.matches; scheduleRotation();});
document.addEventListener('visibilitychange', scheduleRotation);
showModel(0);
// Deterministic illustrative hourly observations, independent of live quotes.
const prices = Array.from({length: 72}, (_, hour) =>
  1.0802 + hour * .000095 + Math.sin(hour * .34) * .0014
  + Math.sin(hour * 1.78) * .00048 + Math.cos(hour * .13) * .0012);
const low = Math.min(...prices);
const spread = Math.max(...prices) - low;
const x = index => 1000 * index / (prices.length - 1);
const y = price => 175 - (price - low) / spread * 160;
document.querySelector('#mini-trace').setAttribute('d', prices.map((price, index) =>
  (index ? 'L' : 'M') + x(index) / 5 + ' ' + y(price) / 2.6).join(' '));
document.querySelector('#last-price').textContent = prices.at(-1).toFixed(5);




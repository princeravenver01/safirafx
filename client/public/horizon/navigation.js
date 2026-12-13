const menuButton = document.querySelector('.menu-toggle');
const navigation = document.getElementById('home-navigation');

function setMenu(open) {
  navigation.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', String(open));
}

menuButton.addEventListener('click', () => setMenu(!navigation.classList.contains('open')));
navigation.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    setMenu(false);
    menuButton.focus();
  }
});



const scenarios = document.querySelectorAll('[data-hedge]');
function chooseHedge(button) {
  for (const scenario of scenarios) scenario.setAttribute('aria-pressed', String(button === scenario));
  for (const card of document.querySelectorAll('.hedge-card')) {
    card.hidden = !card.classList.contains('hedge-' + button.dataset.hedge);
  }
}
for (const scenario of scenarios) scenario.addEventListener('click', () => chooseHedge(scenario));
chooseHedge(scenarios[0]);

for (const agent of document.querySelectorAll('[data-agent]')) {
  agent.addEventListener('click', () => {
    document.querySelector('.agent-portrait').src = agent.querySelector('img').src;
  });
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window) {
  const entrances = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      if (!reduced.matches) entry.target.animate(
        [{ transform: 'translateY(16px)', opacity: .65 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: 460, easing: 'cubic-bezier(.2,.75,.3,1)' }
      );
      entrances.unobserve(entry.target);
    }
  }, { threshold: .08 });
  document.querySelectorAll('.intro,.workspace,.agent-network,.hedge-grid,.arb-board,#market-news-feed,.account-banner-content,.footer-about').forEach(element => entrances.observe(element));
}

document.addEventListener('click', event => {
  if (!navigation.contains(event.target) && !menuButton.contains(event.target)) setMenu(false);
});

const sectionLinks = Array.from(navigation.querySelectorAll('a[href^="#"]'));
const destinations = sectionLinks.map(link => document.querySelector(link.hash));
let pendingFrame = false;
function markSection() {
  let active = 0;
  destinations.forEach((section, index) => {
    if (section && section.getBoundingClientRect().top <= innerHeight * .32) active = index;
  });
  sectionLinks.forEach((link, index) => {
    if (index === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
  pendingFrame = false;
}
addEventListener('scroll', () => {
  if (!pendingFrame) { pendingFrame = true; requestAnimationFrame(markSection); }
}, { passive:true });
markSection();

const headerActions = document.querySelector('.safira-nav-actions');
const languageControl = headerActions.querySelector('.safira-language');
const signInLink = headerActions.querySelector('a');
const narrowHeader = matchMedia('(max-width: 1080px)');
function arrangeHeader() {
  setMenu(false);
  if (narrowHeader.matches) navigation.append(languageControl, signInLink);
  else headerActions.prepend(languageControl, signInLink);
}
narrowHeader.addEventListener('change', arrangeHeader);
arrangeHeader();

for (const agent of document.querySelectorAll('[data-agent]')) {
  agent.addEventListener('click', () => {
    document.querySelector('.profile-name').textContent = agent.querySelector('strong').textContent;
  });
}


const watchlistGroups = {
  Crypto: [
    ['BTC / USDT','BINANCE:BTCUSDT'],['ETH / USDT','BINANCE:ETHUSDT'],['SOL / USDT','BINANCE:SOLUSDT'],
    ['BNB / USDT','BINANCE:BNBUSDT'],['XRP / USDT','BINANCE:XRPUSDT']
  ],
  Stocks: [
    ['AAPL','NASDAQ:AAPL'],['MSFT','NASDAQ:MSFT'],['NVDA','NASDAQ:NVDA'],['AMZN','NASDAQ:AMZN'],['GOOGL','NASDAQ:GOOGL']
  ],
  Forex: [
    ['USD / EUR','FX_IDC:USDEUR'],['USD / GBP','FX_IDC:USDGBP'],['USD / JPY','FX:USDJPY'],
    ['USD / CHF','FX:USDCHF'],['USD / CAD','FX:USDCAD']
  ],
  Other: [['XAU / USD','OANDA:XAUUSD'],['S&P 500','SP:SPX']]
};
const categoryIcons = {Crypto:'₿', Stocks:'▥', Forex:'⇄', Other:'◆'};
const categories = {crypto:'Crypto',stocks:'Stocks',forex:'Forex',gold:'Other',indices:'Other'};
const marketButtons = document.querySelectorAll('[data-market]');
const detail = document.querySelector('#market-detail');
const chart = document.querySelector('#chart');
const rotationButton = document.querySelector('#watchlist-rotation');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let selected, rotating = !reducedMotion.matches, deck = [];
const watchlists = [...document.querySelectorAll('[data-watchlist]')].map(root => {
  const category = document.createElement('div');
  category.className = 'watchlist-category';
  const icon = document.createElement('span');
  icon.className = 'watchlist-category-icon';
  icon.setAttribute('aria-hidden','true');
  const chooser = document.createElement('select');
  chooser.setAttribute('aria-label','Watchlist market');
  for (const group of Object.keys(watchlistGroups)) chooser.add(new Option(group));
  chooser.addEventListener('change', () => selectManually(chooser.value, 0));
  const list = document.createElement('div');
  list.className = 'watchlist-symbols';
  category.append(icon,chooser);
  root.append(category,list);
  return {chooser,icon,list};
});

function setRotation(enabled) {
  rotating = enabled;
  rotationButton.textContent = enabled ? 'Pause rotation' : 'Resume rotation';
}

function selectManually(group,index) {
  setRotation(false);
  showMarket(group,index);
}

function showMarket(group,index) {
  const [label,symbol] = watchlistGroups[group][index];
  if (selected===symbol)return;
  selected=symbol;
  for (const button of marketButtons) {
    const key = button.dataset.market;
    button.setAttribute('aria-pressed',String(categories[key]===group&&(group!=='Other'||index===(key==='indices'?1:0))));
  }
  for (const {chooser,icon,list} of watchlists) {
    chooser.value=group;
    icon.textContent=categoryIcons[group];
    if(list.dataset.group!==group) {
      list.dataset.group=group;
      list.replaceChildren(...watchlistGroups[group].map(([name],position)=>{
        const button=document.createElement('button');
        button.type='button';
        button.textContent=name;
        button.addEventListener('click',()=>selectManually(group,position));
        return button;
      }));
    }
    [...list.children].forEach((button,position)=>button.setAttribute('aria-pressed',String(position===index)));
  }
  detail.textContent=label+' · '+symbol.split(':')[0];
  chart.setAttribute('aria-label',label+' price chart');

  const container = document.createElement('div');
  container.className = 'tradingview-widget-container';
  const widget = document.createElement('div');
  widget.className = 'tradingview-widget-container__widget';
  const script = document.createElement('script');
  script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
  script.async = true;
  script.textContent = JSON.stringify({
    autosize: true, symbol, interval: '60', timezone: 'Asia/Singapore',
    theme: 'dark', style: '1', locale: 'en', backgroundColor: '#0b1311',
    hide_top_toolbar: true, hide_side_toolbar: true, allow_symbol_change: false, hide_volume: true
  });
  script.addEventListener('error', () => {
    widget.textContent = 'Market chart unavailable.';
  });
  container.append(widget, script);
  chart.replaceChildren(container);
}

for (const button of marketButtons) button.addEventListener('click',()=>{
  const key=button.dataset.market;
  selectManually(categories[key],key==='indices'?1:0);
});
rotationButton.addEventListener('click',()=>setRotation(!rotating));
reducedMotion.addEventListener('change',event=>{if(event.matches)setRotation(false);});
setRotation(rotating);
showMarket('Crypto',0);
let watchlistVisible=true;
if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(([entry])=>{watchlistVisible=entry.isIntersecting;});
  observer.observe(chart);
}
setInterval(()=>{
  if(!rotating||!watchlistVisible||document.hidden||document.activeElement?.closest('[data-watchlist]'))return;
  if(!deck.length) {
    deck=['Crypto','Stocks','Forex'].flatMap(group=>watchlistGroups[group].map(([,symbol],index)=>({group,index,symbol})));
    for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [deck[i],deck[j]]=[deck[j],deck[i]];
    }
    if(deck.at(-1).symbol===selected)deck.unshift(deck.pop());
  }
  const next=deck.pop();
  showMarket(next.group,next.index);
},3000);

const network = document.querySelector('.agent-network');
if (network) {
  const agents = [...network.querySelectorAll('[data-agent]')];
  const task = network.querySelector('#agent-task');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  for (const agent of agents) agent.addEventListener('click', () => {
    for (const button of agents) button.setAttribute('aria-pressed', String(button === agent));
    network.dataset.selected = agent.dataset.agent;
    task.querySelector('h3').textContent = agent.dataset.task;
    task.querySelector('p').textContent = agent.dataset.description;
    if (!reduced.matches) {
      for (const animation of task.getAnimations()) animation.cancel();
      task.animate([{opacity:.35,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}], {duration:240});
    }
  });
}

if ('IntersectionObserver' in window) {
  const hedgeObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      entry.target.classList.toggle('draw', entry.isIntersecting);
    });
  }, { threshold: 0.25 });
  document.querySelectorAll('.hedge-card').forEach(card => hedgeObserver.observe(card));
}

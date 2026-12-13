(() => {
  const slots = ['binance', 'bybit'];
  const quotes = { binance: {}, bybit: {}, kraken: {}, bitstamp: {} };
  const buttons = document.querySelectorAll('[data-pair]');
  const route = document.querySelector('#arb-board');
  const spread = document.querySelector('#arb-spread');
  const rate = document.querySelector('#arb-rate');
  const direction = document.querySelector('#arb-direction');
  const format = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
  const fxPairs = { USDEUR: 'USD / EUR', USDGBP: 'USD / GBP' };
  const fxPending=new Set();
  let pair='BTCUSDT', forexStreamsStarted=false;

  async function loadForex() {
    const requested=pair;
    if(!fxPairs[requested]||fxPending.has(requested)||document.hidden)return;
    const needsSnapshot=venue=>{
      const quote=quotes[venue][requested];
      return !quote?.stream||Date.now()-quote.time>=22000;
    };
    if(!['kraken','bitstamp'].some(needsSnapshot))return;
    fxPending.add(requested);
    const origin=location.hostname.endsWith('.chatgpt.site')?location.origin:'https://phvault.cozydeer19.chatgpt.site';
    try {
      const response=await fetch(origin+'/api/forex-quotes?currency='+requested.slice(3),{signal:AbortSignal.timeout(8500)});
      if(!response.ok)throw new Error('Quote unavailable');
      const result=await response.json();
      for(const venue of ['kraken','bitstamp'])if(needsSnapshot(venue)&&result[venue])quotes[venue][requested]=result[venue];
    } catch {}
    finally {
      fxPending.delete(requested);
      if(pair===requested)refresh();
    }
  }

  function update(venue, symbol, bid, ask) {
    const bestBid = Number(bid);
    const bestAsk = Number(ask);
    if (!['BTCUSDT', 'ETHUSDT'].includes(symbol) || !Number.isFinite(bestBid) ||
        !Number.isFinite(bestAsk) || bestBid <= 0 || bestAsk < bestBid) return;
    quotes[venue][symbol] = { bid: bestBid, ask: bestAsk, time: Date.now() };
  }

  function refresh() {
    const forex=Boolean(fxPairs[pair]);
    const unit=forex?pair.slice(3):'USDT';
    const venues=forex?['kraken','bitstamp']:slots;
    const names=forex?['Kraken','Bitstamp']:['Binance','Bybit'];
    const active = venues.map((venue,index) => {
      const card = document.querySelector('#arb-' + slots[index]);
      card.querySelector('h3').textContent=names[index];
      card.querySelector('.arb-exchange-icon').style.display=forex?'none':'';
      const quote = quotes[venue][pair];
      const fresh = quote && Date.now() - quote.time < (forex?22000:12000);
      for (const side of ['bid', 'ask']) {
        card.querySelector('[data-quote="' + side + '"]').textContent = fresh ? format.format(quote[side]) + ' '+unit : '—';
      }
      card.querySelector('[data-quote="status"]').textContent = fresh
        ? (forex?(quote.stream?'Streaming update ':'Snapshot received '):'Received ')+tradingTime.clock(quote.time)
        : 'Waiting for a fresh quote';
      return fresh ? quote : null;
    });

    const [binance, bybit] = active;
    if (!binance || !bybit) {
      route.dataset.direction = 'none';
      spread.textContent = '—';
      rate.textContent = 'Awaiting both feeds';
      direction.textContent = 'Comparing both directions';
      return;
    }

    const forward = bybit.bid - binance.ask;
    const reverse = binance.bid - bybit.ask;
    const buyOnBinance = forward >= reverse;
    const gross = buyOnBinance ? forward : reverse;
    const buyPrice = buyOnBinance ? binance.ask : bybit.ask;
    spread.textContent = (gross > 0 ? '+' : '') + format.format(gross) + ' '+unit;
    rate.textContent = (gross / buyPrice * 100).toFixed(4) + '% before costs';
    route.dataset.direction = gross <= 0 ? 'none' : buyOnBinance ? 'forward' : 'reverse';
    direction.textContent = gross <= 0 ? 'No positive gross spread' :
      buyOnBinance ? 'Buy '+names[0]+' · Sell '+names[1] : 'Buy '+names[1]+' · Sell '+names[0];
  }

  buttons.forEach(button => button.addEventListener('click', () => {
    pair = button.dataset.pair;
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    refresh();
    if(fxPairs[pair]){startForexStreams();loadForex();}
  }));

  function connect(venue, url, subscribe, receive) {
    let retries = 0;
    function open() {
      const socket = new WebSocket(url);
      let heartbeat;
      socket.addEventListener('open', () => {
        if (subscribe) {
          for (const message of Array.isArray(subscribe)?subscribe:[subscribe])socket.send(JSON.stringify(message));
          if(venue==='bybit')heartbeat = setInterval(() => {
            if (socket.readyState === WebSocket.OPEN) socket.send('{"op":"ping"}');
          }, 20000);
        }
      });
      socket.addEventListener('message', event => {
        let packet;
        try {packet=JSON.parse(event.data);} catch {return;}
        retries = 0;
        receive(packet);
      });
      socket.addEventListener('close', () => {
        clearInterval(heartbeat);
        quotes[venue] = {};
        refresh();
        retries += 1;
        setTimeout(open, Math.min(30000, 1000 * 2 ** retries));
      });
    }
    open();
  }

  function updateForex(venue,currency,bid,ask) {
    bid=Number(bid); ask=Number(ask);
    const symbol='USD'+currency;
    if(!fxPairs[symbol]||!Number.isFinite(bid)||!Number.isFinite(ask)||bid<=0||ask<bid)return;
    quotes[venue][symbol]={bid:1/ask,ask:1/bid,time:Date.now(),stream:true};
  }

  function startForexStreams() {
    if(forexStreamsStarted)return;
    forexStreamsStarted=true;
    const currencies=['EUR','GBP'];
    connect('kraken','wss://ws.kraken.com/v2',{
      method:'subscribe',params:{channel:'ticker',symbol:currencies.map(c=>c+'/USD'),event_trigger:'bbo',snapshot:true}
    },packet=>{
      if(packet.channel!=='ticker')return;
      for(const tick of packet.data??[])updateForex('kraken',tick.symbol?.split('/')[0],tick.bid,tick.ask);
    });
    const channels=Object.fromEntries(currencies.map(c=>['order_book_'+c.toLowerCase()+'usd',c]));
    connect('bitstamp','wss://ws.bitstamp.net',Object.keys(channels).map(channel=>({event:'bts:subscribe',data:{channel}})),packet=>{
      const currency=channels[packet.channel];
      if(currency&&packet.event==='data')updateForex('bitstamp',currency,packet.data?.bids?.[0]?.[0],packet.data?.asks?.[0]?.[0]);
    });
  }

  connect('binance', 'wss://data-stream.binance.vision/stream?streams=btcusdt@bookTicker/ethusdt@bookTicker', null, ({ data }) => {
    if (data) update('binance', data.s, data.b, data.a);
  });
  connect('bybit', 'wss://stream.bybit.com/v5/public/spot', {
    op: 'subscribe', args: ['orderbook.1.BTCUSDT', 'orderbook.1.ETHUSDT']
  }, ({ data, type }) => {
    if (type === 'snapshot' && data) update('bybit', data.s, data.b?.[0]?.[0], data.a?.[0]?.[0]);
  });
  setInterval(refresh, 500);
  setInterval(loadForex, 12000);
  document.addEventListener('visibilitychange',loadForex);
})();

(() => {
  const section=document.querySelector('#market-news');
  if(!section)return;
  const panel=section.querySelector('#market-news-feed');
  const dialog=section.querySelector('#market-news-story');
  const body=dialog.querySelector('#market-news-story-body');
  const filters=Array.from(section.querySelectorAll('[data-news-market]'));
  const cache=new Map();
  let active=0;
  let currentFilter;
  const refreshMs=5*60*1000;
  const api=new URL('/api/market-news',location.hostname.endsWith('.chatgpt.site')
    ? location.origin : 'https://phvault.cozydeer19.chatgpt.site');
  function node(tag,text) {
    const element=document.createElement(tag);
    if(text)element.textContent=text;
    return element;
  }
  function thumbnail(story,market,preview=false) {
    const photo=node('span');
    photo.className='news-thumbnail news-thumbnail-'+market;
    const fallback=node('span',{crypto:'₿',forex:'≋',futures:'◆',all:'↗'}[market]);
    fallback.setAttribute('aria-hidden','true');
    photo.append(fallback);
    if(story.image) {
      const img=node('img');
      img.alt='';
      img.loading=preview?'eager':'lazy';
      img.decoding='async';
      img.addEventListener('error',()=>img.remove(),{once:true});
      img.src=story.image;
      photo.append(img);
    }
    return photo;
  }
  function openStory(story,market) {
    const title=node('h3',story.title);
    title.id='market-news-story-title';
    body.replaceChildren(thumbnail(story,market,true),title,node('p',story.author+' · '+story.date));
    if(story.articleUrl) {
      const article=node('a','Read full article ↗');
      article.href=story.articleUrl;
      article.target='_blank';
      article.rel='noopener noreferrer';
      article.className='button small';
      body.append(article);
    }
    dialog.showModal();
  }
  async function show(filter,background=false) {
    currentFilter=filter;
    const request=++active;
    const market=filter.dataset.newsMarket;
    for(const button of filters)button.setAttribute('aria-pressed',String(button===filter));
    if(!background)panel.replaceChildren(node('p','Loading headlines…'));
    try {
      const saved=cache.get(market);
      let stories=saved&&Date.now()-saved.time<refreshMs?saved.stories:null;
      if(!stories) {
        api.searchParams.set('market',market);
        const response=await fetch(api.href,{signal:AbortSignal.timeout(10000)});
        if(!response.ok)throw new Error('News unavailable');
        ({stories}=await response.json());
        cache.set(market,{time:Date.now(),stories});
      }
      if(request!==active)return;
      panel.replaceChildren(...stories.map(story=>{
        const card=node('button');
        card.type='button';
        card.className='news-card';
        const info=node('span');
        info.append(node('strong',story.title),node('small',story.author+' · '+story.date));
        card.append(thumbnail(story,market),info);
        card.addEventListener('click',()=>openStory(story,market));
        return card;
      }));
    } catch {
      if(request!==active||background)return;
      const retry=node('button','Try again');
      retry.type='button';
      retry.addEventListener('click',()=>show(filter));
      panel.replaceChildren(node('p','News is temporarily unavailable.'),retry);
    }
  }
  for(const filter of filters)filter.addEventListener('click',()=>show(filter));
  function refreshNews() {
    if(currentFilter&&!document.hidden&&!dialog.open) {
      const saved=cache.get(currentFilter.dataset.newsMarket);
      if(!saved||Date.now()-saved.time>=refreshMs)show(currentFilter,true);
    }
  }
  setInterval(refreshNews,refreshMs);
  document.addEventListener('visibilitychange',refreshNews);
  if('IntersectionObserver' in window) {
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return;
      if(!active)show(filters[0]);
      observer.disconnect();
    },{rootMargin:'180px'});
    observer.observe(section);
  } else show(filters[0]);
})();

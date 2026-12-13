(() => {
  const pairs={crypto:'BTC_USDT',gold:'XAUT_USDT',indices:'SPYX_USDT',stocks:'AAPLX_USDT'};
  const quotes=new Map([...document.querySelectorAll('.market-grid [data-market]')].filter(card=>Object.hasOwn(pairs,card.dataset.market)).map(card=>[
    pairs[card.dataset.market],{node:card.querySelector('.market-price'),value:null,time:0}
  ]));
  if(!quotes.size)return;
  const number=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:4});
  let socket, retry, retries=0;

  function update(pair,raw,time) {
    const quote=quotes.get(pair);
    const value=Number(raw);
    if(!quote||!Number.isFinite(value)||value<=0||!Number.isFinite(time)||time<quote.time)return;
    const direction=quote.value===null?0:Math.sign(value-quote.value);
    quote.time=time;
    if(direction) {
      quote.node.dataset.move=direction>0?'up':'down';
      quote.node.animate([{opacity:.55},{opacity:1}],{
        duration:matchMedia('(prefers-reduced-motion: reduce)').matches?0:220
      });
    }
    quote.value=value;
    const arrow=quote.node.dataset.move==='up'?' ↑':quote.node.dataset.move==='down'?' ↓':'';
    quote.node.textContent=number.format(value)+arrow;
    quote.node.title='Last spot trade · '+tradingTime.timestamp(time);
  }

  async function snapshot() {
    await Promise.all([...quotes.keys()].map(async pair=>{
      const quote=quotes.get(pair), requestedAt=Date.now();
      try {
        const response=await fetch('https://api.gateio.ws/api/v4/spot/tickers?currency_pair='+pair,{
          signal:AbortSignal.timeout(8000)
        });
        if(!response.ok)throw new Error('Quote unavailable');
        const data=await response.json();
        if(quote.time<=requestedAt)update(pair,data[0]?.last,requestedAt);
      } catch {
        if(quote.value===null)quote.node.textContent='Price unavailable';
      }
    }));
  }
  function connect() {
    socket=new WebSocket('wss://api.gateio.ws/ws/v4/');
    socket.addEventListener('open',()=>{
      socket.send(JSON.stringify({time:Math.floor(Date.now()/1000),channel:'spot.tickers',
        event:'subscribe',payload:[...quotes.keys()]}));
    });
    socket.addEventListener('message',event=>{
      let packet;
      try {packet=JSON.parse(event.data);} catch {return;}
      if(packet.channel!=='spot.tickers'||packet.event!=='update')return;
      retries=0;
      update(packet.result?.currency_pair,packet.result?.last,Number(packet.time_ms??packet.time*1000));
    });
    socket.addEventListener('close',()=>{
      for(const quote of quotes.values())if(quote.value!==null)quote.node.title='Last known price · reconnecting';
      retries++;
      retry=setTimeout(connect,Math.min(30000,1000*2**retries));
    });
  }
  snapshot();
  connect();
  setInterval(()=>{
    if(!document.hidden&&[...quotes.values()].some(quote=>Date.now()-quote.time>15000))snapshot();
  },15000);
  window.addEventListener('pagehide',()=>{
    if(socket){socket.onclose=null;socket.close();}
    clearTimeout(retry);
  });
})();

(() => {
  const price=document.querySelector('#market-usdeur-price');
  if(!price)return;
  const origin=location.hostname.endsWith('.chatgpt.site')?location.origin:'https://phvault.cozydeer19.chatgpt.site';
  let pending=false;
  async function refresh() {
    if(pending||document.hidden)return;
    pending=true;
    try {
      const response=await fetch(origin+'/api/forex-quotes?currency=EUR',{signal:AbortSignal.timeout(8500)});
      if(!response.ok)throw new Error('Quote unavailable');
      const quotes=await response.json();
      const venue=quotes.kraken?'Kraken':'Bitstamp';
      const quote=quotes.kraken??quotes.bitstamp;
      if(!quote||!Number.isFinite(quote.bid)||!Number.isFinite(quote.ask)||
        quote.bid<=0||quote.ask<quote.bid||!Number.isFinite(quote.time)||Date.now()-quote.time>22000)throw new Error('Quote unavailable');
      price.textContent=((quote.bid+quote.ask)/2).toFixed(5)+' EUR';
      price.title=venue+' spot midpoint · '+tradingTime.timestamp(quote.time);
    } catch {
      price.textContent='Price unavailable';
      price.removeAttribute('title');
    } finally {pending=false;}
  }
  refresh();
  setInterval(refresh,12000);
  document.addEventListener('visibilitychange',refresh);
})();

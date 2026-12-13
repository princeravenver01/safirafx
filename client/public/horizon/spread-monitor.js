(() => {
  const $ = id => document.getElementById(id);
  const buttons = [...document.querySelectorAll('[data-arb]')];
  const costs = [...document.querySelectorAll('.arb-costs input')];
  const names = {binance:'Binance',bybit:'Bybit',kraken:'Kraken',bitstamp:'Bitstamp'};
  const clock = new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'Asia/Singapore'});
  let pair, generation=0, venues=[], feeds={}, cleanup=[];
  const freshMs=15000, skewMs=5000;
  const fx = () => pair.startsWith('USD');
  const unit = () => fx()?pair.slice(3):'USDT';
  const amount = n => n.toLocaleString('en-US',{minimumFractionDigits:fx()?5:2,maximumFractionDigits:fx()?7:4})+' '+unit();

  function render() {
    const now=Date.now();
    const available=venues.map((v,i)=>{
      const f=feeds[v], q=f.quote, card=$(i?'venue-b':'venue-a');
      const fresh=q && now-q.time<=freshMs && !f.blocked;
      for(const side of ['ask','bid']) card.querySelector('[data-'+side+']').textContent=fresh?amount(q[side]):'—';
      card.querySelector('.received').textContent=q?'Received '+clock.format(q.received)+' SGT':'Received —';
      card.querySelector('.connection').textContent=fresh?(q.stream?'Receiving live quotes':'Latest spot snapshot'):f.blocked||((q&&now-q.time>freshMs)?'Stale market data':f.status);
      return fresh?q:null;
    });
    const [a,b]=available;
    let gross=null;
    let buyIndex=-1;
    if(a&&b&&Math.abs(a.time-b.time)<=skewMs){
      const forward=b.bid-a.ask, reverse=a.bid-b.ask, first=forward>=reverse;
      gross=Math.max(forward,reverse);
      if(gross>0)buyIndex=first?0:1;
      $('gross').textContent=amount(gross);
      $('gross-pct').textContent=(100*gross/(first?a.ask:b.ask)).toFixed(4)+'% before costs';
      $('arb-path').textContent='Buy '+names[venues[first?0:1]]+' · Sell '+names[venues[first?1:0]];
      $('arb-state').textContent=gross>0?'Positive gross spread detected':'No positive gross spread detected';
    } else {
      $('gross').textContent='—'; $('gross-pct').textContent='Awaiting both feeds';
      $('arb-path').textContent='Comparing both directions';
      $('arb-state').textContent=a&&b?'Waiting for contemporaneous quotes':available.filter(Boolean).length+' of 2 feeds fresh';
    }
    const layout=$('arb-layout');
    layout.dataset.route=buyIndex<0?'idle':buyIndex===0?'forward':'reverse';
    venues.forEach((venue,i)=>{
      const card=$(i?'venue-b':'venue-a');
      const role=buyIndex<0?'':i===buyIndex?'Buy':'Sell';
      card.dataset.role=role.toLowerCase();
      card.querySelector('.arb-role').textContent=role?role+' on '+names[venue]:'';
    });
    const complete=costs.every(c=>c.value!==''&&Number.isFinite(c.valueAsNumber)&&c.valueAsNumber>=0);
    $('arb-net').textContent='Estimated net spread '+(complete&&gross!==null?amount(costs.reduce((n,c)=>n-c.valueAsNumber,gross)):'—');
  }

  function startVenue(v,version) {
    const f=feeds[v], symbol=pair, currency=unit(), inv=fx(), native=inv?currency+'USD':symbol;
    const valid=()=>generation===version;
    let socket,reconnect,heartbeat,retries=0,pending=false,nextRest=0,failures=0;
    function accept(bid,ask,time,stream,inverse=inv) {
      bid=Number(bid); ask=Number(ask); time=Number(time);
      if(!valid()||![bid,ask,time].every(Number.isFinite)||bid<=0||ask<bid||time<=0||time>Date.now()+1000||time<(f.quote?.time||0))return;
      f.quote={bid:inverse?1/ask:bid,ask:inverse?1/bid:ask,time,received:Date.now(),stream};
      f.blocked='';f.status='Waiting for a fresh quote';render();
    }
    const streamUrls={binance:'wss://data-stream.binance.vision/ws/'+symbol.toLowerCase()+'@bookTicker',bybit:'wss://stream.bybit.com/v5/public/spot',kraken:'wss://ws.kraken.com/v2',bitstamp:'wss://ws.bitstamp.net'};
    const topic='orderbook.1.'+symbol, channel='order_book_'+native.toLowerCase();
    function connect() {
      if(!valid())return;
      socket=new WebSocket(streamUrls[v]);
      socket.onopen=()=>{
        if(v==='bybit'){socket.send(JSON.stringify({op:'subscribe',args:[topic]}));heartbeat=setInterval(()=>{if(socket.readyState===1)socket.send('{"op":"ping"}');},20000);}
        if(v==='kraken')socket.send(JSON.stringify({method:'subscribe',params:{channel:'ticker',symbol:[currency+'/USD'],event_trigger:'bbo',snapshot:true}}));
        if(v==='bitstamp')socket.send(JSON.stringify({event:'bts:subscribe',data:{channel}}));
      };
      socket.onmessage=({data})=>{
        if(!valid())return;
        let m;try{m=JSON.parse(data);}catch{return;}
        if(m.success===false||m.event==='bts:error'){
          const message=JSON.stringify(m);
          if(/unknown symbol|invalid symbol|unsupported|invalid.*channel|not supported/i.test(message))f.blocked='Trading pair unavailable';
          return;
        }
        retries=0;
        if(v==='binance'&&m.s===symbol)accept(m.b,m.a,Date.now(),true);
        if(v==='bybit'&&m.topic===topic&&m.data?.s===symbol)accept(m.data.b?.[0]?.[0],m.data.a?.[0]?.[0],m.ts,true);
        if(v==='kraken'&&m.channel==='ticker')for(const q of m.data||[])if(q.symbol===currency+'/USD')accept(q.bid,q.ask,q.timestamp?Date.parse(q.timestamp):Date.now(),true);
        if(v==='bitstamp'&&m.channel===channel&&m.event==='data')accept(m.data.bids?.[0]?.[0],m.data.asks?.[0]?.[0],Number(m.data.microtimestamp)/1000,true);
      };
      socket.onerror=()=>{f.status='API connection error';};
      socket.onclose=()=>{
        clearInterval(heartbeat);
        if(!valid())return;
        if(f.quote?.stream)f.quote=null;
        f.status='Exchange temporarily unavailable';render();
        reconnect=setTimeout(connect,Math.min(60000,1500*2**Math.min(6,retries++)));
      };
    }
    async function rest() {
      if(!valid()||pending||document.hidden||Date.now()<nextRest||f.quote?.stream&&Date.now()-f.quote.time<8000)return;
      pending=true;
      const start=Date.now();
      const urls={binance:'https://data-api.binance.vision/api/v3/ticker/bookTicker?symbol='+symbol,bybit:'https://api.bybit.com/v5/market/orderbook?category=spot&limit=1&symbol='+symbol,
        kraken:'https://api.kraken.com/0/public/Depth?count=1&pair='+native,bitstamp:'https://www.bitstamp.net/api/v2/order_book/'+native.toLowerCase()+'/'};
      try {
        const r=await fetch(urls[v],{cache:'no-store',signal:AbortSignal.timeout(6500)});
        if(!valid())return;
        if(r.status===429||r.status===418){const retry=r.headers.get('retry-after');nextRest=Date.now()+Math.max(60000,Number(retry)*1000||Date.parse(retry)-Date.now()||0);}
        if(!r.ok){if(r.status===404)f.blocked='Trading pair unavailable';throw Error(r.status>=500||r.status===429?'Exchange temporarily unavailable':'API connection error');}
        const m=await r.json();
        if(!valid())return;
        if(m.retCode===10006){nextRest=Date.now()+60000;throw Error('Exchange temporarily unavailable');}
        if(/unknown asset pair|invalid symbol|symbol is invalid/i.test(JSON.stringify(m.error||m.retMsg||m.msg||''))){f.blocked='Trading pair unavailable';return;}
        if(v==='binance'&&m.symbol===symbol)accept(m.bidPrice,m.askPrice,start,false);
        if(v==='bybit'&&m.retCode===0&&m.result?.s===symbol)accept(m.result.b?.[0]?.[0],m.result.a?.[0]?.[0],m.result.ts,false);
        if(v==='bitstamp')accept(m.bids?.[0]?.[0],m.asks?.[0]?.[0],Number(m.microtimestamp)/1000,false);
        if(v==='kraken'){const q=Object.values(m.result||{})[0];if(q)accept(q.bids?.[0]?.[0],q.asks?.[0]?.[0],start,false);}
        failures=0;
      }catch(e){
        if(!valid())return;
        f.status=e.message==='Exchange temporarily unavailable'?e.message:'API connection error';
        nextRest=Math.max(nextRest,Date.now()+Math.min(60000,3000*2**Math.min(5,failures++)));
      }finally{pending=false;if(valid())render();}
    }
    f.acceptSnapshot=(q)=>accept(q.bid,q.ask,q.time,false,false);
    connect();rest();
    const poll=setInterval(rest,8000);
    cleanup.push(()=>{clearInterval(poll);clearInterval(heartbeat);clearTimeout(reconnect);socket.onclose=null;socket.close();});
  }

  function select(symbol) {
    generation++;cleanup.forEach(stop=>stop());cleanup=[];pair=symbol;
    venues=fx()?['kraken','bitstamp']:['binance','bybit'];
    feeds={};
    venues.forEach((v,i)=>{
      feeds[v]={status:'Connecting to market data'};
      $(i?'venue-b':'venue-a').innerHTML=`<span class="arb-role"></span><small>Market ${i?'B':'A'} · Spot</small><h3><img class="arb-logo" src="/horizon/${v}-logo.jpg" alt="">${names[v]}</h3><dl><dt>Best ask · Buy</dt><dd data-ask>—</dd><dt>Best bid · Sell</dt><dd data-bid>—</dd><dt>Quote currency</dt><dd>${unit()}</dd></dl><small class="received"></small><p class="connection"></p>`;
    });
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.arb===symbol)));
    costs.forEach(c=>c.value='');$('cost-unit').textContent=unit()+' per '+pair.slice(0,3);
    $('arb-note').textContent='The spread is per '+(fx()?'US dollar':'coin')+', before fees and slippage. Order-book depth and execution timing affect what can be captured.';
    render();venues.forEach(v=>startVenue(v,generation));
    if(fx()){
      const version=generation, currency=unit();
      let pending=false, retryAt=0;
      async function snapshot(){
        if(document.hidden||pending||Date.now()<retryAt)return;
        const needs=v=>!feeds[v].blocked&&(!feeds[v].quote||Date.now()-feeds[v].quote.time>8000);
        if(!venues.some(needs))return;
        pending=true;
        try{
          const r=await fetch('https://phvault.cozydeer19.chatgpt.site/api/forex-quotes?currency='+currency,{signal:AbortSignal.timeout(6500)});
          if(!r.ok){retryAt=Date.now()+60000;return;}
          const result=await r.json();
          if(version!==generation)return;
          for(const v of venues)if(result[v]&&needs(v))feeds[v].acceptSnapshot(result[v]);
        }catch{retryAt=Date.now()+20000;}finally{pending=false;}
      }
      snapshot();
      const id=setInterval(snapshot,10000);
      cleanup.push(()=>clearInterval(id));
    }
  }
  buttons.forEach(b=>b.onclick=()=>{if(pair!==b.dataset.arb)select(b.dataset.arb);});
  costs.forEach(c=>c.addEventListener('input',render));
  select('BTCUSDT');setInterval(render,1000);
})();



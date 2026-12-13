(() => {
  const list = document.querySelector('#market-selectors');
  const markets = [
    ['Cryptocurrency','BTC/USDT','Bitcoin','BTC_USDT'],
    ['Gold','XAU/USD','Tether Gold','XAUT_USDT'],
    ['Stock Market Indices','S&P 500','S&P 500 xStock','SPYX_USDT'],
    ['Stocks','AAPL','Apple xStock','AAPLX_USDT'],
    ['Foreign Exchange','USD/EUR','Spot midpoint','USD/EUR']
  ].map(([category,instrument,asset,id]) => ({
    category,instrument,asset,id,fx:id==='USD/EUR',provider:id==='USD/EUR'?'Kraken / Bitstamp':'Gate',
    points:[],status:'Loading…',checked:0,closed:false
  }));
  const el = id => document.getElementById(id);
  const time = t => new Date(t).toISOString().slice(5,19).replace('T',' ')+' UTC';
  const feed = m => m.id.replace('_','/');
  const price = (m,p) => p.toLocaleString('en-US',{
    minimumFractionDigits:m.fx?5:2, maximumFractionDigits:m.fx?5:2
  })+(m.fx?' EUR':' USDT');
  let active = markets[0];
  try { active = markets.find(m => m.id===sessionStorage.getItem('safira-market')) || active; } catch {}
  const cursor = el('cursor');
  let inspectedTime = null;

  function select(m) {
    active=m;
    inspectedTime=null;
    try { sessionStorage.setItem('safira-market',m.id); } catch {}
    markets.forEach(item => item.button.setAttribute('aria-pressed',String(item===m)));
    chart();
  }
  for (const m of markets) {
    m.button = document.createElement('button');
    m.button.type='button';
    m.button.setAttribute('aria-controls','market-chart');
    m.button.innerHTML=`
      <span class="market-kind"></span>
      <strong class="market-symbol"></strong>
      <span class="market-asset"></span>
      <svg class="market-spark" viewBox="0 0 160 36" preserveAspectRatio="none" aria-hidden="true"><path/></svg>
      <output></output>
      <span class="market-meta"><span class="market-feed"></span><small></small></span>`;
    m.button.querySelector('.market-kind').textContent=m.category;
    m.button.querySelector('strong').textContent=m.instrument;
    m.button.querySelector('.market-asset').textContent=m.asset;
    m.button.querySelector('.market-feed').textContent='Feed '+feed(m)+(m.fx?' · EUR per 1 USD':'');
    m.spark=m.button.querySelector('.market-spark path');
    m.quote=m.button.querySelector('output');
    m.state=m.button.querySelector('small');
    m.state.textContent=m.status;
    m.button.onclick=()=>select(m);
    list.append(m.button);
  }
  function position(points,i) {
    const span=points.at(-1).t-points[0].t;
    return span ? 1000*(points[i].t-points[0].t)/span : 1000*i/Math.max(1,points.length-1);
  }
  function inspect(i) {
    const points=active.points;
    const point=points[i];
    if(!point)return;
    const label=time(point.t)+' · '+price(active,point.p);
    el('quote').textContent=label;
    cursor.value=i;
    cursor.setAttribute('aria-valuetext',label);
    const x=position(points,i);
    el('guide').setAttribute('x1',x);
    el('guide').setAttribute('x2',x);
  }
  cursor.oninput=()=>{const i=Number(cursor.value);inspectedTime=active.points[i].t;inspect(i);};
  function chart() {
    const m=active, points=m.points;
    el('feed-title').textContent=feed(m)+' · '+m.provider.toUpperCase();
    el('feed-type').textContent=m.fx?'Observed spot midpoints · EUR per 1 USD':'Recent spot trades · '+m.asset;
    el('feed-state').textContent=m.status;
    cursor.max=Math.max(0,points.length-1);
    cursor.disabled=points.length<2;
    el('guide').style.visibility=points.length?'visible':'hidden';
    el('quote').textContent='';
    el('first-time').textContent=points.length?time(points[0].t):'';
    el('last-time').textContent=points.length>1?time(points.at(-1).t):'';
    const values=points.map(point=>point.p);
    const low=Math.min(...values),high=Math.max(...values);
    const path=points.map((point,i)=>(i?'L':'M')+position(points,i)+' '+(high===low?95:175-160*(point.p-low)/(high-low))).join(' ');
    el('trace').setAttribute('d',path);
    const index=inspectedTime===null?-1:points.findIndex(point=>point.t===inspectedTime);
    inspect(index<0?points.length-1:index);
  }
  async function json(url) {
    const response=await fetch(url,{signal:AbortSignal.timeout(9000),cache:'no-store'});
    if(!response.ok)throw new Error(response.status===404||response.status===400?'Feed unavailable':'API connection error');
    return response.json();
  }
  const spot='https://api.gateio.ws/api/v4/spot/';
  async function spotTrades(m) {
    if(Date.now()-m.checked>60000) {
      const info=await json(spot+'currency_pairs/'+m.id);
      if(info.id!==m.id||!info.trade_status)throw new Error('Feed unavailable');
      m.closed=info.trade_status==='untradable';
      m.checked=Date.now();
    }
    if(m.closed){m.status='Market closed';return;}
    const rows=await json(spot+'trades?currency_pair='+m.id+'&limit=100');
    if(!Array.isArray(rows))throw new Error('Feed unavailable');
    const points=rows.filter(row=>row.currency_pair===m.id).map(row=>({
      t:Math.floor(Number(row.create_time_ms)),p:Number(row.price)
    })).filter(valid).reverse().sort((a,b)=>a.t-b.t);
    if(!points.length)throw new Error('No trade data available');
    m.points=points;
    m.status='Last trade · '+time(points.at(-1).t);
  }
  function valid(point) {
    return Number.isFinite(point.p)&&point.p>0&&Number.isFinite(point.t)&&point.t>0&&point.t<=Date.now()+60000;
  }
  async function midpoint(m) {
    const book=await json('https://phvault.cozydeer19.chatgpt.site/api/forex-quotes?currency=EUR');
    const candidates=['kraken','bitstamp'].map(venue=>({venue,...book[venue]}))
      .filter(q=>Number.isFinite(q.bid)&&Number.isFinite(q.ask)&&q.bid>0&&q.ask>=q.bid&&valid({p:q.bid,t:q.time}))
      .sort((a,b)=>b.time-a.time);
    const q=candidates[0];
    if(!q)throw new Error('Midpoint unavailable');
    // Prefer the current venue while its quote remains fresh. Never mix venues on a chart.
    const chosen=candidates.find(v=>v.venue===m.provider&&Date.now()-v.time<22000)||q;
    if(m.provider!==chosen.venue)m.points=[];
    m.provider=chosen.venue;
    const point={t:chosen.time,p:(chosen.bid+chosen.ask)/2};
    if(!m.points.length||point.t>m.points.at(-1).t)m.points=[...m.points.slice(-99),point];
    m.status=(Date.now()-point.t>22000?'Delayed midpoint':'Spot midpoint')+' · '+time(point.t);
  }
  async function refresh(m) {
    if(m.pending||document.hidden)return;
    m.pending=true;
    try {
      if(m.fx)await midpoint(m);else await spotTrades(m);
    } catch(error) {
      const known=['Feed unavailable','No trade data available','Midpoint unavailable'];
      m.status=known.includes(error.message)?error.message:'API connection error';
      if(m.points.length)m.status+=' · last known '+time(m.points.at(-1).t);
    } finally {m.pending=false;}
    const last=m.points.at(-1),prev=m.points.at(-2);
    const arrow=!prev||last.p===prev.p?'':last.p>prev.p?' ↑':' ↓';
    m.quote.textContent=last?price(m,last.p)+arrow:'—';
    m.state.textContent=m.status;
    const values=m.points.map(point=>point.p);
    const min=Math.min(...values), max=Math.max(...values);
    m.spark.setAttribute('d',m.points.length<2?'':m.points.map((point,i)=>
      (i?'L':'M')+(position(m.points,i)*.16)+' '+(min===max?18:33-30*(point.p-min)/(max-min))
    ).join(' '));
    if(active===m)chart();
  }
  select(active);
  function update(){markets.forEach(refresh);}
  update();
  setInterval(update,15000);
  document.addEventListener('visibilitychange',update);
})();


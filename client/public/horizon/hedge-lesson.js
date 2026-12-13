const hedgeControl = document.querySelector('#hedge-price');
const hedgeViews = [];
function compareHedges(price) {
  hedgeControl.value = price;
  document.querySelector('#hedge-level').value = price;
  hedgeViews.forEach(update => update(price));
}

for (const article of document.querySelectorAll('.hedge-pair article')) {
  const long = article.dataset.side === 'long';
  const side = long ? 'Long' : 'Short';
  const cashLabel = long ? 'Cash purchase exposure' : 'Cash holding exposure';
  const cash = price => (price - 100) * (long ? -1 : 1);
  const futures = price => -.5 * cash(price);
  const x = price => 44 + (price - 80) * 7.7;
  const y = payoff => 97 - payoff * 3.4;
  const path = fn => [80,120].map((p,i) => (i?'L':'M')+x(p)+' '+y(fn(p))).join(' ');
  const figure = document.createElement('figure');
  figure.innerHTML = `
    <svg viewBox="0 0 380 195" role="img" aria-label="${side} futures hedge. Cash and futures meet at price 100 and move in opposite directions.">
      <text x="5" y="14">Profit and Loss</text>
      <path class="hedge-gridline" d="M44 29H352 M44 165H352 M198 25V168"/>
      <path class="hedge-axis" d="M44 24V168 M44 97H352"/>
      <text x="5" y="33">+20</text><text x="24" y="101">0</text><text x="8" y="169">−20</text>
      <defs><linearGradient id="wash-${side}" x2="0" y2="1"><stop stop-color="#ebc77f" stop-opacity=".24"/><stop offset="1" stop-color="#ebc77f" stop-opacity=".035"/></linearGradient></defs>
      <path style="fill:url(#wash-${side})" d="${path(futures)} L352 97 L44 97 Z"/>
      <path class="cash-line" d="${path(cash)}"/><path class="future-line" d="${path(futures)}"/>
      <g class="hedge-mark"><line y1="24" y2="168"/><circle r="4"/><circle r="4"/></g>
      <text x="44" y="188">Lower price</text><text x="198" y="188" text-anchor="middle">Reference 100</text><text x="352" y="188" text-anchor="end">Higher price</text>
    </svg>
    <figcaption><span>${cashLabel}</span><span>${side} futures P/L</span></figcaption>

    <output></output>`;
  article.append(figure);
  const svg=figure.querySelector('svg');

  const [line,cashDot,futuresDot]=figure.querySelector('.hedge-mark').children;
  function inspect(price) {

    for(const attr of ['x1','x2']) line.setAttribute(attr,x(price));
    for(const [dot,value] of [[cashDot,cash(price)],[futuresDot,futures(price)]]) {
      dot.setAttribute('cx',x(price));
      dot.setAttribute('cy',y(value));
    }
    const describe = n => n===0?'break-even':(n>0?'gain ':'loss ')+Math.abs(n);
    const summary = 'Price '+price+' · Cash '+describe(cash(price))+' · Futures '+describe(futures(price));
    figure.querySelector('output').textContent=summary;
    const net=cash(price)+futures(price);
    document.querySelector('#'+article.dataset.side+'-net').textContent=(net>0?'+':'')+net;
  }
  function inspectPointer(event) {
    const pt=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    compareHedges(Math.max(80,Math.min(120,Math.round(80+(pt.x-44)/7.7))));
  }
  svg.addEventListener('pointermove',inspectPointer);
  svg.addEventListener('pointerdown',inspectPointer);
  hedgeViews.push(inspect);

}
hedgeControl.addEventListener('input',()=>compareHedges(Number(hedgeControl.value)));
compareHedges(100);

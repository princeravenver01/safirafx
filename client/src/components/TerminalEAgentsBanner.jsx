import React, { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';

const agents = [
  ['market', 'Market Operative', 'Monitors market activity and price changes.'],
  ['liquidity', 'Liquidity Verifier', 'Checks the spread and available liquidity.'],
  ['master', 'Master Strategist', 'Reviews market signals against the strategy.'],
  ['risk', 'Risk Manager', 'Checks exposure and position limits.'],
  ['pilot', 'Pilot Executioner', 'Handles order execution after checks are complete.'],
];

export default function TerminalEAgentsBanner({ children }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => setIndex(i => (i + 1) % agents.length), 3000);
    return () => clearInterval(timer);
  }, [playing]);
  return <>
    <header className="mg-mast">
      {children}
      {agents.map(([id], i) => (
        <img key={id} className="mg-rotating-agent" data-active={index === i}
          src={id === 'pilot' ? '/pilot/portrait.webp' : '/pilot/' + id + '.webp'} alt="" />
      ))}
    </header>
    <section className="mg-workflow" aria-label="Agent workflow preview">
    <div className="mg-roster">
      {agents.map(([id, name], i) => (
        <button key={id} aria-label={name} aria-pressed={index === i} onClick={() => setIndex(i)}>
          <span><img src={'/pilot/models/' + id + '.webp'} alt="" /></span>
          <b>{name}</b>
        </button>
      ))}
    </div>
    <div className="mg-stage">
      <button aria-label={playing ? 'Pause rotation' : 'Resume rotation'} onClick={() => setPlaying(p => !p)}>
        {playing ? <Pause size={15}/> : <Play size={15}/>}
      </button>
      <strong>{agents[index][1]}</strong><span>{agents[index][2]}</span>
    </div>
    </section>
  </>;
}

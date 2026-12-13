import React, { useEffect, useState } from 'react';
import { Activity, Bot, FileCheck2, Radar, ShieldAlert, Waves } from 'lucide-react';

const AGENTS = [
  {
    id: 'scanner',
    name: 'Market Scanner',
    desc: 'Finds candidate setups',
    status: 'SCANNING',
    telemetry: 'Scanning XAU/USD, BTC/USDT, EUR/USD orderflow & momentum breakouts...',
    avatar: '/agents/market-scanner.jpg',
  },
  {
    id: 'liquidity',
    name: 'Liquidity Checker',
    desc: 'Checks quotes and spreads',
    status: 'VERIFYING',
    telemetry: 'Spread verified at 0.14 pips • Deep institutional liquidity confirmed.',
    avatar: '/agents/liquidity-checker.jpg',
  },
  {
    id: 'analyst',
    name: 'Signal Analyst',
    desc: 'Reviews setup evidence',
    status: 'ANALYZING',
    telemetry: 'Multi-timeframe confluence 92.4% • Institutional structure aligned.',
    avatar: '/agents/signal-analyst.jpg',
  },
  {
    id: 'guardian',
    name: 'Risk Guardian',
    desc: 'Checks exposure and limits',
    status: 'GUARDING',
    telemetry: 'Drawdown guard active • Position sizing within strict 1.5% risk cap.',
    avatar: '/agents/risk-guardian.jpg',
  },
  {
    id: 'logger',
    name: 'Activity Logger',
    desc: 'Records workflow decisions',
    status: 'LOGGING',
    telemetry: 'Execution telemetry hashed & archived to SafiraFX ledger.',
    avatar: '/agents/activity-logger.jpg',
  },
];

export default function TerminalEAgentsBanner() {
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % AGENTS.length);
    }, 2400);
    return () => clearInterval(id);
  }, []);

  const current = AGENTS[activeIdx];

  return (
    <section className="sf-eagents-wrap">
      <style>{`
        .sf-eagents-wrap {
          position: relative;
          background: radial-gradient(circle at 18% 0%, rgba(212, 175, 55, 0.14), transparent 45%),
                      radial-gradient(circle at 85% 100%, rgba(192, 198, 208, 0.1), transparent 45%),
                      #0d0e12;
          border: 1px solid rgba(212, 175, 55, 0.32);
          border-radius: 20px;
          padding: 20px 24px 18px;
          margin-bottom: 18px;
          overflow: hidden;
          box-shadow: 0 14px 36px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.08);
        }
        .sf-eagents-head {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
          margin-bottom: 22px;
        }
        .sf-eagents-title {
          font-size: 1.05rem;
          font-weight: 800;
          color: #ffffff;
          letter-spacing: -0.01em;
        }
        .sf-eagents-sub {
          font-size: 0.78rem;
          color: #9ca3af;
          margin-top: 2px;
        }
        .sf-live-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 5px 12px;
          border-radius: 999px;
          font-size: 0.7rem;
          font-weight: 700;
          letter-spacing: 0.06em;
          color: #f5d77f;
          background: rgba(212, 175, 55, 0.12);
          border: 1px solid rgba(212, 175, 55, 0.35);
        }
        .sf-live-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #f5d77f;
          box-shadow: 0 0 10px #d4af37;
          animation: sfPulse 1.4s infinite ease-in-out;
        }
        .sf-pipeline {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 6px;
          position: relative;
        }
        .sf-node {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          cursor: pointer;
          position: relative;
          z-index: 2;
        }
        .sf-avatar-ring {
          width: 78px;
          height: 78px;
          border-radius: 20px;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #0d0e12;
          border: 1.5px solid rgba(192, 198, 208, 0.24);
          transition: all 0.35s ease;
          position: relative;
          margin-bottom: 10px;
        }
        .sf-avatar-ring img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
        }
        .sf-node.is-active .sf-avatar-ring {
          border-color: #f5d77f;
          background: linear-gradient(145deg, rgba(212, 175, 55, 0.24), #121318);
          box-shadow: 0 0 26px rgba(212, 175, 55, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.25);
          animation: sfFloat 2.2s ease-in-out infinite;
        }
        .sf-beam {
          flex: 0.7;
          height: 2px;
          margin-top: 30px;
          background: rgba(192, 198, 208, 0.16);
          position: relative;
          overflow: hidden;
          border-radius: 2px;
        }
        .sf-beam::after {
          content: '';
          position: absolute;
          top: 0;
          left: -40%;
          width: 45%;
          height: 100%;
          background: linear-gradient(90deg, transparent, #f5d77f, #ffffff, transparent);
          animation: sfBeamTravel 2.2s linear infinite;
        }
        .sf-node-name {
          font-size: 0.82rem;
          font-weight: 700;
          color: #e5e7eb;
          margin-bottom: 2px;
        }
        .sf-node.is-active .sf-node-name { color: #f5d77f; }
        .sf-node-desc {
          font-size: 0.7rem;
          color: #8b95a5;
        }
        .sf-telemetry-bar {
          margin-top: 18px;
          padding: 9px 14px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(192, 198, 208, 0.12);
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 0.75rem;
          color: #d1d5db;
        }
        @keyframes sfPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(0.8); }
        }
        @keyframes sfFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-5px); }
        }
        @keyframes sfBeamTravel {
          0% { left: -45%; }
          100% { left: 110%; }
        }
        @media (max-width: 760px) {
          .sf-pipeline { flex-direction: column; align-items: stretch; gap: 12px; }
          .sf-beam { display: none; }
          .sf-node { flex-direction: row; text-align: left; gap: 12px; }
          .sf-avatar-ring { margin-bottom: 0; width: 46px; height: 46px; }
        }
      `}</style>

      <div className="sf-eagents-head">
        <div>
          <div className="sf-eagents-title">Terminal EAgents</div>
          <div className="sf-eagents-sub">Autonomous SafiraFX workflow from market scan to activity log.</div>
        </div>
        <div className="sf-live-pill">
          <span className="sf-live-dot" />
          {current.status} &bull; {current.name.toUpperCase()}
        </div>
      </div>

      <div className="sf-pipeline">
        {AGENTS.map((agent, idx) => {
          const isActive = idx === activeIdx;
          return (
            <React.Fragment key={agent.id}>
              <div
                className={`sf-node ${isActive ? 'is-active' : ''}`}
                onClick={() => setActiveIdx(idx)}
              >
                <div className="sf-avatar-ring">
                  <img src={agent.avatar} alt={agent.name} />
                </div>
                <div>
                  <div className="sf-node-name">{agent.name}</div>
                  <div className="sf-node-desc">{agent.desc}</div>
                </div>
              </div>
              {idx < AGENTS.length - 1 && <div className="sf-beam" />}
            </React.Fragment>
          );
        })}
      </div>

      <div className="sf-telemetry-bar">
        <Activity size={14} color="#d4af37" style={{ flexShrink: 0 }} />
        <strong style={{ color: '#f5d77f' }}>[{current.name}]</strong>
        <span>{current.telemetry}</span>
      </div>
    </section>
  );
}

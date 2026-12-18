import React from 'react';

const destinations = {
  admin: 'Opening The Admin Console',
  super_admin: 'Opening The Master Admin Console',
  user: 'Opening Your Workspace',
};

export default function LoginLoadingScreen({ role = 'user' }) {
  return (
    <main className="sf-session-loader" role="status" aria-live="polite">
      <div className="sf-session-panel">
        <div className="sf-session-orbit" aria-hidden="true">
          <img src="/brand/safira-markets.png" alt="Safira Markets" />
        </div>

        <div className="sf-session-track" aria-hidden="true"><span /></div>
        <p>{destinations[role] || destinations.user}</p>
      </div>
    </main>
  );
}

import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App.jsx';
import { ready } from './services/remote.js';
ready();

class Guard extends React.Component {
  constructor(p) { super(p); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div style={{ padding: 32, fontFamily: 'IBM Plex Sans Arabic, system-ui', textAlign: 'center' }}>
        <h2>صار خطأ بسيط · Something went wrong</h2>
        <p style={{ color: '#6B7280', fontSize: 13 }} dir="ltr">{String(this.state.err && this.state.err.message)}</p>
        <button style={{ height: 52, padding: '0 24px', borderRadius: 16, border: 0, background: '#1D4ED8', color: '#fff', fontSize: 17, fontWeight: 700 }}
          onClick={() => { try { localStorage.removeItem('sanad.v1'); sessionStorage.clear(); } catch (e) {} location.hash = ''; location.reload(); }}>ابدأ من جديد · Start over</button>
      </div>
    );
  }
}
createRoot(document.getElementById('root')).render(<Guard><App /></Guard>);

// auto-update: if a newer version was deployed, reload into it (old tabs on phones stay open for days)
(function () {
  const mine = [...document.scripts].map((s) => s.src).find((s) => s.includes('/assets/'));
  if (!mine || !/^https?:/.test(location.href)) return;
  const check = () => fetch('/?v=' + Date.now(), { cache: 'no-store' }).then((r) => r.text()).then((h) => {
    const m = h.match(/\/assets\/index-[^"']+\.js/);
    if (m && !mine.endsWith(m[0])) location.reload();
  }).catch(() => {});
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  setInterval(check, 60000);
})();

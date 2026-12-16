import React from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import App from './App.jsx';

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

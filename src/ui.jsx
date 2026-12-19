import React from 'react';
import { RINGS } from './logoPaths.js';
import { tr, getLang } from './store.js';
import { back, fwd, canBack, canFwd, useNav } from './nav.js';

export function Logo({ size = 170, colors = ['#1D4ED8', '#FFFFFF', '#1D4ED8'], label = tr('شعار سند') }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={label}>
      <g fill="none" strokeWidth="7" strokeLinejoin="round">
        <path d={RINGS[0]} stroke={colors[0]} />
        <path d={RINGS[1]} stroke={colors[1]} />
        <path d={RINGS[2]} stroke={colors[2]} strokeWidth="5" />
      </g>
    </svg>
  );
}

export const CheckCircle = ({ size = 28, fill = '#15803D', ring, style }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0, ...style }}>
    <circle cx="12" cy="12" r="11" fill={fill} stroke={ring} strokeWidth={ring ? 2 : 0} />
    <path d="M7 12.5l3.2 3L17 9" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const BackIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1B1F2A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={getLang() === 'en' ? { transform: 'scaleX(-1)' } : undefined}><path d="M9 6l6 6-6 6" /></svg>
);
export const PhoneIcon = ({ c = '#1D4ED8', s = 26 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="M10.5 18.5h3" /></svg>
);
export const IdIcon = ({ w = 30, h = 24 }) => (
  <svg width={w} height={h} viewBox="0 0 30 24" aria-hidden="true"><rect x="1" y="2" width="28" height="20" rx="3.5" fill="#FFFFFF" stroke="#1B1F2A" strokeWidth="1.8" /><rect x="1.9" y="2.9" width="26.2" height="4.6" rx="2" fill="#1D4ED8" /><rect x="19" y="10" width="7" height="9" rx="1.5" fill="#FFD23F" stroke="#1B1F2A" strokeWidth="1.2" /><circle cx="22.5" cy="13.3" r="1.6" fill="#1B1F2A" /><path d="M20 18.2c.6-1.7 4.4-1.7 5 0" stroke="#1B1F2A" strokeWidth="1.2" fill="none" /><path d="M5 11h10M5 14.5h8M5 18h6" stroke="#1B1F2A" strokeWidth="1.6" strokeLinecap="round" /></svg>
);
export const IdCardBig = () => (
  <svg width="120" height="84" viewBox="0 0 30 21" aria-hidden="true"><rect x="1" y="1" width="28" height="19" rx="3" fill="#FFFFFF" stroke="#1B1F2A" strokeWidth="1.2" /><rect x="1.6" y="1.6" width="26.8" height="4.2" rx="1.8" fill="#1D4ED8" /><rect x="19" y="8.5" width="7" height="9" rx="1.4" fill="#FFD23F" stroke="#1B1F2A" strokeWidth="0.9" /><circle cx="22.5" cy="11.8" r="1.6" fill="#1B1F2A" /><path d="M20 16.7c.6-1.7 4.4-1.7 5 0" stroke="#1B1F2A" strokeWidth="0.9" fill="none" /><path d="M5 10h10M5 13.5h8M5 17h6" stroke="#1B1F2A" strokeWidth="1.2" strokeLinecap="round" /></svg>
);
export const Gauge = ({ w = 30, h = 26, big }) => big ? (
  <svg width="180" height="104" viewBox="0 0 30 17" fill="none" strokeLinecap="round" role="img" aria-label={tr('مؤشر القدرة على السداد')}><path d="M3 15 A12 12 0 0 1 8.9 4.6" stroke="#F5B700" strokeWidth="2.6" /><path d="M11.2 3.6 A12 12 0 0 1 18.8 3.6" stroke="#60A5FA" strokeWidth="2.6" /><path d="M21.1 4.6 A12 12 0 0 1 27 15" stroke="#15803D" strokeWidth="2.6" /><path d="M15 15 L21.5 8" stroke="#1B1F2A" strokeWidth="1.6" /><circle cx="15" cy="15" r="1.8" fill="#1B1F2A" /></svg>
) : (
  <svg width={w} height={h} viewBox="0 0 30 26" fill="none" strokeLinecap="round" aria-hidden="true"><path d="M4 20 A11 11 0 0 1 9.5 10.5" stroke="#F5B700" strokeWidth="3.2" /><path d="M11.5 9.4 A11 11 0 0 1 18.5 9.4" stroke="#60A5FA" strokeWidth="3.2" /><path d="M20.5 10.5 A11 11 0 0 1 26 20" stroke="#15803D" strokeWidth="3.2" /><path d="M15 20 L21 13" stroke="#1B1F2A" strokeWidth="2.2" /><circle cx="15" cy="20" r="2.4" fill="#1B1F2A" /></svg>
);
export const Shield = ({ c = '#1B1F2A', s = 22 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }}><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z" /><path d="M9 12l2 2 4-4" /></svg>
);
export const Bell = ({ s = 22, c = '#1B1F2A' }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>
);
export const ICONS = {
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20a2 2 0 0 0 4 0',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9 12l2 2 4-4',
  check: 'M5 12.5l4.5 4.5L19 7',
  gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0',
};

const Arrow = ({ d }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1B1F2A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
export function NavButtons() {
  useNav();
  const b = canBack(), f = canFwd();
  return (
    <div dir="ltr" style={{ display: 'flex', gap: 8 }}>
      <button className="back" aria-label={tr('رجوع')} disabled={!b} onClick={back} style={{ opacity: b ? 1 : 0.35 }}><Arrow d="M15 6l-6 6 6 6" /></button>
      <button className="back" aria-label={tr('للأمام')} disabled={!f} onClick={fwd} style={{ opacity: f ? 1 : 0.35 }}><Arrow d="M9 6l6 6-6 6" /></button>
    </div>
  );
}
export function TopBar({ label = '', extra = null }) {
  const en = getLang() === 'en';
  const lab = extra ? <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span className="step">{label}</span>{extra}</div> : <span className="step">{label}</span>;
  return (
    <div className="topbar">
      {en ? <NavButtons /> : lab}
      {en ? lab : <NavButtons />}
    </div>
  );
}
export function Title({ children, sub, size }) {
  return (
    <div className="stack" style={{ gap: 10 }}>
      <h1 className="h1" style={size ? { fontSize: size } : undefined}>{children}</h1>
      {sub && <p className="sub">{sub}</p>}
    </div>
  );
}
export const Rows = ({ items }) => (
  <div className="rows">{items.map(([k, v]) => <div className="row" key={k}><span>{k}</span><span>{v}</span></div>)}</div>
);
export const BigCheck = () => (
  <div style={{ width: 96, height: 96, borderRadius: '50%', background: '#F0FDF4', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
    <CheckCircle size={64} />
  </div>
);

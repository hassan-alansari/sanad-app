import { useEffect, useState } from 'react';
import { EN, MONTHS_EN } from './en.js';
import { fetchCircle, myId, setMyName, payMonth, logEvent } from './services/remote.js';

const KEY = 'sanad.v1';
export const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
let lang = (() => { try { return localStorage.getItem('sanad.lang') || 'ar'; } catch (e) { return 'ar'; } })();
export const getLang = () => lang;
export const tr = (ar) => (lang === 'en' ? (EN[ar] ?? ar) : ar);
export const mo = (i) => (lang === 'en' ? MONTHS_EN : MONTHS)[((i % 12) + 12) % 12];
export function setLang(l) { lang = l; try { localStorage.setItem('sanad.lang', l); } catch (e) {} state = { ...state }; subs.forEach((f) => f(state)); }
export const fmt = (n) => Number(n).toLocaleString('en-US');

// a jamiya starts in the current real month until it is full (then its dates are fixed)
const _now = new Date();
export const NOW_START = _now.getMonth(), NOW_YEAR = _now.getFullYear();
export const TAKAFUL = { type: 'takaful', amount: 100, size: 10, start: NOW_START, year: NOW_YEAR, taken: [1, 2, 4, 9] };
export const TAKAFUL_LIST = [
  { id: 'takaful', amount: 100, size: 10, left: 6, start: 0, taken: [1, 2, 4, 9] },
  { id: 't2', amount: 50, size: 6, left: 4, start: 1, taken: [2, 5] },
  { id: 't3', amount: 200, size: 12, left: 7, start: 0, taken: [1, 3, 7, 10, 11] },
];
export const CLASSIC_LIST = [
  { id: 'c1', amount: 100, size: 10, left: 6, start: 0, taken: [1, 3, 4, 8] },
  { id: 'c2', amount: 200, size: 6, left: 2, start: 1, taken: [1, 2, 4, 5] },
  { id: 'c3', amount: 50, size: 12, left: 9, start: 0, taken: [1, 2, 6] },
];

const fresh = () => ({ v3: true,
  phone: '', verified: { phone: false, id: false, ci: false }, civil: '', limit: 250,
  nick: '', showNick: true, notif: true, memberNo: String(1000 + Math.floor(Math.random() * 9000)),
  circles: [], activeId: null, draft: null, pendingJoin: null, payments: [],
});

let state = load();
// v3: guest sign-in replaced the old device codes; earlier jamiyas belong to old test data, so start clean
if (state.circles.length && !state.v3) { state = { ...state, circles: [], activeId: null, payments: [], v3: true }; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
if (!state.v3) state = { ...state, v3: true };
if (state.circles.some((c) => !c.remote)) {
  state = { ...state, circles: state.circles.filter((c) => c.remote), activeId: null, payments: state.payments.filter((p) => state.circles.some((c) => c.remote && c.id === p.c)) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
}
const subs = new Set();
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.verified) return { ...fresh(), ...s }; } catch (e) {}
  return fresh();
}
export function getState() { return state; }
export function setState(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  subs.forEach((f) => f(state));
}
export function resetAll() { try { localStorage.removeItem(KEY); } catch (e) {} state = fresh(); subs.forEach((f) => f(state)); }
export function useStore() {
  const [s, set] = useState(state);
  useEffect(() => { subs.add(set); return () => subs.delete(set); }, []);
  return s;
}

export const isVerified = (s) => s.verified.phone && s.verified.id && s.verified.ci;
export const active = (s) => s.circles.find((c) => c.id === s.activeId) || [...s.circles].reverse().find((c) => c.current <= c.size) || s.circles[s.circles.length - 1] || null;
export const monthOf = (c, n) => { const i = c.start + n - 1; return { m: mo(i), y: c.year + Math.floor(i / 12) }; };
export const typeName = (t) => tr(t === 'takaful' ? 'تكافلية' : 'تقليدية');
export const shownName = (s) => (s.showNick && s.nick.trim() ? s.nick.trim() : tr('عضو ') + s.memberNo);

export function makeCode() {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let c = '';
  for (let i = 0; i < 5; i++) c += a[Math.floor(Math.random() * a.length)];
  return c;
}
export function joinCircle(d) {
  const c = { id: 'j' + Date.now(), code: d.code || makeCode(), type: d.type, amount: d.amount, size: d.size,
    turn: d.turn, start: d.start ?? NOW_START, year: d.year ?? NOW_YEAR, current: d.current ?? 1, mine: !!d.mine, paid: {},
    remote: !!d.remote, members: d.members || [], rpay: [] };
  setState((s) => ({ circles: [...s.circles, c], activeId: c.id, draft: null, pendingJoin: null }));
  return c;
}
export function updateCircle(id, patch) {
  setState((s) => ({ circles: s.circles.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));
}
// storage that never throws (sandboxed frames / private mode)
const mem = {};
export const ss = {
  getItem: (k) => { try { return sessionStorage.getItem(k); } catch (e) { return mem[k] ?? null; } },
  setItem: (k, v) => { mem[k] = v; try { sessionStorage.setItem(k, v); } catch (e) {} },
  clear: () => { for (const k in mem) delete mem[k]; try { sessionStorage.clear(); } catch (e) {} },
};

// pull the shared state of a jam'iya (members, payments, current month) into this device
export async function syncCircle(c) {
  if (!c || !c.remote) return;
  try {
    const r = await fetchCircle(c.code);
    if (!r) { setState((st) => ({ circles: st.circles.filter((x) => x.id !== c.id), activeId: st.activeId === c.id ? null : st.activeId })); return; }
    const me = myId();
    const cur = getState().circles.find((x) => x.id === c.id) || c;
    const paid = {};
    r.payments.filter((p) => p.member_id === me).forEach((p) => { paid[p.month] = cur.paid[p.month] || { m: 'knet', tx: '' }; });
    // auto-pay: deduct this month's installment once the jamiya is running
    if (cur.auto && r.members.length >= r.size && r.current <= r.size && !paid[r.current] && r.members.some((m) => m.member_id === me)) {
      const tx = 'AUTO-' + Math.floor(10000 + Math.random() * 89999);
      try { await payMonth(c.code, r.current, 'auto', tx); paid[r.current] = { m: 'auto', tx, auto: true }; logEvent('autopay', { phone: getState().phone, jamiya: c.code, amount: String(r.amount), info: 'month ' + r.current }); r.payments.push({ member_id: me, month: r.current }); } catch (e) {}
    }
    const mine = r.members.find((m) => m.member_id === me);
    // keep my nickname (or anonymous number) up to date for the other members
    const st = getState(), want = st.showNick && st.nick.trim() ? st.nick.trim() : 'عضو ' + st.memberNo;
    if (mine && mine.name !== want) { setMyName(want).catch(() => {}); logEvent('nickname', { phone: st.phone, nick: want }); mine.name = want; }
    updateCircle(c.id, { start: r.start ?? cur.start, year: r.year ?? cur.year, current: r.current || 1, members: r.members, rpay: r.payments, paid, mine: r.creator === me, owner: r.creator, type: r.type || cur.type, turn: mine ? mine.turn : cur.turn });
  } catch (e) { /* offline: keep last known */ }
}
export const syncAll = () => Promise.all(getState().circles.filter((c) => c.remote).map(syncCircle));
export const isFull = (c) => !c.remote || (c.members || []).length >= c.size;

// تكافلية: same installment for all, payout grows with the turn (early turns get a bit less, late turns a bit more; total = pot)
export const payoutOf = (c, turn) => {
  const pot = c.amount * c.size;
  if (c.type !== 'takaful') return pot;
  return Math.round(pot + (turn - (c.size + 1) / 2) * pot * 0.01);
};
export const gainOf = (c, turn) => { const pot = c.amount * c.size; return ((payoutOf(c, turn) - pot) / pot) * 100; };

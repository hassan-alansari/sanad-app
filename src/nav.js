import { useEffect, useState } from 'react';

// In-app history so the back/forward buttons know when they can move.
const cur = () => window.location.hash.replace(/^#\/?/, '');
let nav = (() => { try { const n = JSON.parse(sessionStorage.getItem('sanad.nav')); if (n && n.stack[n.i] === cur()) return n; } catch (e) {} return { stack: [cur()], i: 0 }; })();
const subs = new Set();
const save = () => { try { sessionStorage.setItem('sanad.nav', JSON.stringify(nav)); } catch (e) {} subs.forEach((f) => f({ ...nav })); };

let silent = false;
function setHash(path, replace) {
  silent = true;
  try { const h = '#/' + path; if (replace) window.history.replaceState(null, '', h); else window.location.hash = h; } catch (e) {}
  setTimeout(() => { silent = false; }, 0);
}
export const current = () => nav.stack[nav.i] || '';
export function go(path, replace) {
  if (path === nav.stack[nav.i]) return;
  if (replace) nav = { stack: [...nav.stack.slice(0, nav.i), path], i: nav.i };
  else nav = { stack: [...nav.stack.slice(0, nav.i + 1), path], i: nav.i + 1 };
  save(); setHash(path, replace);
}
export const canBack = () => nav.i > 0;
export const canFwd = () => nav.i < nav.stack.length - 1;
export function back() { if (!canBack()) return; nav = { ...nav, i: nav.i - 1 }; save(); setHash(nav.stack[nav.i], true); }
export function fwd() { if (!canFwd()) return; nav = { ...nav, i: nav.i + 1 }; save(); setHash(nav.stack[nav.i], true); }

// browser/OS back gestures or typed links
window.addEventListener('hashchange', () => {
  if (silent) return;
  const h = cur();
  if (h === nav.stack[nav.i]) return;
  if (h === nav.stack[nav.i - 1]) nav = { ...nav, i: nav.i - 1 };
  else if (h === nav.stack[nav.i + 1]) nav = { ...nav, i: nav.i + 1 };
  else nav = { stack: [...nav.stack.slice(0, nav.i + 1), h], i: nav.i + 1 };
  save();
});

export function useNav() {
  const [n, set] = useState(nav);
  useEffect(() => { subs.add(set); return () => subs.delete(set); }, []);
  return n;
}

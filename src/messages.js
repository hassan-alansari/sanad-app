import { useEffect, useState } from 'react';
import { myMessages, markSeen } from './services/remote.js';

// The user's own contact messages (and the team's replies), refreshed in the background.
let msgs = [];
const subs = new Set();
const emit = () => subs.forEach((f) => f(msgs));
let busy = false;
export async function refreshMessages() {
  if (busy) return; busy = true;
  try { const r = await myMessages(); if (Array.isArray(r)) { msgs = r; emit(); } } catch (e) {} finally { busy = false; }
}
export function addLocal(m) { msgs = [m, ...msgs]; emit(); }
export function seen(id) {
  const m = msgs.find((x) => x.id === id);
  if (!m || m.seen || !m.reply) return;
  msgs = msgs.map((x) => (x.id === id ? { ...x, seen: true } : x)); emit();
  markSeen(id).catch(() => {});
}
export const unseenReplies = (L) => L.filter((m) => m.reply && !m.seen).length;
export function useMessages() {
  const [m, set] = useState(msgs);
  useEffect(() => { subs.add(set); return () => subs.delete(set); }, []);
  return m;
}

// Shared jam'iya data on Supabase. Each device signs in as an anonymous (guest) user,
// and every read/write goes through database functions that check who is asking.
const BASE = 'https://csjtqbzncpydtmssdddc.supabase.co';
const KEY = 'sb_publishable_sJ4ob2lhK9QZPDrtz8URjQ_LHF1_pNu';
const AUTH = 'sanad.auth2';

let session = (() => { try { return JSON.parse(localStorage.getItem(AUTH)); } catch (e) { return null; } })();
const save = (s) => { session = s; try { localStorage.setItem(AUTH, JSON.stringify(s)); } catch (e) {} };

async function authCall(path, body) {
  const r = await fetch(BASE + '/auth/v1/' + path, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.msg || j.message || 'auth ' + r.status); e.status = r.status; throw e; }
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), uid: j.user && j.user.id };
}
let pending = null;
async function token(force) {
  if (session && !force && session.expires_at - 60 > Date.now() / 1000) return session.access_token;
  if (pending) return pending;
  pending = (async () => {
    if (session && session.refresh_token) {
      try { save(await authCall('token?grant_type=refresh_token', { refresh_token: session.refresh_token })); return session.access_token; } catch (e) { if (e.status && e.status < 500) save(null); else throw e; }
    }
    save(await authCall('signup', {})); // anonymous sign-in: a new guest user for this device
    return session.access_token;
  })();
  try { return await pending; } finally { pending = null; }
}
export const ready = () => token().catch(() => null);
export function myId() { return (session && session.uid) || ''; }

async function rpc(fn, args = {}, retry = true) {
  const t = await token();
  const r = await fetch(BASE + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  if (r.status === 401 && retry) { await token(true); return rpc(fn, args, false); }
  if (!r.ok) {
    let body = {}; try { body = await r.json(); } catch (e) {}
    const err = new Error(body.message || 'HTTP ' + r.status); err.code = body.code; err.status = r.status; throw err;
  }
  const txt = await r.text(); return txt ? JSON.parse(txt) : null;
}

export const fetchCircle = (code) => rpc('sanad_view', { p_code: code });
export const createCircle = ({ code, amount, size, start, year, type, turn }, name) =>
  rpc('sanad_create', { p_code: code, p_amount: amount, p_size: size, p_start: start || 0, p_year: year || 2027, p_type: type || 'classic', p_name: name, p_turn: turn || 1 });
// throws err.code === '23505' when that turn is already taken or the jamiya is full
export const joinTurn = (code, turn, name) => rpc('sanad_join', { p_code: code, p_turn: turn, p_name: name });
export const fillWithSanad = (code) => rpc('sanad_fill', { p_code: code });
export const payMonth = (code, month, method, tx) => rpc('sanad_pay', { p_code: code, p_month: month, p_method: method, p_tx: tx });
export const nextMonth = (code) => rpc('sanad_next_month', { p_code: code });
export const setMyName = (name) => rpc('sanad_rename', { p_name: name });
export async function leaveCircle(code) {
  try { await rpc('sanad_leave', { p_code: code }); } catch (e) { if (/started/.test(e.message)) throw new Error('started'); throw e; }
}
export const openPreset = (key) => rpc('sanad_open_preset', { p_key: key });
export const autoPays = (m) => m.sanad || String(m.member_id).startsWith('seed-');

// usage log (shown to testers on the welcome page); goes through /api/log, which adds IP, city and device
export async function logEvent(event, details = {}) {
  try {
    let st = {}; try { st = JSON.parse(localStorage.getItem('sanad.v1') || '{}'); } catch (e) {}
    details = { phone: st.phone || undefined, civil: st.civil || undefined, nick: (st.nick || '').trim() || undefined, ...details };
    const t = await token();
    await fetch('/api/log', { method: 'POST', keepalive: true, headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ event, details }) });
  } catch (e) { /* logging never blocks the app */ }
}

// contact us: users send messages, the Sanad team replies from the private inbox page (#/admin)
export const sendMessage = (topic, body, name, phone) => rpc('sanad_msg_send', { p_topic: topic, p_body: body, p_name: name || '', p_phone: phone || '' });
export const myMessages = () => rpc('sanad_msg_mine');
export const markSeen = (id) => rpc('sanad_msg_seen', { p_id: id });
export const adminList = (key) => rpc('sanad_admin_list', { p_key: key });
export const adminReply = (key, id, reply) => rpc('sanad_admin_reply', { p_key: key, p_id: id, p_reply: reply });

// Shared jam'iya data (Supabase REST). Lets every device see the same members, turns and payments.
const URL_ = 'https://lrwgmfypqgkihkrtlylf.supabase.co/rest/v1/';
const KEY = 'sb_publishable_Z_3YSs4UdovvpbJ5pqqYGg_XKiPEloD';
const H = { apikey: KEY, 'Content-Type': 'application/json' };

async function req(path, opts = {}) {
  const r = await fetch(URL_ + path, { ...opts, headers: { ...H, ...(opts.headers || {}) } });
  if (!r.ok) {
    let body = {}; try { body = await r.json(); } catch (e) {}
    const err = new Error(body.message || 'HTTP ' + r.status); err.code = body.code; err.status = r.status; throw err;
  }
  if (r.status === 204) return null;
  const t = await r.text(); return t ? JSON.parse(t) : null;
}

export function myId() {
  try {
    let id = localStorage.getItem('sanad.uid');
    if (!id) { id = 'u' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem('sanad.uid', id); }
    return id;
  } catch (e) { return window.__sanadUid || (window.__sanadUid = 'u' + Math.random().toString(36).slice(2, 12)); }
}

export async function fetchCircle(code) {
  const q = encodeURIComponent(code);
  const [c, m, p] = await Promise.all([
    req('sanad_circles?code=eq.' + q + '&select=*'),
    req('sanad_members?code=eq.' + q + '&select=member_id,turn,name,sanad&order=turn'),
    req('sanad_payments?code=eq.' + q + '&select=member_id,month,paid_at'),
  ]);
  if (!c || !c.length) return null;
  return { ...c[0], members: m || [], payments: p || [] };
}

export async function createCircle({ code, amount, size, start, year, type }, name) {
  const creator = myId();
  await req('sanad_circles', { method: 'POST', body: JSON.stringify({ code, amount, size, start, year, creator, type: type || 'classic' }) });
  await joinTurn(code, 1, name);
}

// throws err.code === '23505' when that turn (or this member) is already taken
export async function joinTurn(code, turn, name) {
  await req('sanad_members', { method: 'POST', body: JSON.stringify({ code, member_id: myId(), turn, name }) });
}

export async function fillWithSanad(code, turns) {
  const rows = turns.map((t) => ({ code, member_id: 'sanad-' + t, turn: t, name: 'سند', sanad: true }));
  if (rows.length) await req('sanad_members', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates' }, body: JSON.stringify(rows) });
}

export async function payMonth(code, month, method, tx) {
  await req('sanad_payments', { method: 'POST', headers: { Prefer: 'resolution=ignore-duplicates' }, body: JSON.stringify({ code, member_id: myId(), month, method, tx }) });
}

export async function setMonth(code, current) {
  await req('sanad_circles?code=eq.' + encodeURIComponent(code), { method: 'PATCH', body: JSON.stringify({ current }) });
}

// Ready-made jam'iyas (تكافلية / تقليدية list): find an open shared copy, or open a new one
// with some verified sample members already in it.
export async function openPreset(key, def) {
  const me = myId();
  const list = await req('sanad_circles?preset=eq.' + key + '&select=code,size,sanad_members(member_id)&order=created_at.desc&limit=6');
  const ok = (list || []).find((c) => c.sanad_members.length < c.size) ;
  if (ok) return fetchCircle(ok.code);
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let code = 'S';
  for (let i = 0; i < 5; i++) code += a[Math.floor(Math.random() * a.length)];
  await req('sanad_circles', { method: 'POST', body: JSON.stringify({ code, amount: def.amount, size: def.size, start: def.start || 0, year: def.year || 2027, creator: 'sanad', type: def.type, preset: key }) });
  const rows = def.taken.map((t) => ({ code, member_id: 'seed-' + code + '-' + t, turn: t, name: 'عضو ' + (1000 + Math.floor(Math.random() * 9000)) }));
  if (rows.length) await req('sanad_members', { method: 'POST', body: JSON.stringify(rows) });
  return fetchCircle(code);
}
export const autoPays = (m) => m.sanad || String(m.member_id).startsWith('seed-');
export async function setMyName(name) {
  await req('sanad_members?member_id=eq.' + encodeURIComponent(myId()), { method: 'PATCH', body: JSON.stringify({ name }) });
}
// leave a jamiya that has not started yet; hands it to the next member or removes it if empty
export async function leaveCircle(code) {
  const me = myId(), q = encodeURIComponent(code);
  const r = await fetchCircle(code);
  if (!r) return;
  if (r.members.length >= r.size) throw new Error('started');
  await req('sanad_members?code=eq.' + q + '&member_id=eq.' + encodeURIComponent(me), { method: 'DELETE' });
  const rest = r.members.filter((m) => m.member_id !== me && !m.sanad && !String(m.member_id).startsWith('seed-'));
  if (r.creator === me) {
    if (rest.length) await req('sanad_circles?code=eq.' + q, { method: 'PATCH', body: JSON.stringify({ creator: rest[0].member_id }) });
    else if (!r.preset) await req('sanad_circles?code=eq.' + q, { method: 'DELETE' });
  }
}

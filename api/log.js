// Adds the visitor's IP, city and device to a log event, then saves it in Supabase.
// The secret comes from a Vercel environment variable and never reaches the browser.
const BASE = 'https://lrwgmfypqgkihkrtlylf.supabase.co';
const KEY = 'sb_publishable_Z_3YSs4UdovvpbJ5pqqYGg_XKiPEloD';

function device(ua = '') {
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac OS X/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /Linux/.test(ua) ? 'Linux' : 'Other';
  const ver = (ua.match(/OS (\d+)[_.](\d+)/) || ua.match(/Android (\d+(\.\d+)?)/) || []).slice(1, 3).filter(Boolean).join('.');
  const androidModel = (ua.match(/Android [^;]+; ([^)]+?)( Build|\))/) || [])[1];
  const br = /EdgA?\//.test(ua) ? 'Edge' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /FxiOS|Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return [os + (ver && os !== 'Mac' ? ' ' + (os === 'Android' ? ver : 'iOS ' + ver) : ''), androidModel, br].filter(Boolean).join(', ');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return res.status(401).end();
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  const dec = (v) => { try { return decodeURIComponent(v || ''); } catch (e) { return v || ''; } };
  const ip = String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || '').split(',')[0].trim();
  const r = await fetch(BASE + '/rest/v1/rpc/sanad_log', {
    method: 'POST',
    headers: { apikey: KEY, Authorization: auth, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      p_secret: process.env.SANAD_LOG_SECRET, p_event: String(body.event || '').slice(0, 40), p_details: body.details || {},
      p_device: device(String(req.headers['user-agent'] || '')), p_ip: ip,
      p_city: dec(req.headers['x-vercel-ip-city']), p_country: String(req.headers['x-vercel-ip-country'] || ''),
    }),
  });
  res.status(r.ok ? 204 : 502).end();
}

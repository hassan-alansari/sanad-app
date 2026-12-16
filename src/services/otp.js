// Phone verification service.
// DEMO mode (default): no SMS is sent; a 4-digit code is generated and shown on screen.
// To go live, set VITE_OTP_MODE=supabase and VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY,
// then connect an SMS provider (e.g. Twilio) in Supabase Auth > Phone. SMS to Kuwait is paid per message.
const MODE = import.meta.env.VITE_OTP_MODE || 'demo';
let demoCode = null;

export const otpIsDemo = MODE === 'demo';

export async function sendOtp(phoneE164) {
  if (MODE === 'supabase') {
    const r = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/otp`, {
      method: 'POST',
      headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: phoneE164 }),
    });
    if (!r.ok) throw new Error('send_failed');
    return { demoCode: null };
  }
  demoCode = String(Math.floor(1000 + Math.random() * 9000));
  return { demoCode };
}

export async function verifyOtp(phoneE164, code) {
  if (MODE === 'supabase') {
    const r = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/verify`, {
      method: 'POST',
      headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: phoneE164, token: code, type: 'sms' }),
    });
    return r.ok;
  }
  return code === demoCode;
}

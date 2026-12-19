import React, { useEffect, useRef, useState } from 'react';
import {
  useStore, getState, setState, resetAll, isVerified, active, monthOf, typeName, shownName, fmt,
  TAKAFUL, TAKAFUL_LIST, CLASSIC_LIST, joinCircle, updateCircle, makeCode, tr, mo, getLang, setLang, ss, syncCircle, syncAll, isFull, payoutOf, gainOf, NOW_START, NOW_YEAR,
} from './store.js';
import { fetchCircle, createCircle, joinTurn, fillWithSanad, payMonth, nextMonth, myId, openPreset, autoPays, leaveCircle, logEvent, sendMessage, adminList, adminReply } from './services/remote.js';
import { go, useNav } from './nav.js';
import { useMessages, refreshMessages, addLocal, seen, unseenReplies } from './messages.js';
import { sendOtp, verifyOtp, otpIsDemo } from './services/otp.js';
import {
  Logo, CheckCircle, PhoneIcon, IdIcon, IdCardBig, Gauge, Shield, Bell, ICONS, TopBar, Title, Rows, BigCheck,
} from './ui.jsx';

/* ---------------- router (hash based: works on any static host) ---------------- */
export { go };
function useRoute() {
  const n = useNav();
  return (n.stack[n.i] || '').split('/');
}

/* ---------------- toast ---------------- */
let toastSet = null;
export const toast = (t) => toastSet && toastSet(t);
function Toast() {
  const [t, setT] = useState(null);
  useEffect(() => { toastSet = (x) => { setT(x); clearTimeout(toastSet.tm); toastSet.tm = setTimeout(() => setT(null), 2400); }; }, []);
  return t ? <div className="toast" role="status">{t}</div> : null;
}

function useCountdown(start = 30) {
  const [left, setLeft] = useState(start);
  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t); }, [left]);
  return [left, () => setLeft(start)];
}
function Resend({ left, onResend }) {
  return left > 0
    ? <p style={{ margin: 0, fontSize: 15, color: '#4B5563', textAlign: 'center' }}>{tr('ما وصلك؟ تقدر تعيد الإرسال بعد')} 0:{String(left).padStart(2, '0')}</p>
    : <button className="resend" onClick={onResend}>{tr('أعد الإرسال')}</button>;
}

export function LangToggle({ style }) {
  const en = getLang() === 'en';
  return <button onClick={() => setLang(en ? 'ar' : 'en')} aria-label={en ? 'التبديل إلى العربية' : 'Switch to English'}
    style={{ height: 36, padding: '0 14px', borderRadius: 999, border: '2px solid rgba(27,31,42,.15)', background: 'rgba(255,255,255,.6)', color: '#1B1F2A', fontSize: 14, fontWeight: 700, ...style }}>{en ? 'العربية' : 'English'}</button>;
}

/* ================================================================ screens */

function Main() {
  const s = useStore();
  return (
    <div className="screen" style={{ padding: 0, gap: 0 }}>
      <div style={{ position: 'relative', flexGrow: 1, background: '#FFD23F', borderRadius: '0 0 40px 40px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 'calc(48px + var(--sat)) 32px 48px', minHeight: 420 }}>
        <LangToggle style={{ position: 'absolute', top: 'calc(16px + var(--sat))', insetInlineEnd: 16 }} />
        <Logo size={170} />
        <h1 style={{ margin: 0, fontSize: 56, lineHeight: 1.05, fontWeight: 700 }}>{tr('سند')}</h1>
        <p style={{ margin: 0, fontSize: 19, lineHeight: 1.5, textAlign: 'center', maxWidth: 280 }}>{tr('جمعيتك تكتمل دائماً، بدون فوائد، ومن غير ما تطلب من أحد')}</p>
      </div>
      <div style={{ padding: '32px 24px calc(40px + var(--sab))', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <button className="btn" style={{ fontSize: 20 }} onClick={() => go(isVerified(s) ? (s.circles.length ? 'my' : 'choose') : 'verify')}>{tr('ابدأ')}</button>
        <button className="link" style={{ fontWeight: 500 }} onClick={() => go('login')}>{tr('عندي حساب؟ تسجيل الدخول')}</button>
      </div>
    </div>
  );
}

function Login() {
  const s = useStore();
  const enter = () => {
    if (isVerified(s)) { toast(tr('أهلاً من جديد')); go(s.circles.length ? 'my' : 'choose'); }
    else go('hawiyati');
  };
  return (
    <div className="screen">
      <TopBar onBack={() => go('')} />
      <Title sub={tr('ادخل بنفس الطريقة اللي سجلت فيها.')}>{tr('أهلاً من جديد')}</Title>
      <div style={{ display: 'flex', justifyContent: 'center', padding: 18, borderRadius: 24, background: '#FFF6D6' }}><IdCardBig /></div>
      <div className="spacer" />
      <div className="stack" style={{ gap: 10 }}>
        <button className="btn" onClick={enter}>{tr('دخول عبر هويتي')}</button>
        <button className="btn2" onClick={() => go('phone')}>{tr('دخول برقم الجوال')}</button>
      </div>
    </div>
  );
}

const STEPS = ['phone', 'id', 'ci'];
const nextStep = (v) => STEPS.findIndex((k) => !v[k]);
const STEP_ROUTE = { phone: 'phone', id: 'hawiyati', ci: 'cinet' };

function Verify() {
  const s = useStore();
  const v = s.verified, cur = nextStep(v);
  const card = (k, i, title, wait, done, icon, iconBg) => {
    const ok = v[k], now = cur === i;
    return (
      <button key={k} onClick={() => go(STEP_ROUTE[STEPS[cur === -1 ? i : Math.min(i, cur)]])}
        style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '16px 18px', borderRadius: 20, color: '#1B1F2A', textAlign: 'start', width: '100%',
          background: ok ? '#F0FDF4' : '#FFFFFF', border: '2px solid ' + (ok ? '#BBF7D0' : now ? '#FFD23F' : '#E5E7EB') }}>
        <div style={{ width: 52, height: 52, borderRadius: 16, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{icon}</div>
        <div style={{ display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
          <span style={{ fontSize: 18, fontWeight: 700 }}>{title}</span>
          <span style={{ fontSize: 15, color: ok ? '#15803D' : '#4B5563' }}>{ok ? done : wait}</span>
        </div>
        {ok && <CheckCircle />}
      </button>
    );
  };
  const btn = [tr('أرسل رمز التحقق'), tr('تحقق عبر هويتي'), tr('تحقق عبر ساينت')][cur];
  // demo shortcut: skip all three checks and go straight to choosing a jamiya
  const skip = () => {
    setState({ verified: { phone: true, id: true, ci: true } });
    logEvent('skip_verify');
    go(s.pendingJoin ? 'turn' : 'choose');
  };
  return (
    <div className="screen" style={{ gap: 28 }}>
      <TopBar onBack={() => go('')} label={tr('الخطوة 1 من 2')} extra={
        <button onClick={skip} style={{ height: 40, padding: '0 18px', borderRadius: 999, border: '2px solid #1D4ED8', background: '#fff', color: '#1D4ED8', fontSize: 15, fontWeight: 700 }}>{tr('تخطي')}</button>
      } />
      <Title size={34} sub={tr('ثلاث خطوات سريعة. اسمك ما ينشاف لباقي أعضاء الجمعية.')}>{tr('خلّنا نتأكد منك')}</Title>
      <div className="stack" style={{ gap: 12 }}>
        {card('phone', 0, tr('رقم الهاتف'), tr('نرسل لك رمز على جوالك'), tr('تم تأكيد رقمك ') + '\u2066' + (s.phone || '') + '\u2069', <PhoneIcon />, '#DBEAFE')}
        {card('id', 1, tr('هويتي'), tr('نتأكد إنك أنت'), tr('تم التحقق من هويتك'), <IdIcon />, '#FFD23F')}
        {card('ci', 2, tr('ساينت'), tr('نتأكد من قدرتك على السداد'), tr('مؤهل: قسط حتى ') + s.limit + tr(' د.ك شهرياً'), <Gauge />, '#F3F4F6')}
      </div>
      <div className="spacer" />
      <div className="stack" style={{ gap: 10 }}>
        {cur === -1
          ? <button className="btn" onClick={() => go(s.pendingJoin ? 'turn' : 'choose')}>{tr('متابعة')}</button>
          : <button className="btn" onClick={() => go(STEP_ROUTE[STEPS[cur]])}>{btn}</button>}
        <p className="note">{tr('نموذج تجريبي: هويتي وساينت هنا محاكاة')}</p>
      </div>
    </div>
  );
}

function Phone() {
  const s = useStore();
  const [num, setNum] = useState(s.phone.replace(/\s/g, ''));
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const clean = num.replace(/\D/g, '').slice(0, 8);
  const valid = /^[4569]\d{7}$/.test(clean);
  const send = async () => {
    if (!valid) { setErr(tr('اكتب رقم كويتي من 8 أرقام يبدأ بـ 5 أو 6 أو 9 أو 4')); return; }
    setBusy(true);
    try {
      const r = await sendOtp('+965' + clean);
      const pretty = clean.slice(0, 4) + ' ' + clean.slice(4);
      ss.setItem('sanad.otp', JSON.stringify({ phone: pretty, demo: r.demoCode }));
      setState({ phone: pretty });
      go('code');
    } catch (e) { setErr(tr('ما قدرنا نرسل الرمز. جرب مرة ثانية.')); }
    setBusy(false);
  };
  return (
    <div className="screen">
      <TopBar onBack={() => go('verify')} label={tr('التحقق 1 من 3')} />
      <Title sub={tr('نرسل لك رمز تحقق برسالة نصية.')}>{tr('رقم جوالك')}</Title>
      <form className="stack" style={{ gap: 8 }} onSubmit={(e) => { e.preventDefault(); send(); }}>
        <label htmlFor="phone" className="label">{tr('رقم الجوال')}</label>
        <div dir="ltr" style={{ display: 'flex', gap: 10 }}>
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 56, padding: '0 16px', borderRadius: 16, background: '#FFF6D6', fontSize: 18, fontWeight: 700 }}>+965</span>
          <input id="phone" className="field" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="5555 0123"
            value={clean.length > 4 ? clean.slice(0, 4) + ' ' + clean.slice(4) : clean}
            onChange={(e) => { setNum(e.target.value); setErr(''); }} style={{ flexGrow: 1, width: 0, letterSpacing: 1 }} />
        </div>
        {err && <p className="err">{err}</p>}
      </form>
      <div className="spacer" />
      <div className="stack" style={{ gap: 10 }}>
        <button className="btn" onClick={send} disabled={busy || clean.length < 8}>{busy ? <span className="spin" /> : tr('أرسل الرمز')}</button>
        {otpIsDemo && <p className="note">{tr('نموذج تجريبي: الرمز يظهر على الشاشة بدل الرسالة')}</p>}
      </div>
    </div>
  );
}

function PhoneCode() {
  const info = JSON.parse(ss.getItem('sanad.otp') || '{}');
  const [demo, setDemo] = useState(info.demo);
  const [d, setD] = useState(['', '', '', '']);
  const [err, setErr] = useState('');
  const [left, restart] = useCountdown(30);
  const refs = [useRef(), useRef(), useRef(), useRef()];
  useEffect(() => { refs[0].current && refs[0].current.focus(); }, []);
  const code = d.join('');
  const check = async (c = code) => {
    if (c.length < 4) return;
    const ok = await verifyOtp('+965' + (info.phone || '').replace(/\s/g, ''), c);
    if (ok) {
      setState((s) => ({ verified: { ...s.verified, phone: true } }));
      logEvent('login', { phone: getState().phone, nick: getState().nick });
      const s = getState();
      if (isVerified(s)) { toast(tr('أهلاً من جديد')); go(s.circles.length ? 'my' : 'choose'); }
      else { toast(tr('تم تأكيد رقمك')); go('verify'); }
    } else { setErr(tr('الرمز غير صحيح، جرب مرة ثانية')); setD(['', '', '', '']); refs[0].current.focus(); }
  };
  const put = (i, val) => {
    const digits = val.replace(/\D/g, '');
    const nd = [...d];
    if (digits.length > 1) { digits.slice(0, 4).split('').forEach((x, k) => { if (i + k < 4) nd[i + k] = x; }); }
    else nd[i] = digits;
    setD(nd); setErr('');
    const nxt = Math.min(3, digits.length > 1 ? i + digits.length : (digits ? i + 1 : i));
    refs[nxt].current && refs[nxt].current.focus();
    if (nd.join('').length === 4) check(nd.join(''));
  };
  const resend = async () => {
    const r = await sendOtp('+965' + (info.phone || '').replace(/\s/g, ''));
    ss.setItem('sanad.otp', JSON.stringify({ ...info, demo: r.demoCode }));
    setDemo(r.demoCode); restart(); toast(tr('أرسلنا رمز جديد'));
  };
  return (
    <div className="screen">
      <TopBar onBack={() => go('phone')} label={tr('التحقق 1 من 3')} />
      <Title sub={<>{tr('أرسلنا رمز من 4 أرقام إلى')} <span dir="ltr">+965 {info.phone}</span></>}>{tr('اكتب الرمز')}</Title>
      {demo && <div className="demo-code">{tr('رمز التجربة:')} <span dir="ltr" style={{ letterSpacing: 3 }}>{demo}</span></div>}
      <div dir="ltr" style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
        {d.map((x, i) => (
          <input key={i} ref={refs[i]} type="text" inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={i === 0 ? 4 : 1}
            aria-label={tr('الرقم ') + (i + 1)} value={x}
            onChange={(e) => put(i, e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Backspace' && !d[i] && i > 0) { refs[i - 1].current.focus(); } }}
            style={{ width: 64, height: 68, border: '2px solid ' + (err ? '#FCA5A5' : '#E5E7EB'), borderRadius: 16, textAlign: 'center', fontSize: 28, fontWeight: 700, color: '#1B1F2A', background: '#FFFFFF' }} />
        ))}
      </div>
      {err && <p className="err" style={{ textAlign: 'center' }}>{err}</p>}
      <Resend left={left} onResend={resend} />
      <div className="spacer" />
      <button className="btn" disabled={code.length < 4} onClick={() => check()}>{tr('تأكيد')}</button>
    </div>
  );
}

function Hawiyati() {
  const s = useStore();
  const [st, setSt] = useState(s.verified.id ? 2 : 0);
  const [civil, setCivil] = useState(s.civil || '');
  const [err, setErr] = useState('');
  const [left, restart] = useCountdown(30);
  const cl = civil.replace(/\D/g, '').slice(0, 12);
  const pretty = [cl.slice(0, 4), cl.slice(4, 8), cl.slice(8)].filter(Boolean).join(' ');
  const go1 = () => {
    if (st === 0) {
      if (cl.length !== 12) { setErr(tr('الرقم المدني 12 رقم')); return; }
      setState({ civil: pretty }); setSt(1); restart();
    } else if (st === 1) {
      setState((x) => ({ verified: { ...x.verified, id: true } })); setSt(2);
      logEvent('id', { phone: getState().phone, civil: getState().civil });
    }
  };
  return (
    <div className="screen">
      <TopBar onBack={() => go('verify')} label={tr('التحقق 2 من 3')} />
      <Title sub={tr('اكتب رقمك المدني، ويوصلك طلب في تطبيق هويتي توافق عليه.')}>{tr('التحقق عبر هويتي')}</Title>
      <div style={{ display: 'flex', justifyContent: 'center', padding: 18, borderRadius: 24, background: '#FFF6D6' }}><IdCardBig /></div>
      {st === 0 && (
        <div className="stack" style={{ gap: 8 }}>
          <label htmlFor="civil" className="label">{tr('الرقم المدني')}</label>
          <input id="civil" className="field" type="text" inputMode="numeric" dir="ltr" placeholder="2950 1012 3456" value={pretty}
            onChange={(e) => { setCivil(e.target.value); setErr(''); }} style={{ textAlign: 'start', letterSpacing: 1 }} />
          {err && <p className="err">{err}</p>}
        </div>
      )}
      {st === 1 && (
        <>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center', padding: 18, borderRadius: 20, border: '2px solid #FFD23F' }}>
            <PhoneIcon s={28} />
            <div className="stack"><span style={{ fontSize: 17, fontWeight: 700 }}>{tr('افتح تطبيق هويتي')}</span><span style={{ fontSize: 15, color: '#4B5563' }}>{tr('بانتظار موافقتك على طلب سند')}</span></div>
          </div>
          <Resend left={left} onResend={() => { restart(); toast(tr('أرسلنا الطلب مرة ثانية')); }} />
        </>
      )}
      {st === 2 && (
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', padding: 18, borderRadius: 20, background: '#F0FDF4', border: '2px solid #BBF7D0' }}>
          <CheckCircle />
          <div className="stack"><span style={{ fontSize: 17, fontWeight: 700, color: '#15803Dtr(' }}>{tr('تم التحقق من هويتك')}</span><span style={{ fontSize: 15, color: ')#4B5563' }}>{tr('اسمك يبقى مخفي عن أعضاء الجمعية')}</span></div>
        </div>
      )}
      <div className="spacer" />
      <div className="stack" style={{ gap: 10 }}>
        {st < 2
          ? <button className="btn" onClick={go1}>{st === 0 ? tr('أرسل الطلب لتطبيق هويتي') : tr('وافقت في التطبيق')}</button>
          : <button className="btn" onClick={() => go(getState().verified.phone ? 'verify' : 'phone')}>{tr('متابعة')}</button>}
        <p className="note">{tr('نموذج تجريبي: هويتي هنا محاكاة')}</p>
      </div>
    </div>
  );
}

function CiNet() {
  const s = useStore();
  const [agree, setAgree] = useState(true);
  const [st, setSt] = useState(s.verified.ci ? 2 : 0);
  const [left, restart] = useCountdown(30);
  return (
    <div className="screen">
      <TopBar onBack={() => go('verify')} label={tr('التحقق 3 من 3')} />
      <Title sub={tr('ساينت يرسل لك طلب موافقة في تطبيق هويتي. بعد موافقتك نشوف ملخص تقريرك بس.')}>{tr('قدرتك على السداد')}</Title>
      {st === 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 20, borderRadius: 20, background: '#F9FAFB' }}>
          <span style={{ fontSize: 15, fontWeight: 700, color: '#374151' }}>{tr('اللي نتأكد منه')}</span>
          {[tr('راتبك الشهري الثابت'), tr('التزاماتك وأقساطك الحالية'), tr('سجلك في السداد')].map((t) => (
            <div key={t} style={{ display: 'flex', gap: 12, alignItems: 'center' }}><CheckCircle size={22} /><span style={{ fontSize: 16 }}>{t}</span></div>
          ))}
        </div>
      )}
      {st === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 20, borderRadius: 20, border: '2px solid #FFD23F' }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
            <div style={{ width: 52, height: 52, borderRadius: 16, background: '#FFD23F', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><PhoneIcon c="#1B1F2A" /></div>
            <div className="stack"><span style={{ fontSize: 17, fontWeight: 700 }}>{tr('كمّل في تطبيق هويتي')}</span><span style={{ fontSize: 15, color: '#4B5563' }}>{tr('افتح هويتي ووافق على طلب ساينت')}</span></div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15, color: '#374151' }}>
            <span>{tr('1. افتح تطبيق هويتي على جوالك')}</span>
            <span>{tr('2. اضغط على طلب «ساينت: مشاركة التقرير الائتماني»')}</span>
            <span>{tr('3. وافق، وارجع لسند')}</span>
          </div>
          <Resend left={left} onResend={() => { restart(); toast(tr('أرسلنا الطلب مرة ثانية')); }} />
        </div>
      )}
      {st === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: 24, borderRadius: 24, background: '#F0FDF4' }}>
          <Gauge big />
          <span style={{ fontSize: 26, fontWeight: 700, color: '#15803D' }}>{tr('مؤهل')}</span>
          <span style={{ fontSize: 16, textAlign: 'center' }}>{tr('تقدر تدخل جمعية بقسط حتى')} <b>{s.limit} {tr('د.ك')}</b> {tr('شهرياً')}</span>
        </div>
      )}
      <div className="spacer" />
      {st === 0 && (
        <div className="stack" style={{ gap: 14 }}>
          <label htmlFor="agree" style={{ display: 'flex', gap: 12, alignItems: 'center', fontSize: 15, minHeight: 44, cursor: 'pointer' }}>
            <input id="agree" type="checkbox" checked={agree} onChange={() => setAgree(!agree)} style={{ width: 24, height: 24, accentColor: '#1D4ED8', flexShrink: 0 }} />
            {tr('أوافق على مشاركة ملخص تقريري الائتماني مع سند')}
          </label>
          <button className="btn" disabled={!agree} onClick={() => { setSt(1); restart(); }}>{tr('أرسل الطلب لهويتي')}</button>
        </div>
      )}
      {st === 1 && <button className="btn" onClick={() => { setState((x) => ({ verified: { ...x.verified, ci: true } })); setSt(2); }}>{tr('وافقت في هويتي')}</button>}
      {st === 2 && <button className="btn" onClick={() => go('verify')}>{tr('متابعة')}</button>}
      <p className="note">{tr('نموذج تجريبي: النتيجة هنا محاكاة')}</p>
    </div>
  );
}

function Choose() {
  const [type, setType] = useState('takaful');
  const [turn, setTurn] = useState(7);
  const tk = type === 'takaful';
  const pick = (t) => setType(t);
  const s = useStore();
  return (
    <div className="screen" style={{ gap: 22 }}>
      <TopBar onBack={() => go(s.circles.length ? 'my' : 'verify')} label={s.circles.length ? '' : tr('الخطوة 2 من 2')} />
      <h1 className="h1" style={{ fontSize: 34 }}>{tr('اختر جمعيتك')}</h1>
      <div className="stack" style={{ gap: 10 }}>
        <div role="tablist" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6, padding: 6, borderRadius: 18, background: '#F3F4F6' }}>
          {[['classic', tr('تقليدية')], ['takaful', tr('تكافلية')]].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={type === k} onClick={() => pick(k)}
              style={{ height: 48, border: 0, borderRadius: 14, fontSize: 17, fontWeight: 700, background: type === k ? '#FFD23F' : 'transparent', color: '#1B1F2A' }}>{l}</button>
          ))}
        </div>
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: '#4B5563', minHeight: 48 }}>
          {tk ? tr('جمعية محمية، وكل ما صبرت أكثر استلمت أكثر.') : tr('جمعية عادية بين أعضاء موثّقين، كل واحد يستلم بدوره.')}
        </p>
      </div>
      {tk ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 20, borderRadius: 20, background: '#FFF6D6' }}>
          <span style={{ fontSize: 18, fontWeight: 700 }}>{tr('في الجمعيات التكافلية:')}</span>
          <span style={{ fontSize: 16, lineHeight: 1.6 }}>{tr('• القسط نفسه لكل الأعضاء')}</span>
          <span style={{ fontSize: 16, lineHeight: 1.6 }}>{tr('• كل ما تأخر دورك، زادت مكافأة الانتظار')}</span>
          <span style={{ fontSize: 16, lineHeight: 1.6 }}>{tr('• الصندوق الاحتياطي يغطي أي عضو يتأخر')}</span>
          <span style={{ fontSize: 16, lineHeight: 1.6 }}>{tr('• تنضم لجمعية مفتوحة أو تنشئ جمعيتك وتشارك رابطها')}</span>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 20, borderRadius: 20, background: '#FFF6D6' }}>
          <span style={{ fontSize: 18, fontWeight: 700 }}>{tr('في الجمعيات التقليدية تقدر:')}</span>
          <span style={{ fontSize: 16, lineHeight: 1.6 }}>{tr('• تنضم لجمعية مفتوحة فيها مكان')}</span>
          <span style={{ fontSize: 16, lineHeight: 1.6 }}>{tr('• أو تنشئ جمعيتك وتشارك رابطها مع أصحابك')}</span>
        </div>
      )}
      <div className="spacer" />
      {tk
        ? <button className="btn" onClick={() => go('takaful')}>{tr('شوف الجمعيات التكافلية')}</button>
        : <button className="btn" onClick={() => go('classic')}>{tr('شوف الجمعيات التقليدية')}</button>}
    </div>
  );
}

function Classic({ t = 'classic' }) {
  const LIST = t === 'takaful' ? TAKAFUL_LIST : CLASSIC_LIST;
  const [sel, setSel] = useState(null);
  const s = useStore();
  const [live, setLive] = useState({});
  useEffect(() => { let on = true; LIST.forEach((j) => openPreset(j.id).then((x) => on && x && setLive((L) => ({ ...L, [j.id]: x }))).catch(() => {})); return () => { on = false; }; }, []);
  const join = () => {
    const j = LIST[sel], r = live[j.id];
    if (!r) return;
    const mineIn = s.circles.find((c) => c.code === r.code);
    if (mineIn) { setState({ activeId: mineIn.id }); go('my'); return; }
    const taken = r.members.map((m) => m.turn);
    const free = Array.from({ length: j.size }, (_, k) => k + 1).filter((n) => !taken.includes(n));
    setState({ draft: { type: t, amount: j.amount, size: j.size, taken, turn: free[0], start: r.start, year: r.year, current: r.current, code: r.code, remote: true } });
    go('turn');
  };
  return (
    <div className="screen">
      <TopBar onBack={() => go('choose')} />
      <Title sub={tr('اختر جمعية تنضم لها، أو أنشئ جمعيتك.')}>{t === 'takaful' ? tr('الجمعيات التكافلية') : tr('الجمعيات التقليدية')}</Title>
      <div className="stack" style={{ gap: 12 }}>
        {LIST.map((j0, i) => {
          let j = j0;
          const on = sel === i;
          const lv = live[j.id] ? j.size - live[j.id].members.length : j.left;
          j = { ...j, left: lv };
          const left = j.left === 1 ? tr('باقي مكان واحد') : j.left === 2 ? tr('باقي مكانين') : tr('باقي ') + j.left + tr(' أماكن');
          return (
            <button key={j.id} onClick={() => setSel(on ? null : i)} aria-pressed={on}
              style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 18px', borderRadius: 20, border: '2px solid ' + (on ? '#1D4ED8' : '#E5E7EB'), background: on ? '#EFF6FF' : '#FFFFFF', color: '#1B1F2A', textAlign: 'start', width: '100%' }}>
              <CheckCircle size={24} fill={on ? '#1D4ED8' : '#FFFFFF'} ring={on ? '#1D4ED8' : '#D1D5DB'} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flexGrow: 1 }}>
                <span style={{ fontSize: 20, fontWeight: 700 }}>{j.amount} {tr('د.ك شهرياً')}</span>
                <span style={{ fontSize: 14, color: '#4B5563' }}>{j.size} {j.size > 10 ? tr('عضو') : tr('أعضاء')} · {left} · {tr('تبدأ')} {monthOf(live[j.id] || { start: NOW_START, year: NOW_YEAR }, 1).m}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 2 }}>
                <span style={{ fontSize: 14, color: '#4B5563' }}>{t === 'takaful' ? tr('تستلم حتى') : tr('تستلم')}</span>
                <span style={{ fontSize: 18, fontWeight: 700, color: '#1D4ED8', whiteSpace: 'nowrap' }}>{fmt(payoutOf({ ...j, type: t }, j.size))} {tr('د.ك')}</span>
              </div>
            </button>
          );
        })}
      </div>
      <div className="spacer" />
      {sel === null
        ? <button className="btn" onClick={() => go('create/' + t)}>{tr('أنشئ جمعية جديدة')}</button>
        : <div className="stack" style={{ gap: 10 }}>
            <button className="btn" disabled={!live[LIST[sel].id]} onClick={join}>{live[LIST[sel].id] ? tr('انضم للجمعية') : <span className="spin" />}</button>
            <button className="link" onClick={() => go('create/' + t)}>{tr('أو أنشئ جمعية جديدة')}</button>
          </div>}
    </div>
  );
}

function AutoPay({ c }) {
  const on = !!c.auto;
  const flip = () => { updateCircle(c.id, { auto: !on }); toast(on ? tr('وقفنا الدفع التلقائي') : tr('تم تفعيل الدفع التلقائي')); if (!on) setTimeout(() => syncCircle({ ...c, auto: true }), 50); };
  return (
    <label style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 16, border: '2px solid ' + (on ? '#BBF7D0' : '#E5E7EB'), background: on ? '#F0FDF4' : '#fff', cursor: 'pointer' }}>
      <div className="stack" style={{ flexGrow: 1 }}>
        <span style={{ fontSize: 15, fontWeight: 700 }}>{tr('دفع تلقائي شهري')}</span>
        <span style={{ fontSize: 13, color: '#4B5563', lineHeight: 1.5 }}>{tr('ينخصم القسط تلقائياً في موعده كل شهر.')}</span>
      </div>
      <input type="checkbox" role="switch" checked={on} onChange={flip} style={{ width: 24, height: 24, accentColor: '#15803D', flexShrink: 0 }} />
    </label>
  );
}

function Leave({ c }) {
  const [ask, setAsk] = useState(false), [busy, setBusy] = useState(false);
  const leave = async () => {
    setBusy(true);
    try {
      await leaveCircle(c.code);
      setState((x) => ({ circles: x.circles.filter((y) => y.id !== c.id), activeId: null }));
      toast(tr('انسحبت من الجمعية'));
      logEvent('leave', { phone: getState().phone, jamiya: c.code });
    } catch (e) { setBusy(false); setAsk(false); toast(e.message === 'started' ? tr('الجمعية اكتملت، ما تقدر تنسحب الحين') : tr('ما قدرنا نتصل، تأكد من الإنترنت وحاول مرة ثانية')); }
  };
  if (!ask) return <button className="link" style={{ fontSize: 14, color: '#6B7280', fontWeight: 500 }} onClick={() => setAsk(true)}>{tr('انسحب من الجمعية')}</button>;
  return (
    <div className="stack" style={{ gap: 10, padding: '14px 16px', borderRadius: 18, border: '2px solid #FECACA', background: '#FEF2F2' }}>
      <span style={{ fontSize: 15, lineHeight: 1.55 }}>{tr('متأكد تبي تنسحب؟ دورك بيصير متاح لغيرك. تقدر تنسحب بس قبل ما تكتمل الجمعية.')}</span>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <button onClick={leave} disabled={busy} style={{ height: 46, border: 0, borderRadius: 14, background: '#B91C1C', color: '#fff', fontSize: 16, fontWeight: 700 }}>{busy ? <span className="spin" /> : tr('أكيد، انسحب')}</button>
        <button onClick={() => setAsk(false)} style={{ height: 46, borderRadius: 14, border: '2px solid #E5E7EB', background: '#fff', color: '#1B1F2A', fontSize: 16, fontWeight: 700 }}>{tr('لا، خلني')}</button>
      </div>
    </div>
  );
}

function Gain({ c, turn }) {
  const g = gainOf(c, turn), up = g >= 0;
  return <span dir="ltr" style={{ fontWeight: 700, color: up ? '#15803D' : '#B91C1C' }}>{(up ? '+' : '−') + Math.abs(g).toFixed(1) + '%'}</span>;
}

function Chips({ opts, value, other, fmtL, onPick, onOther }) {
  const chip = (label, on, f, k) => (
    <button key={k} onClick={f} aria-pressed={on} style={{ height: 50, padding: 0, borderRadius: 14, border: '2px solid ' + (on ? '#1D4ED8' : '#E5E7EB'), background: on ? '#1D4ED8' : '#FFFFFF', color: on ? '#FFFFFF' : '#1B1F2A', fontSize: 16, fontWeight: 700 }}>{label}</button>
  );
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
      {opts.map((o) => chip(fmtL(o), !other && value === o, () => onPick(o), o))}
      {chip(tr('أخرى'), other, onOther, 'o')}
    </div>
  );
}
function OtherBox({ id, label, unit, value, onChange, refEl }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 14, borderRadius: 16, background: '#EFF6FF', border: '2px solid #BFDBFE' }}>
      <label htmlFor={id} style={{ fontSize: 14, fontWeight: 700, color: '#1D4ED8' }}>{label}</label>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <input ref={refEl} id={id} className="field" type="text" inputMode="numeric" value={value || ''} onChange={(e) => onChange(Math.min(9999, parseInt(e.target.value.replace(/\D/g, ''), 10) || 0))}
          style={{ flexGrow: 1, width: 0, height: 52, fontWeight: 700 }} />
        <span style={{ fontSize: 16, fontWeight: 700, color: '#374151', flexShrink: 0 }}>{unit}</span>
      </div>
    </div>
  );
}

function Create({ t }) {
  t = t === 'takaful' ? 'takaful' : 'classic';
  const s = useStore();
  const [amount, setAmount] = useState(100), [size, setSize] = useState(10);
  const [aO, setAO] = useState(false), [sO, setSO] = useState(false);
  const aRef = useRef(), sRef = useRef();
  useEffect(() => { aO && aRef.current && aRef.current.focus(); }, [aO]);
  useEffect(() => { sO && sRef.current && sRef.current.focus(); }, [sO]);
  let err = '';
  if (amount < 10) err = tr('أقل قسط 10 د.ك');
  else if (amount > s.limit) err = tr('حسب ساينت، أعلى قسط لك ') + s.limit + tr(' د.ك');
  else if (size < 3 || size > 24) err = tr('عدد الأعضاء من 3 إلى 24');
  // next step: the creator picks their own turn, same picker as members who join
  const next = () => { setState({ draft: { type: t, amount, size, taken: [], turn: 1, start: NOW_START, year: NOW_YEAR, current: 1, create: true } }); go('turn'); };
  return (
    <div className="screen">
      <TopBar onBack={() => go('classic')} />
      <Title sub={tr('اختر القسط وعدد الأعضاء، أو اكتب اللي يناسبك.')}>{t === 'takaful' ? tr('جمعية تكافلية جديدة') : tr('جمعية جديدة')}</Title>
      <div className="stack" style={{ gap: 10 }}>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{tr('القسط الشهري')}</span>
        <Chips opts={[50, 100, 200]} value={amount} other={aO} fmtL={(o) => o + tr(' د.ك')} onPick={(o) => { setAmount(o); setAO(false); }} onOther={() => setAO(true)} />
        {aO && <OtherBox id="amt" refEl={aRef} label={tr('اكتب القسط الشهري')} unit={tr('د.ك')} value={amount} onChange={setAmount} />}
      </div>
      <div className="stack" style={{ gap: 10 }}>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{tr('عدد الأعضاء')}</span>
        <Chips opts={[6, 10, 12]} value={size} other={sO} fmtL={String} onPick={(o) => { setSize(o); setSO(false); }} onOther={() => setSO(true)} />
        {sO && <OtherBox id="size" refEl={sRef} label={tr('اكتب عدد الأعضاء')} unit={tr('عضو')} value={size} onChange={setSize} />}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderRadius: 20, background: '#FFF6D6' }}>
        <div className="stack"><span style={{ fontSize: 14, color: '#4B5563' }}>{tr('المدة')}</span><span style={{ fontSize: 22, fontWeight: 700 }}>{size}{tr(' شهر')}</span></div>
        <div className="stack" style={{ alignItems: 'flex-end' }}><span style={{ fontSize: 14, color: '#4B5563' }}>{t === 'takaful' ? tr('الاستلام من الدور الأول للأخير') : tr('كل عضو يستلم')}</span><span dir="ltr" style={{ fontSize: t === 'takaful' ? 18 : 22, fontWeight: 700 }}>{t === 'takaful' ? fmt(payoutOf({ type: t, amount, size }, 1)) + ' → ' + fmt(payoutOf({ type: t, amount, size }, size)) : fmt(amount * size)} {tr('د.ك')}</span></div>
      </div>
      {err && <p className="err">{err}</p>}
      <div className="spacer" />
      <button className="btn" disabled={!!err} onClick={next}>{tr('متابعة')}</button>
    </div>
  );
}

const shareUrl = (c) => `${window.location.origin}/#/j/${c.code}.${c.amount}.${c.size}.${c.start}`;

function Share({ id }) {
  const s = useStore();
  const c = s.circles.find((x) => x.id === id) || active(s);
  const [copied, setCopied] = useState(false);
  if (!c) return <Empty />;
  const url = shareUrl(c);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); } catch (e) {}
    setCopied(true); toast(tr('تم نسخ الرابط'));
  };
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: tr('جمعية سند'), text: getLang() === 'en' ? `Join my jamiya on Sanad: ${c.amount} KD a month · ${c.size} members` : `انضم لجمعيتي في سند: ${c.amount} د.ك شهرياً · ${c.size} أعضاء`, url }); return; } catch (e) { return; } }
    copy();
  };
  return (
    <div className="screen">
      <TopBar onBack={() => go('my')} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, paddingTop: 8 }}>
        <BigCheck />
        <h1 className="h1" style={{ fontSize: 30, textAlign: 'center' }}>{c.mine ? tr('جمعيتك جاهزة') : tr('ادعُ أصحابك')}</h1>
        <p className="sub" style={{ textAlign: 'center' }}>{tr('شارك الرابط مع اللي تبيهم. الأماكن الفاضية يكملها سند.')}</p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 8px 8px 16px', borderRadius: 18, border: '2px solid #E5E7EB' }}>
        <span dir="ltr" style={{ flexGrow: 1, fontSize: 17, fontWeight: 500, textAlign: 'left', paddingLeft: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0 }}>{window.location.host}/j/{c.code}</span>
        <button onClick={copy} style={{ height: 44, padding: '0 16px', border: 0, borderRadius: 12, background: copied ? '#F0FDF4' : '#FFF6D6', color: copied ? '#15803D' : '#1B1F2A', fontSize: 15, fontWeight: 700, flexShrink: 0 }}>{copied ? tr('تم النسخ') : tr('نسخ')}</button>
      </div>
      <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '14px 16px', borderRadius: 18, background: '#FFF6D6' }}>
        <Shield />
        <span style={{ fontSize: 15, lineHeight: 1.55 }}>{tr('كل من يدخل من الرابط لازم يتحقق عبر هويتي وساينت قبل ما ينضم.')}</span>
      </div>
      <div className="spacer" />
      <div className="stack" style={{ gap: 10 }}>
        <button className="btn" onClick={share}>{tr('شارك الرابط')}</button>
        <button className="btn2" onClick={() => go('my')}>{tr('روح لجمعيتي')}</button>
      </div>
    </div>
  );
}

function JoinLink({ arg }) {
  const s = useStore();
  const [code, a, n, st] = (arg || '').split('.');
  const [r, setR] = useState(undefined);
  useEffect(() => { let on = true; const load = () => fetchCircle(code).then((x) => on && setR(x)).catch(() => on && setR((v) => v === undefined ? null : v)); load(); const t = setInterval(load, 5000); return () => { on = false; clearInterval(t); }; }, [code]);
  const amount = r ? r.amount : parseInt(a, 10) || 100, size = r ? r.size : parseInt(n, 10) || 10, start = r ? r.start : NOW_START;
  const taken = r ? r.members.map((m) => m.turn) : [1];
  const free = Array.from({ length: size }, (_, i) => i + 1).filter((t) => !taken.includes(t));
  const already = r && r.members.some((m) => m.member_id === myId());
  const local = s.circles.find((c) => c.code === code);
  const full = r && !free.length;
  const draft = { type: r ? r.type : 'classic', amount, size, taken, turn: free[0] || 1, start, year: r ? r.year : NOW_YEAR, current: r ? r.current : 1, code, remote: !!r };
  const go1 = () => {
    if (already && local) { setState({ activeId: local.id }); syncCircle(local); go('my'); return; }
    if (already && r) { const me = r.members.find((m) => m.member_id === myId()); const c = joinCircle({ ...draft, turn: me.turn, members: r.members, mine: r.creator === myId() }); syncCircle(c); go('my'); return; }
    setState({ draft, pendingJoin: code || 'link' });
    go(isVerified(getState()) ? 'turn' : 'verify');
  };
  return (
    <div className="screen">
      <TopBar onBack={() => go('')} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
        <Logo size={96} colors={['#1D4ED8', '#F5B700', '#1D4ED8']} />
        <h1 className="h1" style={{ fontSize: 30, textAlign: 'center' }}>{tr('انعزمت على جمعية')}</h1>
        <p className="sub" style={{ textAlign: 'center' }}>{tr('صاحبك يبيك معه في جمعية على سند.')}</p>
      </div>
      <Rows items={[[tr('نوع الجمعية'), typeName(r ? r.type : 'classic')], [tr('القسط الشهري'), amount + tr(' د.ك')], [tr('عدد الأعضاء'), String(size)], [tr('تبدأ'), monthOf({ start, year: r ? r.year : NOW_YEAR }, 1).m + ' ' + monthOf({ start, year: r ? r.year : NOW_YEAR }, 1).y], [r && r.type === 'takaful' ? tr('الاستلام من الدور الأول للأخير') : tr('كل عضو يستلم'), r && r.type === 'takaful' ? <span dir="ltr">{fmt(payoutOf({ type: 'takaful', amount, size }, 1)) + ' → ' + fmt(payoutOf({ type: 'takaful', amount, size }, size)) + ' ' + tr('د.ك')}</span> : fmt(amount * size) + tr(' د.ك')],
        ...(r ? [[tr('الأماكن الفاضية'), free.length + tr(' من ') + size]] : [])]} />
      <div className="spacer" />
      {r === undefined ? <button className="btn" disabled><span className="spin" /></button>
        : already ? <button className="btn" onClick={go1}>{tr('أنت عضو فيها · روح لجمعيتي')}</button>
        : full ? <button className="btn" disabled>{tr('الجمعية مكتملة')}</button>
        : <button className="btn" onClick={go1}>{isVerified(s) ? tr('كمّل الانضمام') : tr('تحقق وانضم')}</button>}
      <p className="note">{tr('رمز الجمعية:')} <span dir="ltr">{code}</span></p>
    </div>
  );
}

function TurnPick() {
  const s = useStore();
  const d = s.draft;
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (!d) go('choose', true); }, [d]);
  if (!d) return null;
  const taken = d.taken || [];
  const pickTurn = (n) => setState({ draft: { ...d, turn: n } });
  const m = monthOf(d, d.turn);
  const create = async () => {
    setBusy(true);
    const code = makeCode(), c0 = { type: d.type, amount: d.amount, size: d.size, turn: d.turn, start: d.start, year: d.year, current: 1, mine: true, code };
    try {
      const r = await createCircle(c0, shownName(getState()));
      const c = joinCircle({ ...c0, start: r ? r.start : c0.start, year: r ? r.year : c0.year, remote: true, members: [{ member_id: myId(), turn: d.turn, name: shownName(getState()), sanad: false }] });
      syncCircle(c);
      logEvent('create', { jamiya: c.code, amount: String(c.amount), info: typeName(c.type) + ' · ' + c.size + ' · turn ' + c.turn });
      go('share/' + c.id);
    } catch (e) {
      setBusy(false); toast(tr('ما قدرنا نتصل، تأكد من الإنترنت وحاول مرة ثانية'));
    }
  };
  return (
    <div className="screen" style={{ gap: 22 }}>
      <TopBar />
      <Title sub={tr('كل الأعضاء موثّقين، واختر الشهر اللي يناسبك تستلم فيه.')}>{tr('اختر دورك')}</Title>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 20px', borderRadius: 20, background: '#FFF6D6' }}>
        <div className="stack"><span style={{ fontSize: 14, color: '#4B5563' }}>{tr('القسط الشهري')}</span><span style={{ fontSize: 24, fontWeight: 700 }}>{d.amount} {tr('د.ك')}</span></div>
        <div className="stack" style={{ alignItems: 'flex-end' }}><span style={{ fontSize: 14, color: '#4B5563' }}>{tr('تستلم مرة وحدة')}</span><span style={{ fontSize: 24, fontWeight: 700 }}>{fmt(payoutOf(d, d.turn))} {tr('د.ك')}</span></div>
      </div>
      <div className="stack" style={{ gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(' + (d.size % 6 === 0 && d.size <= 12 ? 6 : 5) + ', minmax(0, 1fr))', gap: 8 }}>
          {Array.from({ length: d.size }, (_, i) => {
            const n = i + 1, tk = taken.includes(n), sel = d.turn === n, mm = monthOf(d, n);
            return (
              <button key={n} disabled={tk} onClick={() => pickTurn(n)} aria-label={tr('الدور ') + n + (tk ? tr(' محجوز') : '')} aria-pressed={sel}
                style={{ height: 60, borderRadius: 14, border: '2px solid ' + (sel ? '#1D4ED8' : tk ? '#F3F4F6' : '#E5E7EB'), background: sel ? '#1D4ED8' : tk ? '#F3F4F6' : '#FFFFFF', color: sel ? '#FFFFFF' : tk ? '#9CA3AF' : '#1B1F2A', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 0 }}>
                <span style={{ fontSize: 19, fontWeight: 700, lineHeight: 1.2 }}>{n}</span>
                <span style={{ fontSize: 11, lineHeight: 1.2 }}>{mm.m}</span>
                {d.type === 'takaful' && <span style={{ fontSize: 10, lineHeight: 1.2, fontWeight: 700 }}>{fmt(payoutOf(d, n))}</span>}
              </button>
            );
          })}
        </div>
        <span style={{ fontSize: 15, color: '#4B5563' }}>{tr('الدور')} {d.turn}: {tr('تستلم في')} {m.m} {m.y}{d.type === 'takaful' && <> · {tr('مكافأة الانتظار')}: <Gain c={d} turn={d.turn} /></>}</span>
        {!d.create && <span style={{ fontSize: 13, color: '#6B7280' }}>{tr('الأدوار الرمادية محجوزة لأعضاء ثانيين.')}</span>}
      </div>
      <div className="spacer" />
      {d.create
        ? <button className="btn" disabled={busy} onClick={create}>{busy ? <span className="spin" /> : tr('أنشئ الجمعية')}</button>
        : <button className="btn" onClick={() => go('confirm')}>{tr('متابعة')}</button>}
    </div>
  );
}

function Confirm() {
  const s = useStore();
  const d = s.draft;
  const [ok, setOk] = useState(true);
  useEffect(() => { if (!d) go('choose', true); }, [d]);
  if (!d) return null;
  if (d.amount > s.limit) {
    return (
      <div className="screen">
        <TopBar onBack={() => go('choose')} />
        <Title sub={tr('حسب تقرير ساينت، أعلى قسط شهري يناسبك ') + s.limit + tr(' د.ك. اختر جمعية بقسط أقل.')}>{tr('القسط أعلى من أهليتك')}</Title>
        <div className="spacer" />
        <button className="btn" onClick={() => go('classic')}>{tr('شوف جمعيات ثانية')}</button>
      </div>
    );
  }
  const m = monthOf(d, d.turn);
  const [busy, setBusy] = useState(false);
  const confirm = async () => {
    if (d.remote) {
      setBusy(true);
      try { await joinTurn(d.code, d.turn, shownName(getState())); }
      catch (e) {
        const r = await fetchCircle(d.code).catch(() => null);
        const mine = r && r.members.find((m) => m.member_id === myId());
        if (!mine) {
          setBusy(false);
          if (e.code === '23505' && r) { setState({ draft: { ...d, taken: r.members.map((m) => m.turn), turn: (Array.from({ length: d.size }, (_, i) => i + 1).find((t) => !r.members.some((m) => m.turn === t))) || d.turn } }); toast(tr('هذا الدور انحجز قبلك، اختر دور ثاني')); go('turn'); }
          else toast(tr('ما قدرنا نتصل، تأكد من الإنترنت وحاول مرة ثانية'));
          return;
        }
        d.turn = mine.turn;
      }
    }
    const c = joinCircle(d);
    if (d.remote) syncCircle(c);
    logEvent('join', { phone: getState().phone, nick: getState().nick, jamiya: c.code, amount: String(c.amount), info: typeName(c.type) + ' · turn ' + c.turn });
    toast(tr('تم انضمامك للجمعية'));
    go('my');
    return c;
  };
  return (
    <div className="screen">
      <TopBar />
      <Title sub={tr('راجع التفاصيل قبل ما تأكد.')}>{tr('تأكيد الانضمام')}</Title>
      <Rows items={[
        [tr('نوع الجمعية'), typeName(d.type)],
        [tr('القسط الشهري'), d.amount + tr(' د.ك')],
        [tr('المدة'), d.size + (d.size > 10 ? tr(' شهر') : tr(' أشهر'))],
        [tr('دورك بالاستلام'), tr('الشهر ') + d.turn + ' · ' + m.m + ' ' + m.y],
        [tr('تستلم'), fmt(payoutOf(d, d.turn)) + tr(' د.ك')],
        ...(d.type === 'takaful' ? [[tr('مجموع أقساطك'), fmt(d.amount * d.size) + tr(' د.ك')], [tr('مكافأة الانتظار'), <Gain c={d} turn={d.turn} />]] : []),
      ]} />
      <div className="spacer" />
      <div className="stack" style={{ gap: 14 }}>
        <label htmlFor="commit" style={{ display: 'flex', gap: 12, alignItems: 'center', fontSize: 15, lineHeight: 1.5, minHeight: 44, cursor: 'pointer' }}>
          <input id="commit" type="checkbox" checked={ok} onChange={() => setOk(!ok)} style={{ width: 24, height: 24, accentColor: '#1D4ED8', flexShrink: 0 }} />
          {tr('ألتزم بدفع القسط كل شهر، وأعرف إن التأخير ينسجل في ساينت')}
        </label>
        <button className="btn" disabled={!ok || busy} onClick={confirm}>{busy ? <span className="spin" /> : tr('أكد الانضمام')}</button>
      </div>
    </div>
  );
}

/* ---- My jam'iya ---- */
function statuses(c) {
  if (c.remote) {
    const me = myId(), pays = c.rpay || [];
    return Array.from({ length: c.size }, (_, i) => {
      const mb = (c.members || []).find((m) => m.turn === i + 1);
      if (!mb) return 'e';
      if (mb.sanad) return 'c';
      const pd = (autoPays(mb) && isFull(c)) || pays.some((p) => p.member_id === mb.member_id && p.month === c.current);
      return pd ? 'p' : mb.member_id === me ? 'y' : 'w';
    });
  }
  const n = c.size, me = c.turn - 1, paidMe = !!c.paid[c.current];
  const late = c.type === 'takaful' ? (me + 3) % n : -1; // sample data only
  return Array.from({ length: n }, (_, i) => {
    if (i === me) return paidMe ? 'p' : 'y';
    if (i === late) return 'c';
    const seed = (i * 7 + c.current * 3) % n;
    return seed < Math.max(1, Math.round(n * 0.2)) ? 'w' : 'p';
  });
}
function Arch({ c }) {
  const st = statuses(c), n = st.length;
  const col = { p: '#15803D', c: '#F5B700', y: '#93C5FD', w: '#D1D5DB', e: '#FFFFFF' };
  const waiting = c.remote && !isFull(c), joined = (c.members || []).length;
  const cx = 150, cy = 156, r = 128, rad = (d) => (d * Math.PI) / 180, seg = 180 / n, gap = Math.min(1.8, seg * 0.12);
  const en = getLang() === 'en';
  const pt = (d0, rr) => { const d = en ? 180 - d0 : d0; return (cx + rr * Math.cos(rad(d))).toFixed(1) + ' ' + (cy - rr * Math.sin(rad(d))).toFixed(1); };
  const sw = n > 14 ? 18 : 24;
  const done = st.filter((x) => x === 'p' || x === 'c').length;
  const yd = rad(Math.min(140, Math.max(40, (c.turn - 0.5) * seg))), yr = r - 30;
  const ydd = en ? Math.PI - yd : yd;
  const m = monthOf(c, c.current);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '18px 16px 14px', borderRadius: 24, background: '#FFF6D6', gap: 10 }}>
      <div style={{ position: 'relative', width: 300, maxWidth: '100%', aspectRatio: '300 / 168' }}>
        <svg width="100%" viewBox="0 0 300 168" role="img" aria-label={done + tr(' من ') + n + tr(' أقساط مكتملة هذا الشهر')}>
          {st.map((x, i) => <path key={i} d={'M' + pt(i * seg + gap, r) + ' A' + r + ' ' + r + ' 0 0 ' + (en ? 1 : 0) + ' ' + pt((i + 1) * seg - gap, r)} fill="none" stroke={col[x]} strokeWidth={sw} />)}
          <text x={(cx + yr * Math.cos(ydd)).toFixed(1)} y={(cy - yr * Math.sin(ydd) + 5).toFixed(1)} textAnchor="middle" fontSize="13" fontWeight="700" fill="#1D4ED8">{tr('أنت')}</text>
        </svg>
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 6, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {waiting ? <span style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.05 }}>{joined} {tr('من')} {n}</span>
            : <span style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.05 }}>{Math.min(c.current, n)} {tr('من')} {n}</span>}
          <span style={{ fontSize: 14, color: '#4B5563' }}>{waiting ? tr('أعضاء انضموا') : tr('أشهر') + ' · ' + tr('دفع') + ' ' + done + ' ' + tr('من') + ' ' + n + ' ' + tr('في') + ' ' + m.m}</span>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 14, fontSize: 13, color: '#374151', flexWrap: 'wrap', justifyContent: 'center' }}>
        {(c.remote ? [['#15803D', tr('دفع')], ['#D1D5DB', tr('ما دفع بعد')], ...(st.includes('c') ? [['#F5B700', tr('مقعد سند')]] : []), ...(st.includes('e') ? [['#FFFFFF', tr('مكان فاضي')]] : [])]
          : [['#15803D', tr('دفع')], ...(c.type === 'takaful' ? [['#F5B700', tr('غطّاه الصندوق')]] : []), ['#D1D5DB', tr('باقي')]]).map(([cl, l]) => (
          <span key={l} style={{ display: 'flex', alignItems: 'center', gap: 5 }}><span style={{ width: 10, height: 10, borderRadius: 3, background: cl, border: cl === '#FFFFFF' ? '1px solid #D1D5DB' : 0 }} />{l}</span>
        ))}
      </div>
    </div>
  );
}

function Empty() {
  return (
    <div className="screen tabbed" style={{ alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <Logo size={110} colors={['#1D4ED8', '#F5B700', '#1D4ED8']} />
      <Title sub={tr('اختر جمعية تكافلية أو تقليدية، أو أنشئ جمعيتك.')}>{tr('ما عندك جمعية بعد')}</Title>
      <button className="btn" onClick={() => go('choose')}>{tr('اختر جمعيتك')}</button>
    </div>
  );
}

function Members({ c }) {
  const me = myId(), pays = c.rpay || [];
  const pill = (bg, ink, t) => <span style={{ flexShrink: 0, padding: '4px 10px', borderRadius: 999, background: bg, color: ink, fontSize: 13, fontWeight: 700 }}>{t}</span>;
  return (
    <div className="stack" style={{ gap: 0, borderRadius: 18, border: '2px solid #F3F4F6', overflow: 'hidden' }}>
      <span style={{ padding: '12px 16px 6px', fontSize: 16, fontWeight: 700 }}>{tr('الأعضاء')}</span>
      {Array.from({ length: c.size }, (_, i) => {
        const t = i + 1, mb = (c.members || []).find((m) => m.turn === t), mm = monthOf(c, t);
        const isMe = mb && mb.member_id === me, pd = mb && (autoPays(mb) || pays.some((p) => p.member_id === mb.member_id && p.month === c.current));
        const name = !mb ? tr('مكان فاضي') : mb.sanad ? tr('مقعد سند') : isMe ? tr('أنت') : (mb.name ? mb.name.replace(/^عضو /, tr('عضو ')) : tr('عضو'));
        return (
          <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', borderTop: '1px solid #F3F4F6', background: isMe ? '#EFF6FF' : '#fff' }}>
            <span style={{ width: 30, height: 30, borderRadius: '50%', background: mb ? '#FFF6D6' : '#F9FAFB', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, flexShrink: 0 }}>{t}</span>
            <div className="stack" style={{ flexGrow: 1, minWidth: 0 }}>
              <span style={{ fontSize: 15, fontWeight: 700, color: mb ? '#1B1F2A' : '#9CA3AF' }}>{name}</span>
              <span style={{ fontSize: 12, color: '#6B7280' }}>{tr('يستلم في')} {mm.m} {mm.y}{c.type === 'takaful' ? ' · ' + fmt(payoutOf(c, t)) + tr(' د.ك') : ''}</span>
            </div>
            {c.current > c.size && mb ? pill('#F0FDF4', '#15803D', tr('استلم'))
              : !mb ? pill('#F9FAFB', '#9CA3AF', tr('بانتظار عضو'))
              : !isFull(c) ? pill('#F3F4F6', '#4B5563', tr('انضم'))
              : mb.sanad ? pill('#FFF6D6', '#92400E', tr('مضمون'))
              : pd ? pill('#F0FDF4', '#15803D', tr('دفع'))
              : pill('#F3F4F6', '#4B5563', tr('ما دفع بعد'))}
          </div>
        );
      })}
    </div>
  );
}

function My() {
  const s = useStore();
  const c = active(s);
  if (!c) return <Empty />;
  const m = monthOf(c, c.current), mt = monthOf(c, c.turn);
  const paid = !!c.paid[c.current];
  const finished = c.current > c.size;
  const isTurn = c.current > c.turn || (c.current === c.turn && paid);
  const total = fmt(payoutOf(c, c.turn));
  const waiting = c.remote && !isFull(c);
  const free = Array.from({ length: c.size }, (_, i) => i + 1).filter((t) => !(c.members || []).some((m) => m.turn === t));
  const next = async () => {
    if (c.remote) { try { await nextMonth(c.code); } catch (e) { toast(tr('ما قدرنا نتصل، تأكد من الإنترنت وحاول مرة ثانية')); return; } }
    if (c.current + 1 > c.size) { toast((tr('خلصت الجمعية. مبروك!') + ' 🎉')); }
    updateCircle(c.id, { current: c.current + 1 });
    if (c.current + 1 === c.turn) toast((tr('وصلك دورك!') + ' 🎉'));
    if (c.remote) syncCircle(c);
  };
  const fill = async () => {
    try { await fillWithSanad(c.code); logEvent('fill', { phone: getState().phone, jamiya: c.code }); await syncCircle(c); toast(tr('سند كمّل الأماكن الفاضية. الجمعية بدأت!')); }
    catch (e) { toast(tr('ما قدرنا نتصل، تأكد من الإنترنت وحاول مرة ثانية')); }
  };
  return (
    <div className="screen tabbed" style={{ gap: 18 }}>
      <div className="topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Logo size={36} colors={['#1D4ED8', '#F5B700', '#1D4ED8']} label="" />
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700 }}>{tr('جمعيتي')}</h1>
        </div>
      </div>
      {s.circles.length > 0 && (
        <div style={{ display: 'flex', gap: 8, overflowX: 'auto', margin: '0 -24px', padding: '0 24px' }}>
          {s.circles.filter((x) => x.current <= x.size || x.id === c.id).map((x, i) => {
            const on = x.id === c.id;
            return <button key={x.id} onClick={() => setState({ activeId: x.id })} style={{ flexShrink: 0, height: 36, padding: '0 14px', borderRadius: 999, border: '2px solid ' + (on ? '#1D4ED8' : '#E5E7EB'), background: on ? '#1D4ED8' : '#fff', color: on ? '#fff' : '#1B1F2A', fontSize: 14, fontWeight: 700 }}>{typeName(x.type)} · {x.amount} {tr('د.ك')}</button>;
          })}
          <button onClick={() => go('choose')} style={{ flexShrink: 0, height: 36, padding: '0 14px', borderRadius: 999, border: '2px dashed #D1D5DB', background: '#fff', color: '#4B5563', fontSize: 14, fontWeight: 700 }}>{tr('+ جمعية')}</button>
        </div>
      )}
      {finished ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '28px 20px', borderRadius: 28, background: '#F0FDF4' }}>
          <CheckCircle size={56} />
          <span style={{ fontSize: 22, fontWeight: 700 }}>{tr('خلصت الجمعية') + ' 🎉'}</span>
          <span style={{ fontSize: 15, color: '#4B5563', textAlign: 'center' }}>{tr('كل الأعضاء استلموا أدوارهم. سجلك في السداد ممتاز.')}</span>
        </div>
      ) : <Arch c={c} />}
      {waiting && (
        <div className="stack" style={{ gap: 10, padding: '14px 16px', borderRadius: 18, border: '2px solid #FFD23F', background: '#fff' }}>
          <span style={{ fontSize: 15, lineHeight: 1.55 }}>{(c.mine ? tr('أنت منشئ الجمعية. ادعُ أصحابك') : tr('ساعد في تكميل الجمعية. ادعُ أصحابك')) + ' · ' + (free.length === 1 ? tr('باقي مكان واحد') : tr('باقي ') + free.length + tr(' أماكن'))}</span>
          <button className="btn" style={{ height: 50 }} onClick={() => go('share/' + c.id)}>{tr('شارك الرابط')}</button>
        </div>
      )}
      {c.remote && <Members c={c} />}
      {c.type === 'takaful' && !finished && !c.remote && (
        <button onClick={() => go('reserve')} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '14px 16px', borderRadius: 18, border: '2px solid #FFD23F', background: '#fff', color: '#1B1F2A', textAlign: 'start' }}>
          <Shield c="#B45309" s={24} />
          <span style={{ fontSize: 15, lineHeight: 1.55 }}>{tr('عضو تأخر هذا الشهر. الصندوق الاحتياطي غطّاه، وجمعيتك ماشية بوقتها.')}</span>
        </button>
      )}
      {waiting && (c.mine || c.owner === 'sanad' || c.type === 'takaful') && (
        <div className="stack" style={{ gap: 10, padding: '14px 16px', borderRadius: 18, border: '2px solid #FFD23F', background: '#FFF6D6' }}>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <Logo size={32} colors={['#1D4ED8', '#F5B700', '#1D4ED8']} label="" />
            <span style={{ fontSize: 15, lineHeight: 1.55 }}>{tr('الجمعية تبدأ لما يكتمل العدد. أو خل سند يكمل الأماكن الفاضية الحين.')}</span>
          </div>
          <button onClick={fill} style={{ height: 50, border: 0, borderRadius: 16, background: '#FFD23F', color: '#1B1F2A', fontSize: 17, fontWeight: 700 }}>{tr('كمّلها مع سند')}</button>
        </div>
      )}
      <button onClick={() => go('payout')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 4, border: 0, background: 'transparent', color: '#1B1F2A', textAlign: 'start' }}>
        <div className="stack">
          <span style={{ fontSize: 14, color: '#4B5563' }}>{isTurn ? tr('استلمت دورك') : tr('دورك بالاستلام')}</span>
          <span style={{ fontSize: 18, fontWeight: 700 }}>{tr('الشهر')} {c.turn} · {mt.m} {mt.y}</span>
        </div>
        <span style={{ fontSize: 24, fontWeight: 700, color: isTurn ? '#15803D' : '#1D4ED8' }}>{total} {tr('د.ك')}</span>
      </button>
      <div className="spacer" />
      {!finished && c.remote && <AutoPay c={c} />}
      {!finished && waiting ? (
        <div className="stack" style={{ gap: 8 }}>
          <button className="btn" disabled>{tr('ادفع القسط')} · {c.amount} {tr('د.ك')}</button>
          <span style={{ fontSize: 14, color: '#4B5563', textAlign: 'center' }}>{tr('الدفع يفتح لما تكتمل الجمعية')}</span>
          <Leave key={c.id} c={c} />
        </div>
      ) : !finished && (!paid ? (
        <div className="stack" style={{ gap: 8 }}>
          <button className="btn" onClick={() => go('pay')}>{tr('ادفع القسط')} · {c.amount} {tr('د.ك')}</button>
          <span style={{ fontSize: 14, color: '#4B5563', textAlign: 'center' }}>{tr('آخر موعد')} 20 {m.m} · {tr('دفع تجريبي')}</span>
        </div>
      ) : (
        <div className="stack" style={{ gap: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, height: 58, borderRadius: 18, background: '#F0FDF4', border: '2px solid #BBF7D0', color: '#15803D', fontSize: 18, fontWeight: 700 }}>
            <CheckCircle size={24} /> {c.paid[c.current] && c.paid[c.current].auto ? tr('دُفع تلقائياً: قسط') : tr('تم دفع قسط')} {m.m}
          </div>
          {(!c.remote || c.mine || c.owner === 'sanad') && <button className="link" style={{ fontSize: 14, color: '#6B7280', fontWeight: 500 }} onClick={next}>{tr('تجربة: انتقل للشهر التالي')}</button>}
        </div>
      ))}
    </div>
  );
}

const METHODS = [['knet', 'كي نت'], ['apple', 'Apple Pay'], ['card', 'بطاقة ائتمان']];
function Pay() {
  const s = useStore();
  const c = active(s);
  const [mth, setM] = useState('knet');
  const [busy, setBusy] = useState(false);
  if (!c) return <Empty />;
  const m = monthOf(c, c.current);
  const pay = async () => {
    setBusy(true);
    const tx = 'SND-' + Math.floor(10000 + Math.random() * 89999);
    if (c.remote) { try { await payMonth(c.code, c.current, mth, tx); logEvent('pay', { phone: getState().phone, jamiya: c.code, amount: String(c.amount), info: mth + ' · month ' + c.current }); } catch (e) { setBusy(false); toast(tr('ما قدرنا نتصل، تأكد من الإنترنت وحاول مرة ثانية')); return; } }
    setTimeout(() => {
      if (c.remote) syncCircle(c);
      updateCircle(c.id, { paid: { ...c.paid, [c.current]: { m: mth, tx } } });
      setState((x) => ({ payments: [...x.payments, { c: c.id, n: c.current, amount: c.amount, m: mth, tx, at: Date.now() }] }));
      go('paid', true);
    }, 1200);
  };
  return (
    <div className="screen">
      <TopBar onBack={() => go('my')} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: 24, borderRadius: 24, background: '#FFF6D6' }}>
        <span style={{ fontSize: 15, color: '#4B5563' }}>{tr('قسط')} {m.m}</span>
        <span style={{ fontSize: 44, fontWeight: 700, lineHeight: 1.1 }}>{c.amount} {tr('د.ك')}</span>
        <span style={{ fontSize: 14, color: '#4B5563' }}>{tr('آخر موعد')} 20 {m.m}</span>
      </div>
      <div className="stack" style={{ gap: 10 }}>
        <span style={{ fontSize: 16, fontWeight: 700 }}>{tr('طريقة الدفع')}</span>
        {METHODS.map(([k, l]) => {
          const on = mth === k;
          return (
            <button key={k} onClick={() => setM(k)} aria-pressed={on} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 60, padding: '0 18px', borderRadius: 16, border: '2px solid ' + (on ? '#1D4ED8' : '#E5E7EB'), background: '#FFFFFF', color: '#1B1F2A', fontSize: 17, fontWeight: 700 }}>
              <span>{tr(l)}</span>
              <span style={{ width: 22, height: 22, borderRadius: '50%', border: '2px solid ' + (on ? '#1D4ED8' : '#E5E7EB'), background: on ? '#1D4ED8' : '#FFFFFF' }} />
            </button>
          );
        })}
      </div>
      <div className="spacer" />
      {c.remote && <AutoPay c={c} />}
      <button className="btn" disabled={busy} onClick={pay}>{busy ? <span className="spin" /> : tr('ادفع ') + c.amount + tr(' د.ك')}</button>
      <p className="note">{tr('دفع تجريبي: ما يتم سحب أي مبلغ')}</p>
    </div>
  );
}

function PaySuccess() {
  const s = useStore();
  const c = active(s);
  const last = [...s.payments].reverse().find((p) => c && p.c === c.id);
  if (!c || !last) return <My />;
  const m = monthOf(c, last.n);
  return (
    <div className="screen">
      <TopBar onBack={() => go('my')} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, paddingTop: 24 }}>
        <BigCheck />
        <h1 className="h1" style={{ fontSize: 30, textAlign: 'center' }}>{tr('تم دفع قسط')} {m.m}</h1>
        <p className="sub" style={{ textAlign: 'center' }}>{tr('شكراً لالتزامك. جمعيتك صارت أقرب لدورك.')}</p>
      </div>
      <Rows items={[[tr('المبلغ'), last.amount + tr(' د.ك')], [tr('الطريقة'), tr(METHODS.find((x) => x[0] === last.m)[1])], [tr('رقم العملية'), <span dir="ltr">{last.tx}</span>]]} />
      <div className="spacer" />
      <button className="btn" onClick={() => go('my')}>{tr('رجوع لجمعيتي')}</button>
    </div>
  );
}

function Reserve() {
  const s = useStore();
  const c = active(s);
  const step = (n, bg, ink, t, d) => (
    <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
      <span style={{ width: 36, height: 36, borderRadius: '50%', background: bg, color: ink, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 17, fontWeight: 700, flexShrink: 0 }}>{n}</span>
      <div className="stack"><span style={{ fontSize: 17, fontWeight: 700 }}>{t}</span><span style={{ fontSize: 15, color: '#4B5563', lineHeight: 1.5 }}>{d}</span></div>
    </div>
  );
  return (
    <div className="screen">
      <TopBar onBack={() => go('my')} />
      <Title sub={tr('يحمي دورك لو تأخر أحد الأعضاء.')}>{tr('الصندوق الاحتياطي')}</Title>
      <div className="stack" style={{ gap: 18 }}>
        {step(1, '#FFF6D6', '#1B1F2A', tr('عضو تأخر عن القسط'), tr('نرسل له تذكير ونعطيه مهلة قصيرة.'))}
        {step(2, '#FFD23F', '#1B1F2A', tr('الصندوق يغطي القسط'), tr('الجمعية تكمل، وصاحب الدور يستلم كامل المبلغ بوقته.'))}
        {step(3, '#1D4ED8', '#FFFFFF', tr('المتأخر يرجّع المبلغ'), tr('ويُسجل التأخير في ساينت.'))}
      </div>
      {c && c.type === 'takaful' && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 20px', borderRadius: 20, background: '#FFF6D6' }}>
          <span style={{ fontSize: 16 }}>{tr('غطّى في جمعيتك هذا الشهر')}</span>
          <span style={{ fontSize: 22, fontWeight: 700 }}>{c.amount} {tr('د.ك')}</span>
        </div>
      )}
      <div className="spacer" />
      <button className="btn" onClick={() => go('my')}>{tr('فهمت')}</button>
    </div>
  );
}

function Payout() {
  const s = useStore();
  const c = active(s);
  if (!c) return <Empty />;
  const mt = monthOf(c, c.turn);
  const got = c.current > c.turn || (c.current === c.turn && !!c.paid[c.current]);
  const remaining = Math.max(0, c.size - Math.max(c.turn, Object.keys(c.paid).length));
  return (
    <div className="screen">
      <TopBar onBack={() => go('my')} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '28px 20px', borderRadius: 28, background: '#FFD23F' }}>
        <span style={{ fontSize: 18, fontWeight: 700 }}>{got ? (tr('وصلك دورك!') + ' 🎉') : tr('دورك قادم')}</span>
        <span style={{ fontSize: 52, fontWeight: 700, lineHeight: 1.05 }}>{fmt(payoutOf(c, c.turn))} {tr('د.ك')}</span>
        <span style={{ fontSize: 15 }}>{got ? tr('تحوّلت تلقائياً لحسابك') : tr('تتحوّل تلقائياً لحسابك في موعدها')}</span>
      </div>
      <Rows items={[
        [tr('الحساب'), <span dir="ltr">KW•• •••• {s.memberNo}</span>],
        [tr('التاريخ'), '1 ' + mt.m + ' ' + mt.y],
        [tr('الجمعية'), typeName(c.type) + tr(' · الدور ') + c.turn + tr(' من ') + c.size],
        [tr('الأقساط الباقية عليك'), remaining + (remaining === 1 ? tr(' قسط') : tr(' أقساط'))],
      ]} />
      <div className="spacer" />
      <button className="btn" onClick={() => go('my')}>{tr('رجوع لجمعيتي')}</button>
      <p className="note">{tr('بيانات تجريبية')}</p>
    </div>
  );
}

function notifList(s) {
  const c = active(s);
  if (!c || c.current > c.size) return [];
  const m = monthOf(c, c.current), mt = monthOf(c, c.turn), prev = c.current > 1 ? monthOf(c, c.current - 1) : null;
  const L = [];
  if (!isFull(c)) L.push({ k: 'wait', title: tr('جمعيتك بانتظار تكتمل'), body: ((c.size - (c.members || []).length) === 1 ? tr('باقي مكان واحد') : tr('باقي ') + (c.size - (c.members || []).length) + tr(' أماكن')) + ' · ' + tr('شارك الرابط'), when: tr('اليوم'), to: 'share/' + c.id, icon: ICONS.bell, bg: '#FFF6D6', iconBg: '#FFD23F', ink: '#1B1F2A' });
  else if (!c.paid[c.current]) L.push({ k: 'due', title: tr('قسط ') + m.m + tr(' مستحق بعد 3 أيام'), body: c.amount + tr(' د.ك · آخر موعد 20 ') + m.m, when: tr('اليوم'), to: 'notif', icon: ICONS.bell, bg: '#EFF6FF', iconBg: '#DBEAFE', ink: '#1D4ED8' });
  else if (c.paid[c.current] && c.paid[c.current].auto) L.push({ k: 'auto', title: tr('تم دفع قسطك تلقائياً'), body: c.amount + tr(' د.ك · قسط ') + m.m, when: tr('اليوم'), to: 'my', icon: ICONS.check, bg: '#F0FDF4', iconBg: '#DCFCE7', ink: '#15803D' });
  else L.push({ k: 'paid', title: tr('تم استلام قسط ') + m.m, body: c.amount + tr(' د.ك · شكراً لالتزامك'), when: tr('اليوم'), to: 'paid', icon: ICONS.check, bg: '#F0FDF4', iconBg: '#DCFCE7', ink: '#15803D' });
  if (c.type === 'takaful' && !c.remote) L.push({ k: 'res', title: tr('الصندوق الاحتياطي غطّى عضو متأخر'), body: tr('جمعيتك ماشية بوقتها، وما يأثر على دورك.'), when: tr('أمس'), to: 'reserve', icon: ICONS.shield, bg: '#FFF6D6', iconBg: '#FFD23F', ink: '#1B1F2A' });
  if (prev && c.paid[c.current - 1]) L.push({ k: 'prev', title: tr('تم استلام قسط ') + prev.m, body: c.amount + tr(' د.ك · شكراً لالتزامك'), when: '18 ' + prev.m, to: 'paid', icon: ICONS.check, bg: '#F0FDF4', iconBg: '#DCFCE7', ink: '#15803D' });
  L.push({ k: 'turn', title: c.current >= c.turn ? (tr('وصلك دورك!') + ' 🎉') : tr('دورك بالاستلام في ') + mt.m, body: (c.current >= c.turn ? tr('تحوّل ') : tr('بيوصلك ')) + fmt(payoutOf(c, c.turn)) + tr(' د.ك تلقائياً في حسابك.'), when: c.current >= c.turn ? tr('اليوم') : '1 ' + mt.m + ' ' + mt.y, to: 'payout', icon: ICONS.gift, bg: '#F9FAFB', iconBg: '#E5E7EB', ink: '#1B1F2A' });
  return L;
}

function msgNotifs(M) {
  return M.filter((m) => m.reply).map((m) => ({ k: 'msg' + m.id, title: tr('رد فريق سند على رسالتك'), body: m.reply.length > 70 ? m.reply.slice(0, 70) + '…' : m.reply, when: msgDate(m.replied_at || m.created_at), to: 'msg/' + m.id, icon: 'M4 5h16v11H9l-5 4z', bg: '#EFF6FF', iconBg: m.seen ? '#DBEAFE' : '#1D4ED8', ink: m.seen ? '#1D4ED8' : '#FFFFFF', unseen: !m.seen }));
}

function Notifications() {
  const s = useStore();
  const M = useMessages();
  useEffect(() => { refreshMessages(); }, []);
  const L = [...msgNotifs(M), ...notifList(s)];
  return (
    <div className="screen tabbed" style={{ gap: 20 }}>
      <div className="topbar"><h1 style={{ margin: 0, fontSize: 26, fontWeight: 700 }}>{tr('الإشعارات')}</h1></div>
      {L.length === 0 && <p className="sub">{tr('ما عندك إشعارات حالياً.')}</p>}
      <div className="stack" style={{ gap: 12 }}>
        {L.map((n) => (
          <button key={n.k} onClick={() => go(n.to)} style={{ display: 'flex', gap: 14, alignItems: 'flex-start', padding: 16, borderRadius: 20, border: n.unseen ? '2px solid #1D4ED8' : 0, color: '#1B1F2A', background: n.bg, textAlign: 'start', width: '100%' }}>
            <div style={{ width: 44, height: 44, borderRadius: 14, background: n.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={n.ink} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={n.icon} /></svg>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flexGrow: 1 }}>
              <span style={{ fontSize: 16, fontWeight: 700, lineHeight: 1.45 }}>{n.title}{n.unseen && <span aria-label={tr('جديد')} style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: '#1D4ED8', marginInlineStart: 8 }} />}</span>
              <span style={{ fontSize: 14, lineHeight: 1.5, color: '#4B5563' }}>{n.body}</span>
              <span style={{ fontSize: 13, color: '#6B7280' }}>{n.when}</span>
            </div>
          </button>
        ))}
      </div>
      {s.circles.some((x) => x.current > x.size) && (
        <div className="stack" style={{ gap: 10 }}>
          <span style={{ fontSize: 19, fontWeight: 700, marginTop: 6 }}>{tr('سجل الجمعيات')}</span>
          {s.circles.filter((x) => x.current > x.size).reverse().map((x) => {
            const a = monthOf(x, 1), z = monthOf(x, x.size), t = monthOf(x, x.turn);
            return (
              <button key={x.id} onClick={() => { setState({ activeId: x.id }); go('my'); }} style={{ display: 'flex', gap: 14, alignItems: 'center', padding: 16, borderRadius: 20, border: '2px solid #E5E7EB', background: '#fff', color: '#1B1F2A', textAlign: 'start', width: '100%' }}>
                <CheckCircle size={32} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flexGrow: 1 }}>
                  <span style={{ fontSize: 16, fontWeight: 700 }}>{typeName(x.type)} · {x.amount} {tr('د.ك')} · {x.size} {x.size > 10 ? tr('عضو') : tr('أعضاء')}</span>
                  <span style={{ fontSize: 14, color: '#4B5563' }}>{tr('استلمت')} {fmt(payoutOf(x, x.turn))} {tr('د.ك')} · {tr('الدور')} {x.turn} ({t.m} {t.y})</span>
                  <span style={{ fontSize: 13, color: '#6B7280' }}>{a.m} {a.y} – {z.m} {z.y} · {tr('خلصت')}</span>
                </div>
              </button>
            );
          })}
        </div>
      )}
      {L.length > 0 && <p className="note">{tr('بيانات تجريبية')}</p>}
    </div>
  );
}

function NotifDetail() {
  const s = useStore();
  const c = active(s);
  if (!c) return <Empty />;
  const m = monthOf(c, c.current), mt = monthOf(c, c.turn);
  return (
    <div className="screen">
      <TopBar onBack={() => go('notifs')} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, padding: '8px 0' }}>
        <div style={{ width: 80, height: 80, borderRadius: 26, background: '#DBEAFE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Bell s={38} c="#1D4ED8" /></div>
        <h1 className="h1" style={{ fontSize: 28, textAlign: 'center' }}>{tr('قسط')} {m.m} {tr('مستحق بعد 3 أيام')}</h1>
      </div>
      <Rows items={[[tr('المبلغ'), c.amount + tr(' د.ك')], [tr('آخر موعد'), '20 ' + m.m + ' ' + m.y], [tr('الجمعية'), typeName(c.type) + ' · ' + c.size + tr(' أعضاء')], [tr('دورك بالاستلام'), tr('الشهر ') + c.turn + ' · ' + mt.m]]} />
      <div className="spacer" />
      <div className="stack" style={{ gap: 10 }}>
        <button className="btn" onClick={() => go(c.paid[c.current] ? 'my' : 'pay')}>{tr('ادفع الحين')}</button>
        <button className="btn2" onClick={() => { toast(tr('بنذكرك بكرة')); go('notifs'); }}>{tr('ذكرني بكرة')}</button>
      </div>
    </div>
  );
}

function Profile() {
  const s = useStore();
  const shown = shownName(s);
  const logout = () => { resetAll(); ss.clear(); go(''); toast(tr('تم تسجيل الخروج')); };
  return (
    <div className="screen tabbed">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, paddingTop: 8 }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#FFD23F', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, flexShrink: 0 }}>{shown.charAt(0)}</div>
        <div className="stack"><h1 style={{ margin: 0, fontSize: 26, fontWeight: 700 }}>{shown}</h1><span style={{ fontSize: 15, color: '#4B5563' }}>{tr('هذا اللي يشوفه أعضاء جمعيتك')}</span></div>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {[['phone', tr('الجوال')], ['id', tr('هويتي')], ['ci', tr('ساينت')]].map(([k, l]) => (
          <span key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 999, background: s.verified[k] ? '#F0FDF4' : '#F3F4F6', color: s.verified[k] ? '#15803D' : '#6B7280', fontSize: 14, fontWeight: 700 }}>
            {s.verified[k] && <CheckCircle size={16} />}{l}
          </span>
        ))}
      </div>
      <div className="rows">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '16px 0', borderBottom: '1px solid #E5E7EB' }}>
          <label htmlFor="nick" className="label">{tr('اسمك المستعار')}</label>
          <input id="nick" className="field" type="text" maxLength={24} value={s.nick} placeholder={tr('مثلاً: أبو سالم')} onChange={(e) => setState({ nick: e.target.value })} />
          <label htmlFor="shownick" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44, cursor: 'pointer' }}>
            <span style={{ fontSize: 16 }}>{tr('أظهر اسمي المستعار لأعضاء الجمعية')}</span>
            <input id="shownick" type="checkbox" checked={s.showNick} onChange={() => setState({ showNick: !s.showNick })} style={{ width: 24, height: 24, accentColor: '#1D4ED8', flexShrink: 0 }} />
          </label>
        </div>
        <label htmlFor="notif" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 56, borderBottom: '1px solid #E5E7EB', cursor: 'pointer' }}>
          <span style={{ fontSize: 16 }}>{tr('إشعارات الدفع والاستلام')}</span>
          <input id="notif" type="checkbox" checked={s.notif} onChange={() => setState({ notif: !s.notif })} style={{ width: 24, height: 24, accentColor: '#1D4ED8' }} />
        </label>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, borderBottom: '1px solid #E5E7EB' }}><span style={{ fontSize: 16 }}>{tr('اللغة')}</span><LangToggle /></div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, borderBottom: '1px solid #E5E7EB' }}><span style={{ fontSize: 16 }}>{tr('رقم الجوال')}</span><span style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">{s.phone ? "+965 " + s.phone : "—"}</span></div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', minHeight: 56, borderBottom: '1px solid #E5E7EB' }}><span style={{ fontSize: 16 }}>{tr('حساب الاستلام')}</span><span style={{ fontSize: 16, fontWeight: 700 }} dir="ltr">KW•• {s.memberNo}</span></div>
      </div>
      <button onClick={() => go('contact')} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, background: '#EFF6FF', border: '2px solid #1D4ED8', color: '#1B1F2A', textAlign: 'start', width: '100%' }}>
        <div style={{ width: 44, height: 44, borderRadius: 14, background: '#1D4ED8', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><ChatIcon /></div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2, flexGrow: 1 }}>
          <span style={{ fontSize: 16, fontWeight: 700 }}>{tr('تواصل معنا')}</span>
          <span style={{ fontSize: 14, color: '#1E3A8A' }}>{tr('عندك سؤال أو مشكلة؟ نرد عليك هنا')}</span>
        </div>
      </button>
      <div className="spacer" />
      <button className="btn2" style={{ color: '#B91C1C' }} onClick={logout}>{tr('تسجيل الخروج')}</button>
      <p className="note">{tr('تسجيل الخروج في النموذج التجريبي يمسح بياناتك من هذا الجهاز')}</p>
    </div>
  );
}

/* ---------------- contact us ---------------- */
const TOPICS = [['question', 'سؤال'], ['problem', 'مشكلة'], ['idea', 'اقتراح']];
const topicName = (k) => tr((TOPICS.find((t) => t[0] === k) || TOPICS[0])[1]);
const msgDate = (iso) => { const d = new Date(iso); return d.getDate() + ' ' + mo(d.getMonth()); };
const ChatIcon = ({ c = '#fff', s = 22 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /></svg>
);
const chip = (on) => ({ padding: '10px 16px', borderRadius: 999, border: '2px solid ' + (on ? '#FFD23F' : '#DBEAFE'), background: on ? '#FFD23F' : '#fff', color: on ? '#1B1F2A' : '#1E3A8A', fontSize: 15, fontWeight: 700 });
const area = { border: '2px solid #DBEAFE', borderRadius: 16, padding: '14px 16px', fontSize: 17, lineHeight: 1.6, minHeight: 140, width: '100%', resize: 'vertical', fontFamily: 'inherit', color: '#1B1F2A', background: '#fff' };

function Contact() {
  const s = useStore();
  const L = useMessages();
  const [topic, setTopic] = useState('question');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { refreshMessages(); }, []);
  const send = async () => {
    if (!body.trim() || busy) return;
    setBusy(true);
    try {
      const m = await sendMessage(topic, body.trim(), shownName(s), s.phone);
      addLocal(m); setBody(''); toast(tr('وصلتنا رسالتك، بنرد عليك قريب'));
      logEvent('contact', { info: topic });
    } catch (e) { toast(tr('ما قدرنا نرسل الرسالة، جرب مرة ثانية')); }
    setBusy(false);
  };
  return (
    <div className="screen" style={{ gap: 18 }}>
      <TopBar />
      <Title size={30} sub={tr('نقرأ كل رسالة ونرد عليك، والرد يوصلك في الإشعارات.')}>{tr('تواصل معنا')}</Title>
      <div className="stack" style={{ gap: 8 }}>
        <span style={{ fontSize: 15, fontWeight: 700 }}>{tr('نوع الرسالة')}</span>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {TOPICS.map(([k, l]) => <button key={k} style={chip(topic === k)} aria-pressed={topic === k} onClick={() => setTopic(k)}>{tr(l)}</button>)}
        </div>
      </div>
      <div className="stack" style={{ gap: 8 }}>
        <label htmlFor="msg" style={{ fontSize: 15, fontWeight: 700 }}>{tr('رسالتك')}</label>
        <textarea id="msg" style={area} maxLength={1000} value={body} placeholder={tr('اكتب سؤالك أو المشكلة اللي واجهتك…')} onChange={(e) => setBody(e.target.value)} />
      </div>
      <button className="btn" disabled={!body.trim() || busy} onClick={send}>{busy ? <span className="spin" /> : tr('أرسل الرسالة')}</button>
      {L.length > 0 && (
        <div className="stack" style={{ gap: 10, marginTop: 4 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>{tr('رسائلك السابقة')}</span>
          {L.map((m) => (
            <button key={m.id} onClick={() => go('msg/' + m.id)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '14px 16px', borderRadius: 16, border: 0, background: '#FFF6D6', color: '#1B1F2A', textAlign: 'start', width: '100%' }}>
              <span style={{ fontSize: 15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.body}</span>
              <span style={{ flexShrink: 0, fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: m.reply ? '#DCFCE7' : '#DBEAFE', color: m.reply ? '#15803D' : '#1D4ED8' }}>{m.reply ? tr('تم الرد') : tr('بانتظار الرد')}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function MsgView({ id }) {
  const L = useMessages();
  const m = L.find((x) => String(x.id) === String(id));
  useEffect(() => { if (!m) refreshMessages(); else seen(m.id); }, [m && m.id, m && m.reply]);
  const bub = (mine) => ({ padding: '14px 16px', borderRadius: 20, fontSize: 16, lineHeight: 1.6, maxWidth: '88%', whiteSpace: 'pre-wrap', wordBreak: 'break-word', alignSelf: mine ? 'flex-start' : 'flex-end', background: mine ? '#EFF6FF' : '#FFF6D6' });
  return (
    <div className="screen" style={{ gap: 18 }}>
      <TopBar label={m ? topicName(m.topic) + ' · ' + msgDate(m.created_at) : ''} />
      <h1 className="h1" style={{ fontSize: 28 }}>{m && m.reply ? tr('رد فريق سند') : tr('رسالتك')}</h1>
      {m && <div style={bub(true)}><div style={{ fontSize: 13, fontWeight: 700, color: '#1D4ED8', marginBottom: 4 }}>{tr('أنت')}</div>{m.body}</div>}
      {m && m.reply && <div style={bub(false)}><div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{tr('فريق سند')}</div>{m.reply}</div>}
      {m && !m.reply && <p className="sub" style={{ color: '#1E3A8A' }}>{tr('وصلتنا رسالتك. بنرد عليك قريب، والرد يوصلك في الإشعارات.')}</p>}
      <div className="spacer" />
      <button className="btn2" style={{ borderColor: '#1D4ED8', color: '#1D4ED8' }} onClick={() => go('contact')}>{tr('أرسل رسالة ثانية')}</button>
    </div>
  );
}

const ADMIN_KEY = 'sanad.admin';
function Admin() {
  const [key, setKey] = useState(() => { try { return localStorage.getItem(ADMIN_KEY) || ''; } catch (e) { return ''; } });
  const [code, setCode] = useState('');
  const [list, setList] = useState(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState('open');
  const [drafts, setDrafts] = useState({});
  const [sending, setSending] = useState(null);
  const load = async (k = key) => {
    if (!k) return;
    try { setList(await adminList(k)); setErr(''); }
    catch (e) { if (/wrong code/.test(e.message)) { setErr(tr('الرمز غلط')); setKey(''); try { localStorage.removeItem(ADMIN_KEY); } catch (x) {} } }
  };
  useEffect(() => { load(); if (!key) return; const t = setInterval(() => { if (!document.hidden) load(); }, 8000); return () => clearInterval(t); }, [key]);
  const enter = async () => {
    const k = code.trim().toUpperCase(); if (!k) return;
    try { const r = await adminList(k); try { localStorage.setItem(ADMIN_KEY, k); } catch (e) {} setKey(k); setList(r); setErr(''); }
    catch (e) { setErr(/wrong code/.test(e.message) ? tr('الرمز غلط') : tr('ما قدرنا نتصل، جرب مرة ثانية')); }
  };
  const reply = async (m) => {
    const t = (drafts[m.id] || '').trim(); if (!t) return;
    setSending(m.id);
    try { await adminReply(key, m.id, t); setDrafts({ ...drafts, [m.id]: '' }); toast(tr('تم إرسال الرد')); await load(); }
    catch (e) { toast(tr('ما قدرنا نرسل الرد')); }
    setSending(null);
  };
  if (!key) return (
    <div className="screen">
      <TopBar />
      <Title sub={tr('هذي الصفحة لفريق سند فقط. اكتب الرمز السري.')}>{tr('صندوق الرسائل')}</Title>
      <input className="field" style={{ borderColor: '#DBEAFE' }} dir="ltr" value={code} placeholder={tr('الرمز السري')} onChange={(e) => setCode(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && enter()} autoCapitalize="characters" />
      {err && <p className="err">{err}</p>}
      <div className="spacer" />
      <button className="btn" onClick={enter} disabled={!code.trim()}>{tr('دخول')}</button>
    </div>
  );
  const open = (list || []).filter((m) => !m.reply), done = (list || []).filter((m) => m.reply);
  const shown = tab === 'open' ? open : done;
  const pill = { problem: ['#FEE2E2', '#B91C1C'], idea: ['#DCFCE7', '#15803D'], question: ['#DBEAFE', '#1D4ED8'] };
  return (
    <div className="screen" style={{ gap: 14 }}>
      <div className="topbar">
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 700 }}>{tr('صندوق الرسائل')}</h1>
        {open.length > 0 && <span style={{ padding: '5px 12px', borderRadius: 999, background: '#FFD23F', fontSize: 14, fontWeight: 700 }}>{open.length} {tr('جديدة')}</span>}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button style={chip(tab === 'open')} onClick={() => setTab('open')}>{tr('بانتظار الرد')} ({open.length})</button>
        <button style={chip(tab === 'done')} onClick={() => setTab('done')}>{tr('تم الرد')} ({done.length})</button>
      </div>
      {list === null && <p className="sub">{tr('جاري التحميل…')}</p>}
      {list && shown.length === 0 && <p className="sub" style={{ color: '#1E3A8A' }}>{tab === 'open' ? tr('ما في رسائل جديدة.') : tr('ما رديت على أي رسالة بعد.')}</p>}
      {shown.map((m) => (
        <div key={m.id} style={{ border: '2px solid ' + (m.reply ? '#DBEAFE' : '#1D4ED8'), borderRadius: 20, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' }}>
            <b style={{ fontSize: 15 }}>{m.name || tr('عضو')}{m.phone ? <> · <span dir="ltr">{m.phone}</span></> : null}</b>
            <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 999, background: pill[m.topic][0], color: pill[m.topic][1], flexShrink: 0 }}>{topicName(m.topic)}</span>
          </div>
          <div style={{ fontSize: 16, lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{m.body}</div>
          <span style={{ fontSize: 13, color: '#1E3A8A' }}>{msgDate(m.created_at)} · {new Date(m.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
          {m.reply ? (
            <div style={{ background: '#FFF6D6', borderRadius: 14, padding: 12, fontSize: 15, lineHeight: 1.6, whiteSpace: 'pre-wrap' }}><b>{tr('ردك:')}</b> {m.reply}{m.seen ? <span style={{ display: 'block', fontSize: 12, color: '#15803D', fontWeight: 700, marginTop: 4 }}>{tr('شافه المستخدم')}</span> : null}</div>
          ) : (
            <>
              <textarea style={{ ...area, minHeight: 90, fontSize: 15 }} maxLength={2000} value={drafts[m.id] || ''} placeholder={tr('اكتب ردك…')} onChange={(e) => setDrafts({ ...drafts, [m.id]: e.target.value })} />
              <button className="btn" style={{ height: 48, fontSize: 17 }} disabled={!(drafts[m.id] || '').trim() || sending === m.id} onClick={() => reply(m)}>{sending === m.id ? <span className="spin" /> : tr('أرسل الرد')}</button>
            </>
          )}
        </div>
      ))}
      <button className="link" onClick={() => { try { localStorage.removeItem(ADMIN_KEY); } catch (e) {} setKey(''); setList(null); }}>{tr('خروج من الصندوق')}</button>
    </div>
  );
}

/* ---------------- nav + shell ---------------- */
function Nav({ at }) {
  const n = unseenReplies(useMessages());
  const it = (k, label, icon) => (
    <button className={at === k ? 'on' : ''} aria-current={at === k ? 'page' : undefined} onClick={() => go(k)} style={{ position: 'relative' }}>
      {icon}{label}
      {k === 'notifs' && n > 0 && <span aria-label={n + ' ' + tr('جديد')} style={{ position: 'absolute', top: 2, left: '50%', marginLeft: 6, minWidth: 18, height: 18, padding: '0 5px', borderRadius: 999, background: '#1D4ED8', color: '#fff', fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{n}</span>}
    </button>
  );
  return (
    <nav className="nav">
      {it('my', tr('جمعيتي'), <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 20V12a8 8 0 0 1 16 0v8M9 20v-8a3 3 0 0 1 6 0v8" /></svg>)}
      {it('notifs', tr('الإشعارات'), <Bell s={24} c="currentColor" />)}
      {it('profile', tr('حسابي'), <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>)}
    </nav>
  );
}

function Brand() {
  return (
    <aside className="brand">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><Logo size={120} colors={['#1D4ED8', '#F5B700', '#1D4ED8']} /><LangToggle /></div>
      <h2 style={{ margin: 0, fontSize: 64, lineHeight: 1, fontWeight: 700 }}>{tr('سند')}</h2>
      <p style={{ margin: 0, fontSize: 22, lineHeight: 1.6, color: '#1B1F2A' }}>{tr('جمعيتك تكتمل دائماً، بدون فوائد، ومن غير ما تطلب من أحد.')}</p>
      <div className="stack" style={{ gap: 14, marginTop: 8 }}>
        {[[tr('موثّق عبر هويتي'), tr('كل عضو متحقق منه، واسمك مخفي عن الباقين.')], [tr('أهلية عبر ساينت'), tr('قسط يناسب راتبك، بدون مفاجآت.')], [tr('صندوق احتياطي'), tr('في الجمعية التكافلية، لو تأخر أحد ما يتأثر دورك.')]].map(([t, d]) => (
          <div key={t} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <CheckCircle size={24} fill="#1D4ED8" style={{ marginTop: 3 }} />
            <div className="stack"><span style={{ fontSize: 18, fontWeight: 700 }}>{t}</span><span style={{ fontSize: 16, color: '#4B5563' }}>{d}</span></div>
          </div>
        ))}
      </div>
      <p style={{ margin: '8px 0 0', fontSize: 15, color: '#6B7280' }}>{tr('سند مصمم للجوال أولاً. افتح الرابط من جوالك للتجربة الكاملة.')}</p>
    </aside>
  );
}

// desktop only: the QR code floats, centred, in the empty space on the side of the phone without the brand panel,
// so it never moves the layout. Hidden when that space is too narrow.
function QrPanel() {
  const [box, setBox] = useState(null);
  useEffect(() => {
    const place = () => {
      const app = document.querySelector('.app'), brand = document.querySelector('.brand');
      if (!app || !brand || getComputedStyle(brand).display === 'none') return setBox(null);
      const a = app.getBoundingClientRect(), br = brand.getBoundingClientRect();
      const left = br.left > a.left; // brand sits to the right of the phone, so the free space is on the left
      const x0 = left ? 0 : a.right, x1 = left ? a.left : window.innerWidth;
      const w = x1 - x0, q = Math.min(200, w - 90);
      setBox(q >= 96 ? { left: x0, width: w, q } : null);
    };
    place();
    const ro = new ResizeObserver(place); ro.observe(document.body);
    window.addEventListener('resize', place);
    return () => { ro.disconnect(); window.removeEventListener('resize', place); };
  }, []);
  if (!box) return null;
  return (
    <div style={{ position: 'fixed', top: 0, bottom: 0, left: box.left, width: box.width, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
      <div style={{ background: '#fff', borderRadius: 20, padding: Math.round(box.q / 10), border: '3px solid #FFD23F' }}>
        <img src="/qr.svg" width={box.q} height={box.q} alt={tr('رمز QR لفتح سند على الجوال')} style={{ display: 'block' }} />
      </div>
    </div>
  );
}

const TABS = ['my', 'notifs', 'profile'];
const OPEN = ['', 'login', 'verify', 'phone', 'code', 'hawiyati', 'cinet', 'j', 'admin'];

export default function App() {
  const [r0, arg] = useRoute();
  const s = useStore();
  const scrollRef = useRef();
  let r = r0 || '';
  // guard: app screens need a verified user
  const needsAuth = !OPEN.includes(r);
  useEffect(() => {
    if (needsAuth && !isVerified(s)) go('', true);
    else if (r === '' && isVerified(s) && s.circles.length && !window.__sanadBooted) go('my', true);
    window.__sanadBooted = true;
  }, [r]);
  useEffect(() => {
    syncAll();
    let tick = 0;
    const msgs = () => { if (isVerified(getState())) refreshMessages(); };
    msgs();
    const t = setInterval(() => { if (!document.hidden) { syncAll(); if (++tick % 4 === 0) msgs(); } }, 4000);
    const f = () => { syncAll(); msgs(); };
    window.addEventListener('focus', f); document.addEventListener('visibilitychange', f);
    return () => { clearInterval(t); window.removeEventListener('focus', f); document.removeEventListener('visibilitychange', f); };
  }, []);
  const lang = getLang();
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.title = tr('سند');
  }, [lang]);
  useEffect(() => {
    scrollRef.current && (scrollRef.current.scrollTop = 0);
    const meta = document.querySelector('meta[name=theme-color]');
    meta && meta.setAttribute('content', r === '' ? '#FFD23F' : '#FFFFFF');
  }, [r, arg]);

  const screens = {
    '': <Main />, login: <Login />, verify: <Verify />, phone: <Phone />, code: <PhoneCode />, hawiyati: <Hawiyati />, cinet: <CiNet />,
    choose: <Choose />, classic: <Classic />, takaful: <Classic t="takaful" />, create: <Create t={arg} />, share: <Share id={arg} />, j: <JoinLink arg={arg} />,
    confirm: <Confirm />, turn: <TurnPick />, my: <My />, pay: <Pay />, paid: <PaySuccess />, reserve: <Reserve />, payout: <Payout />,
    notifs: <Notifications />, notif: <NotifDetail />, profile: <Profile />,
    contact: <Contact />, msg: <MsgView id={arg} />, admin: <Admin />,
  };
  const view = screens[r] || <Main />;
  return (
    <div className="shell">
      <Brand />
      <main className="app">
        <div className="scroll fadein" key={r + (arg || '')} ref={scrollRef}>{view}</div>
        {TABS.includes(r) && <Nav at={r} />}
        <Toast />
      </main>
      <QrPanel />
    </div>
  );
}

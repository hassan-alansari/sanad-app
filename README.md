# سند · Sanad

A verified jam'iya (rotating savings circle) web app for Kuwait. Graduation project prototype.

- Join a **Takaful** jam'iya (a reserve fund covers late members) or a **traditional** one, and pick your payout turn.
- Create your own jam'iya and share an invite link.
- Verification flow: phone OTP → Hawiyati → Ci-Net credit check.
- Arabic (RTL) and English, mobile-first with a desktop layout.

**Prototype note:** Hawiyati, Ci-Net, SMS codes and payments (KNET / Apple Pay / card) are simulated. Data is stored in the browser (localStorage).

## Run locally

```bash
npm install
npm run dev
```

Built with React + Vite. Deployed on Vercel.

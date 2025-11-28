## Binance Red Packet Claim

A mobile-first Next.js experience for claiming Binance Red Packets delivered via Telegram. The interface prioritizes security, clarity, and responsive performance on modern devices.

### Features

- Secure redemption flow with real-time input validation and error messaging
- Optional biometric authentication (WebAuthn) with secure passphrase fallback
- Success confirmation view with animated celebration and prize summary
- Persistent in-session history log with timestamps and masked codes
- Binance-inspired visual styling (yellow/black) with high contrast and keyboard accessible controls

### Tech Stack

- Next.js 16 (App Router) with React 19
- Tailwind CSS v4 native layer
- Framer Motion for micro-interactions
- canvas-confetti for celebratory animation
- date-fns for history timestamp formatting

### Local Development

```bash
npm install
npm run dev
# visit http://localhost:3000
```

### Production Build

```bash
npm run lint
npm run build
npm run start
```

Deploy to Vercel with `vercel deploy --prod --yes --token $VERCEL_TOKEN --name agentic-cbc2d119`.

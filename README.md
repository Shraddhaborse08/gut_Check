# Gutcheck – Karu & Shara (MERN)

A private gut-health journal rebuilt from the supplied single-file prototype using MongoDB, Express, React and Node.

## Included
- Email/password accounts with bcrypt password hashing and JWT sessions
- Per-account private records stored in MongoDB
- Daily mood/energy/pain check-ins
- Bristol-scale bathroom logs and symptom records
- Food diary and medication list
- Basic weekly insights, quiz, WhatsApp check-in sharing, and copyable doctor summary
- Responsive teal/pink UI

## Local setup
1. Install Node.js 20+ and MongoDB (local or Atlas).
2. Copy `.env.example` to `.env` and set `MONGODB_URI` and a long random `JWT_SECRET`.
3. Run `npm install`.
4. Run `npm run dev`.
5. Open `http://localhost:5173`.

The Vite dev server proxies API requests only when configured; for local development, add this to `vite.config.js` if needed:
```js
server: { proxy: { '/api': 'http://localhost:5000' } }
```

## Deploy to Vercel
1. Create a **private** repository on GitHub and push this project.
2. In MongoDB Atlas, create a database user and allow network access from Vercel (for a quick start, Atlas Network Access can allow `0.0.0.0/0`; use a strong database password).
3. Import the private GitHub repository into Vercel.
4. Add environment variables in Vercel Project Settings:
   - `MONGODB_URI`
   - `JWT_SECRET` (a unique long random value)
   - `CLIENT_ORIGIN` (your deployed Vercel URL, optional)
5. Deploy. `vercel.json` routes `/api/*` to the Express serverless function and serves the React build.

## Important deployment notes
- Do not commit `.env`, MongoDB credentials, JWT secrets, or real health data.
- The API enforces account ownership on reads/deletes; one account cannot access another account's entries.
- Create separate accounts for Karu and Shara. WhatsApp sharing is an explicit user-initiated message; this MVP does not provide automatic live sync between accounts.
- The original prototype's live database feed depended on a proprietary runtime and was not portable. Cross-account live sharing, push notifications, and verified trigger-food analysis are not included in this MVP.
- Health data is sensitive. Use a strong unique password, secure your email account, and only share your doctor summary intentionally. This is a personal journal, not a diagnostic or emergency service.
"# gut_Check" 

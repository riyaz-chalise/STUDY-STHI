# Study Sathi

Hint-first bilingual AI study studio for Nepali students (Classes 1–12), aligned with Nepal CDC, BLE (Class 8), SEE (Class 10), and NEB (Classes 11–12) curricula.

> **Zero Fake Data Policy:** Dashboards start at `0` with clear empty states. Progress, quizzes, Mistake Vault entries, and leaderboard entries are generated solely from real user actions. Study Sathi is an independent educational tool and is not officially affiliated with CDC, NEB, or the Government of Nepal.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Framer Motion, Lucide Icons, `vite-plugin-pwa`
- **Backend:** Express 4 (`server.ts`, runs with `tsx` in dev), `@google/genai` (server-side proxy only)
- **Auth & Cloud Database:** Firebase Authentication (**Google** + **Email/Password** only) and Cloud Firestore (`firebase-blueprint.json` + `firestore.rules`)
- **Local Billing/Support Store:** Atomic JSON file persistence in `data/` (`payments.json`, `uploads/`, `admin-auth.json`, `contact_messages.json`)

## Local Installation

```bash
# Install dependencies (Bun recommended to match bun.lock; npm also works)
bun install

# Type-check
bun run lint

# Build production frontend bundle
bun run build

# Start development server (Express + Vite middleware on port 3000)
bun run dev
```

## Environment Variables

Copy `.env.example` to `.env` (or configure in **Settings > Secrets** on your host). Never commit secret values or prefix server secrets with `VITE_`.

| Variable | Required | Purpose |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | For AI routes | Server-side Gemini API key for tutoring, answer grading, quiz generation, podcast TTS, and exam planner. When missing, AI routes return HTTP `503` cleanly. |
| `ADMIN_PASSWORD` | Recommended | Overrides one-time first-run admin setup passcode for manual eSewa payment review. |
| `RESEND_API_KEY` | Optional (free tier) | Sends email alerts to `ALERT_EMAIL` when new manual eSewa proofs arrive. |
| `ALERT_EMAIL` | Optional | Recipient email address for payment alert notifications. |
| `EMAIL_FROM` | Optional | Verified sender address for Resend alerts (defaults to `Study Sathi <onboarding@resend.dev>`). |
| `APP_URL` | Optional | Explicit public origin (e.g. `https://yourdomain.com`) used for dynamic `/robots.txt` and `/sitemap.xml`. |
| `PORT` | Optional | Server port (defaults to `3000`). |

## API Reference

All routes are served under the Express backend on the same origin.

| Method | Endpoint | Auth | Rate Limit | Description |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | — | Server readiness check (`aiConfigured`, `paymentsConfigured`, `emailAlertsConfigured`). Never leaks secrets. |
| `POST` | `/api/study/ask` | Public | 25/min/IP | Hint-first bilingual homework helper (`503` if `GEMINI_API_KEY` missing). |
| `POST` | `/api/study/grade-answer` | Public | 25/min/IP | Handwritten/typed rubric answer checker. |
| `POST` | `/api/study/generate-quiz` | Public | 25/min/IP | Custom chapter mock quiz generator. |
| `POST` | `/api/study/podcast` | Public | 25/min/IP | Nepanglish 2-host audio revision podcast (`gemini-3.8-flash-tts`). |
| `POST` | `/api/study/exam-plan` | Public | 25/min/IP | 30-day BS exam study planner. |
| `POST` | `/api/contact` | Public | 5/15m/IP | Validated contact & data-deletion request submission. |
| `POST` | `/api/payments/submit` | Public | 10/15m/IP | Submit manual eSewa QR payment proof (duplicate txn code rejected `409`, JPG/PNG/WebP <= 4 MB). |
| `GET` | `/api/payments/status` | Public | 30/min/IP | Check Pro status by email without leaking other users' records. |
| `GET` | `/api/admin/config` | Public | — | Returns `{ envConfigured, claimed }` (no secrets). |
| `POST` | `/api/admin/setup` | One-time | 10/15m/IP | Claim initial admin password (disabled once claimed or `ADMIN_PASSWORD` is set). |
| `POST` | `/api/admin/login` | Public | 10/15m/IP | Issues in-memory Bearer token (`scrypt` + `timingSafeEqual`). |
| `POST` | `/api/admin/logout` | Public | — | Revokes Bearer session token. |
| `GET` | `/api/admin/payments` | Admin Bearer | — | Lists payment submissions, summary counts, and Pro users. |
| `GET` | `/api/admin/payments/:id/screenshot` | Admin Bearer | — | Streams receipt image safely inside `data/uploads/`. |
| `POST` | `/api/admin/payments/:id/approve` | Admin Bearer | — | Approves UUID submission and unlocks Pro. |
| `POST` | `/api/admin/payments/:id/reject` | Admin Bearer | — | Rejects UUID submission with optional note. |
| `GET` | `/robots.txt` | Public | — | Dynamic crawler directives + absolute `Sitemap:` URL. |
| `GET` | `/sitemap.xml` | Public | — | Dynamic XML sitemap for `/`, `/about`, `/faq`, `/contact`, `/privacy`, `/terms`. |

## Database Schema & Security

See `firebase-blueprint.json` and `firestore.rules`:
- **`/users/{userId}`** — Private profile, XP, streak, grade band, focus schedule, reward goal. Strict owner-only reads/writes; verified email required for cloud writes; `list` disabled to prevent scraping.
- **`/users/{userId}/mistakes/{mistakeId}`** — Private spaced-repetition Mistake Vault subcollection bound to parent UID.
- **`/sundayLeague/{entryId}`** — Non-PII public leaderboard (`displayName`, `district`, `gradeBand`, `score`, `xp`, `updatedAt`). Emails and payment fields are never stored here.

## Backup, Data Export & Maintenance

- **User-Side Export (Free):** Inside **Dashboard → Settings → Export My Data (JSON)** students/parents can download a full copy of their local study profile, quiz history, Mistake Vault, and activity log anytime.
- **Server File Backup:** Periodically back up the `data/` directory (`payments.json`, `uploads/`, `contact_messages.json`, `admin-auth.json`) outside the container if running on persistent storage.
- **Firestore Rules Audit:** Review and test `firestore.rules` in the Firebase Console Rules Playground before broad public launch.
- **Dependency Audits:** Run `bun audit --prod` periodically before releases.

## Deployment Checklist & Free-Tier Estimates

1. Add `GEMINI_API_KEY` (and `ADMIN_PASSWORD`, `RESEND_API_KEY`, `ALERT_EMAIL`, `APP_URL`) in your host's Secrets manager.
2. In **Firebase Console → Authentication → Settings → Authorized domains**, add your dev/preview/production hostnames so Google Sign-In works without `auth/unauthorized-domain`.
3. Confirm **Google** and **Email/Password** are enabled under Sign-in methods.
4. Build with `npm run build` / `bun run build`. Run production with `NODE_ENV=production npx tsx server.ts` (note: `package.json` `"start"` currently invokes `node server.ts`; use `tsx server.ts` unless Node's native TypeScript execution is explicitly verified in your target runtime).
5. Submit `/sitemap.xml` to Google Search Console and Bing Webmaster Tools.

## Cloudflare Pages Deployment (Free Tier)

This repo includes ready-to-use Cloudflare Pages files:
- `public/_headers` — HTTP security headers, immutable caching for `/assets/*`, and `noindex` headers for `/api/*`, `/dashboard`, `/login`, and `/signup`.
- `wrangler.toml` — starter configuration (`pages_build_output_dir = "dist"`).
- `cloudflare/schema.sql` — free-tier D1 schema (`payment_submissions`, `users`, `contact_messages`).
- `functions/` — Cloudflare Pages Functions for dynamic `/robots.txt`, `/sitemap.xml`, `/api/health`, `/api/contact` (D1), and `/api/payments/status` (D1).

### Steps
1. Push the repository to GitHub and connect it in **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Configure build settings:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variables (optional):** `NODE_VERSION=22`, `APP_URL=https://your-domain.com`
3. Create and bind a free D1 database (optional, enables `/api/contact` & `/api/payments/status` on Cloudflare):
   ```bash
   npx wrangler d1 create study-sathi-db
   npx wrangler d1 execute study-sathi-db --file=./cloudflare/schema.sql --remote
   ```
   Uncomment the `[[d1_databases]]` block in `wrangler.toml` (or bind `DB` in **Pages → Settings → Functions → D1 database bindings**).
4. Add your `*.pages.dev` and custom domain under **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works.
5. **Important Backend Note:** Cloudflare Pages does **not** run the Node/Express `server.ts` process. The AI tutoring routes (`/api/study/*`), manual payment submission (`/api/payments/submit`), and admin review routes (`/api/admin/*`) are currently implemented in `server.ts` only and must either be ported to `functions/api/*` (using `env.GEMINI_API_KEY` + D1/R2) or hosted on a separate Node service.

### Approximate Free-Tier Limits (Zero Paid Services Required to Start)

| Service | Free-Tier Reference | Notes |
| :--- | :--- | :--- |
| Firebase Auth & Firestore (Spark) | 50k reads / 20k writes (Standard) or Enterprise free daily tier | Monitor quota in Firebase Console; cloud writes debounce every 2s. |
| Gemini API | Subject to Google AI Studio free-tier RPM/RPD caps | Backend enforces `25 req/min/IP` rate limiting to protect quota. |
| Resend Email Alerts | Free tier monthly email quota | Optional; payment proofs are always saved locally even if alerts fail. |
| Local JSON (`data/`) | Free, zero DB cost | Works on single-instance hosting; migrate to Firestore/SQL before scaling to multiple horizontal replicas. |

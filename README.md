# Study Sathi

Parent-approved, hint-first AI study studio for Nepali students in Classes 1–12 aligned with Nepal CDC, BLE, SEE, and NEB curricula.

- **Official Production URL:** `https://studysathi.pages.dev`
- **Support WhatsApp:** `+977-9803800080` (`https://wa.me/9779803800080`)
- **Alert Email:** `riyazchalise2@gmail.com`

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, Lucide Icons, `vite-plugin-pwa`
- **Backend API:** Express (`server.ts`) with `@google/genai` multi-key failover pool, manual eSewa QR payment verification, Resend email alerts, and password-protected admin panel with audit logs
- **Database & Auth:** Firebase Authentication (Google, Facebook, Email/Password with verification) & Cloud Firestore (`firestore.rules`)
- **Cloudflare Pages Blueprint:** `public/_headers`, `public/_redirects`, `cloudflare/schema.sql`

## Local Development
```bash
npm install
npm run dev       # Starts Express + Vite middleware on http://localhost:3000
npm run lint      # Runs tsc --noEmit
npm run build     # Builds production SPA + PWA into dist/
```

## Environment Variables (`Settings → Secrets` / `.env`)
See `.env.example` for full list (never commit secrets):
- `GEMINI_API_KEY`: Primary Gemini API key.
- `GEMINI_API_KEYS` (optional): Comma/whitespace-separated backup keys for automatic round-robin failover. Numbered vars (`GEMINI_API_KEY_2`, `GEMINI_API_KEY_3`, ...) are also auto-discovered.
- `ADMIN_PASSWORD`: Password protecting `/api/admin/*`. When unset on first boot, the Admin Panel offers a one-time setup form hashed via `scrypt`.
- `ALERT_EMAIL`: Email receiving manual eSewa payment notifications (defaults to `riyazchalise2@gmail.com`).
- `EMAIL_FROM`: Verified sender address for Resend.
- `RESEND_API_KEY`: Optional Resend API key for instant payment alert emails. (Brevo is intentionally excluded.)

## API Endpoints
- `GET /api/health` — Zero-secret readiness check + Gemini failover pool counts.
- `POST /api/study/ask` — Hint-first multimodal homework helper.
- `POST /api/study/grade-answer` — Rubric-based handwritten answer checker.
- `POST /api/study/generate-quiz` — CDC/NEB chapter MCQ generator.
- `POST /api/study/podcast` — Nepanglish 2-host script + TTS podcast.
- `POST /api/study/exam-plan` — 30-day Bikram Sambat exam study plan.
- `POST /api/payments/submit` — Manual eSewa QR proof submission (unique transaction code enforced, magic-byte image validation, rate-limited).
- `GET /api/payments/status?email=...` — Pro unlock & pending count check (no PII list leakage).
- `GET /api/admin/config`, `POST /api/admin/setup`, `POST /api/admin/login`, `POST /api/admin/logout` — Scrypt-hashed admin auth with rate limiting and in-memory random Bearer tokens.
- `GET /api/admin/payments`, `GET /api/admin/payments/:id/screenshot`, `POST /api/admin/payments/:id/approve`, `POST /api/admin/payments/:id/reject`, `GET /api/admin/audit` — Protected payment queue, screenshot preview, Pro unlock, and audit log.

## Firestore Security Rules
Rules live in `firestore.rules` and match `firebase-blueprint.json`:
- Global default-deny fallback.
- `/users/{userId}` and `/users/{userId}/mistakes/{mistakeId}` require authenticated owner UID and verified email (`isVerified()`) for writes.
- `/sundayLeague/{entryId}` prevents PII leakage and requires owner UID on writes.

## Cloudflare Pages Deployment (`https://studysathi.pages.dev`)
1. Connect the repository to Cloudflare Pages.
2. Build command: `npm run build`
3. Build output directory: `dist`
4. Static security headers and SPA routing are served automatically from `public/_headers` and `public/_redirects`.
5. **Note on Backend Routes:** Cloudflare Pages serves the static SPA/PWA only. Deploy `server.ts` on a Node host (e.g., Cloud Run / Render / Railway) or port the payment endpoints to Cloudflare Workers + D1 (`cloudflare/schema.sql`) + R2 so `/api/*` works on the custom domain.

## Security Notes
- Never expose Gemini keys, `ADMIN_PASSWORD`, or `RESEND_API_KEY` in frontend code or `VITE_*` vars.
- Review `firestore.rules` and enable desired Auth providers (Google, Facebook, Email) in Firebase Console before broad public launch.
- Run `bun audit` regularly; current moderate/low advisories exist only inside dev-time `vite-plugin-pwa > workbox-build > glob/minimatch` transitive build dependencies.

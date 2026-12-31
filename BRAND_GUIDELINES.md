# Study Sathi Brand Guidelines (v1.0)

## 1. Brand Strategy
- **Brand Name**: Study Sathi
- **Mission**: Help every student understand concepts deeply with calm, honest, hint-first guidance—regardless of country, device, or budget.
- **Vision**: A globally trusted, ad-free learning companion where students build real mastery rather than copying shortcuts.
- **Positioning**: Global student study studio with a permanent **Free Forever** plan (`NPR 0 / no card / no expiry`) and optional regional curriculum tracks including Nepal CDC, BLE (Class 8), SEE (Class 10), and NEB (Classes 11–12).
- **Primary Tagline**: *Turn any chapter into real confidence.*
- **Core Values**: Clarity over hype · Understanding over copying · Honest zero-start metrics · Privacy by default · Accessible globally.
- **Personality**: Encouraging, calm, respectful, structured, plain-spoken.

## 2. Logo Identity
Use the shared `src/components/BrandMark.tsx` component (`BRAND_LOGO_SRC = '/assets/aistudio/image_5b3e3bce_9112a767.jpg'`).
- Variants: `horizontal`, `vertical`, `symbol`, `wordmark`
- Sizes: `sm`, `md`, `lg`
- Tones: `auto`, `light`, `dark`
- Clear space: Maintain padding around the rounded emblem equal to at least 25% of its height.
- **Incorrect usage**:
  - Do not stretch, skew, or clip the emblem edge.
  - Do not apply unapproved rainbow gradients or low-contrast colors to the wordmark.
  - Do not place dark ink over dark imagery without a solid backing surface.

## 3. Colour Tokens (CSS Custom Properties in `src/index.css`)
| Token | Light Mode HEX (RGB) | Dark Mode HEX (RGB) | Role |
| --- | --- | --- | --- |
| `--brand-primary` | `#2563EB` (`37, 99, 235`) | `#FBBF24` (`251, 191, 36`) | Primary CTA, active state |
| `--brand-primary-hover` | `#1D4ED8` (`29, 78, 216`) | `#F59E0B` (`245, 158, 11`) | Hover / pressed state |
| `--brand-secondary` | `#11141C` (`17, 20, 28`) | `#171E36` (`23, 30, 54`) | Nav bar, studio composer |
| `--brand-accent` | `#10B981` (`16, 185, 129`) | `#10B981` (`16, 185, 129`) | Success, Free Forever, mastery |
| `--brand-canvas` | `#F8F9FA` (`248, 249, 250`) | `#0B1021` (`11, 16, 33`) | Page canvas background |
| `--brand-surface` | `#FFFFFF` (`255, 255, 255`) | `#131A33` (`19, 26, 51`) | Card & modal surface |
| `--brand-error` | `#DC2626` (`220, 38, 38`) | `#EF4444` (`239, 68, 68`) | Validation / destructive actions |

## 4. Typography
- **Display / Headings**: `Plus Jakarta Sans` (weights 600–800, tracking `-0.04em` to `-0.02em`)
- **Body / UI**: `DM Sans` (weights 400–600)
- **Devanagari / Nepali**: `Noto Sans Devanagari` (weights 400–700)
- **Numeric / Code / Limits**: `IBM Plex Mono` (`tabular-nums` for prices, quotas, and scores)

## 5. Voice & Copy Standards
- Prefer plain, factual labels: **Start Free Forever**, **Compare Plans**, **Daily limit reached · resets 00:00 UTC**.
- Never use fake urgency, countdown timers, invented user counts, fabricated reviews, or exaggerated grade guarantees.
- Clearly label planned features (e.g., **School — Future Plan**, **Khalti / ConnectIPS — Soon**).

## 6. Social Media Specifications
- **Instagram / Carousel Post (`1:1`, `1080×1080`)**: Obsidian or Day Canvas, `BrandMark` top-left, bold headline, short benefit line, Free Forever footer.
- **YouTube Thumbnail / LinkedIn / Facebook (`16:9`, `1280×720`)**: Cobalt (`#2563EB`) or Night (`#0B1021`), single focal message, high contrast.
- **Reels / Stories (`9:16`, `1080×1920`)**: Keep key text inside the center 60% safe zone.

## 7. Pricing & Subscription Architecture
- **Free Forever**: `NPR 0`, no card, no forced trial, no expiry; configurable daily allowances enforced server-side.
- **Plus**: `NPR 299/mo` or `NPR 2,990/yr` (recommended).
- **Premium**: `NPR 499/mo` or `NPR 4,990/yr`.
- **School**: Future release (`availableNow: false`).
- Saved notes, flashcards, quiz history, and Mistake Vault are always preserved when daily limits are reached or renewals are canceled.

## 8. Release Checklist
- [ ] `compile_applet` and `lint_applet` pass with zero errors.
- [ ] Live API smoke checks pass for `/api/health`, `/api/plans`, `/api/subscription/me`, `/api/chat/stream`, `/api/study/ask`, and `/sitemap.xml`.
- [ ] Admin routes reject unauthenticated requests (`401`).
- [ ] Firebase Authorized Domains include active preview/production hosts.
- [ ] Verify automated payment gateway integration before advertising automated global billing.

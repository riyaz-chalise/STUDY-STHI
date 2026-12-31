export type AdVideoId = 'launching-soon' | 'hooked-homework' | 'hooked-parent';
export type AdAspectRatio = '16:9' | '9:16' | '1:1';

export interface AdSceneBeat {
  start: number;
  end: number;
  label: string;
  caption: string;
}

export interface AdVideoConfig {
  id: AdVideoId;
  title: string;
  shortLabel: string;
  category: 'Launch Teaser' | 'Hook Ad';
  duration: number;
  accent: string;
  accentSecondary: string;
  summary: string;
  hookLine: string;
  fileName: string;
  ctaLabel: string;
  scenes: AdSceneBeat[];
}

export interface AdAssets {
  vectorMascot: HTMLImageElement | null;
  patchMascot: HTMLImageElement | null;
  feltMascot: HTMLImageElement | null;
}

export const AD_VIDEO_DIMENSIONS: Record<AdAspectRatio, { width: number; height: number; label: string; hint: string }> = {
  '16:9': { width: 1280, height: 720, label: '16:9', hint: 'YouTube & Web' },
  '9:16': { width: 720, height: 1280, label: '9:16', hint: 'Reels & TikTok' },
  '1:1': { width: 1080, height: 1080, label: '1:1', hint: 'Feed Post' },
};

export const AD_VIDEOS: AdVideoConfig[] = [
  {
    id: 'launching-soon',
    title: 'Launching Soon — Official Teaser',
    shortLabel: 'Launching Soon',
    category: 'Launch Teaser',
    duration: 14,
    accent: '#2563EB',
    accentSecondary: '#FBBF24',
    summary: 'High-energy teaser introducing Study Sathi, the felt mascot duo, core features, and early access launch.',
    hookLine: 'Something smarter is coming to Nepal.',
    fileName: 'study-sathi-launching-soon.webm',
    ctaLabel: 'Join Early Access',
    scenes: [
      { start: 0, end: 2.6, label: 'Tease', caption: 'Something smarter is coming to Nepal.' },
      { start: 2.6, end: 5.6, label: 'Meet Duo', caption: 'Meet the AI tutor parents actually trust.' },
      { start: 5.6, end: 8.8, label: 'Features', caption: 'Hints, rubric grading, Focus Lock & proof.' },
      { start: 8.8, end: 11.8, label: 'Reveal', caption: 'Study Sathi brand lockup & mascot reveal.' },
      { start: 11.8, end: 14, label: 'CTA', caption: 'Launching soon for Classes 1–12 across Nepal.' },
    ],
  },
  {
    id: 'hooked-homework',
    title: 'Hooked: 10:42 PM Homework Fight',
    shortLabel: 'Homework Hook',
    category: 'Hook Ad',
    duration: 15,
    accent: '#EF4444',
    accentSecondary: '#10B981',
    summary: 'Pain-to-relief ad contrasting late-night copying with Hint-First AI coaching and board-rubric grading.',
    hookLine: '10:42 PM. Still stuck on SEE Math?',
    fileName: 'study-sathi-hooked-homework.webm',
    ctaLabel: 'Try 30 Days Free',
    scenes: [
      { start: 0, end: 2.8, label: 'Hook', caption: '10:42 PM. Still stuck on SEE Math?' },
      { start: 2.8, end: 5.6, label: 'Tension', caption: 'Copying answers fails the board exam.' },
      { start: 5.6, end: 9.2, label: 'Solution', caption: 'Hint-First AI guides every step calmly.' },
      { start: 9.2, end: 12.4, label: 'Proof', caption: 'Board rubric checks + saved Mistake Vault.' },
      { start: 12.4, end: 15, label: 'CTA', caption: 'Start free for 30 days on Study Sathi.' },
    ],
  },
  {
    id: 'hooked-parent',
    title: 'Hooked: The Parent Superpower',
    shortLabel: 'Parent Hook',
    category: 'Hook Ad',
    duration: 15,
    accent: '#10B981',
    accentSecondary: '#FBBF24',
    summary: 'Scroll-stopping parent hook covering Focus Lock, mastery heatmap, Friday WhatsApp proof, and NPR 299/mo pricing.',
    hookLine: "They say they're studying... are they?",
    fileName: 'study-sathi-hooked-parent.webm',
    ctaLabel: 'See Parent Center',
    scenes: [
      { start: 0, end: 2.8, label: 'Hook', caption: "They say they're studying... are they?" },
      { start: 2.8, end: 5.8, label: 'Shield', caption: 'Focus Lock blocks distractions from 7–9 PM.' },
      { start: 5.8, end: 9.2, label: 'Mastery', caption: 'Live chapter heatmap shows real progress.' },
      { start: 9.2, end: 12.4, label: 'WhatsApp', caption: 'Friday 6 PM WhatsApp proof report delivered.' },
      { start: 12.4, end: 15, label: 'Offer', caption: 'NPR 299/mo vs. NPR 5,000+ home tuition.' },
    ],
  },
];

// --- Easing & math helpers ---
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const seg = (t: number, start: number, end: number) => clamp01((t - start) / Math.max(0.0001, end - start));
const easeOutExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const easeInOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

const DISPLAY_FONT = '"Plus Jakarta Sans", "DM Sans", system-ui, sans-serif';
const BODY_FONT = '"DM Sans", "Plus Jakarta Sans", system-ui, sans-serif';
const MONO_FONT = '"IBM Plex Mono", ui-monospace, monospace';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCroppedMascot(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  cropBottomRatio = 0.28,
  bgFill = '#F4F3EE',
) {
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = bgFill;
  ctx.fill();
  ctx.clip();

  if (img && img.complete && img.naturalWidth > 0) {
    // Crop away the bottom baked-in wordmark so crisp vector "Study Sathi" renders below
    const sx = img.naturalWidth * 0.04;
    const sy = img.naturalHeight * 0.08;
    const sw = img.naturalWidth * 0.92;
    const sh = img.naturalHeight * (1 - cropBottomRatio - 0.08);
    const scale = Math.max(w / sw, h / sh);
    const dw = sw * scale;
    const dh = sh * scale;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) / 2;
    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  } else {
    // Clean geometric star + brain placeholder if image still loading
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.arc(x + w * 0.36, y + h * 0.52, w * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(x + w * 0.64, y + h * 0.52, w * 0.19, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWordmark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  light = true,
  accentColor = '#FBBF24',
) {
  ctx.save();
  ctx.font = `800 ${size}px ${DISPLAY_FONT}`;
  ctx.textBaseline = 'middle';
  const part1 = 'Study ';
  const part2 = 'Sathi';
  const w1 = ctx.measureText(part1).width;
  const w2 = ctx.measureText(part2).width;
  const startX = cx - (w1 + w2) / 2;

  ctx.textAlign = 'left';
  ctx.fillStyle = light ? '#FFFFFF' : '#111827';
  ctx.fillText(part1, startX, cy);

  ctx.fillStyle = accentColor;
  ctx.fillText(part2, startX + w1, cy);
  ctx.restore();
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  primaryHex: string,
  secondaryHex: string,
  tension = 0,
) {
  // Base midnight obsidian canvas
  const bg = ctx.createLinearGradient(0, 0, w, h);
  if (tension > 0.5) {
    bg.addColorStop(0, '#180B12');
    bg.addColorStop(1, '#090C18');
  } else {
    bg.addColorStop(0, '#090E1E');
    bg.addColorStop(1, '#0E152B');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle moving dot/grid texture
  const grid = Math.max(44, Math.min(w, h) * 0.068);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.038)';
  ctx.lineWidth = 1;
  const driftX = (t * 14) % grid;
  const driftY = (t * 8) % grid;
  for (let gx = -grid + driftX; gx < w + grid; gx += grid) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = -grid + driftY; gy < h + grid; gy += grid) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }
  ctx.restore();

  // Animated ambient radial glows
  const drawGlow = (gx: number, gy: number, r: number, color: string, alpha: number) => {
    const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = grad;
    ctx.fillRect(gx - r, gy - r, r * 2, r * 2);
    ctx.restore();
  };

  drawGlow(
    w * (0.22 + Math.sin(t * 0.65) * 0.08),
    h * (0.24 + Math.cos(t * 0.5) * 0.06),
    Math.max(w, h) * 0.52,
    primaryHex,
    0.22,
  );
  drawGlow(
    w * (0.8 + Math.cos(t * 0.55) * 0.07),
    h * (0.78 + Math.sin(t * 0.45) * 0.06),
    Math.max(w, h) * 0.48,
    secondaryHex,
    0.16,
  );
}

function drawSceneCornerBrand(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  duration: number,
  assets: AdAssets,
  label: string,
) {
  const pad = Math.min(w, h) * 0.048;
  const miniSize = Math.max(28, Math.min(w, h) * 0.046);
  const portrait = h > w;

  ctx.save();
  // Small top-left brand stamp
  drawCroppedMascot(ctx, assets.patchMascot, pad, pad, miniSize, miniSize, miniSize * 0.28, 0.29, '#F4F3EE');
  ctx.font = `700 ${Math.max(15, miniSize * 0.48)}px ${DISPLAY_FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('Study Sathi', pad + miniSize + 10, pad + miniSize / 2);

  // Subtle top-right campaign label (plain text, zero pill clutter)
  ctx.font = `500 ${Math.max(12, miniSize * 0.34)}px ${MONO_FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.textAlign = 'right';
  ctx.fillText(label, w - pad, pad + miniSize / 2);

  // Ultra-clean bottom progress bar
  const barY = h - (portrait ? pad * 0.85 : pad * 0.65);
  const barW = w - pad * 2;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, pad, barY, barW, 3.5, 2);
  ctx.fill();

  const prog = clamp01(t / duration);
  ctx.fillStyle = '#FBBF24';
  roundRect(ctx, pad, barY, barW * prog, 3.5, 2);
  ctx.fill();
  ctx.restore();
}

function drawKineticLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  p: number,
  color = '#FFFFFF',
  align: CanvasTextAlign = 'center',
  weight = 800,
) {
  const eased = easeOutExpo(clamp01(p));
  ctx.save();
  ctx.font = `${weight} ${fontSize}px ${DISPLAY_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = clamp01(p * 1.6);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + (1 - eased) * fontSize * 0.48);
  ctx.restore();
}

function drawButton(
  ctx: CanvasRenderingContext2D,
  label: string,
  cx: number,
  cy: number,
  fontSize: number,
  bg: string,
  fg: string,
  scale = 1,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.font = `700 ${fontSize}px ${DISPLAY_FONT}`;
  const tw = ctx.measureText(label).width;
  const bw = tw + fontSize * 2.4;
  const bh = fontSize * 2.35;
  ctx.fillStyle = bg;
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

function drawCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  borderColor = 'rgba(255,255,255,0.14)',
) {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

// ============================================================
// VIDEO 1: LAUNCHING SOON — OFFICIAL TEASER (14s)
// ============================================================
function renderLaunchingSoon(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  assets: AdAssets,
) {
  const portrait = h > w;
  const minDim = Math.min(w, h);
  drawBackdrop(ctx, w, h, t, '#2563EB', '#FBBF24', 0);

  // Scene 1: 0.0 - 2.6s | Aperture Pulse Hook
  if (t < 2.6) {
    const p = seg(t, 0, 2.6);
    const out = 1 - seg(t, 2.2, 2.6);
    ctx.save();
    ctx.globalAlpha = out;

    // Expanding concentric launch rings
    for (let i = 0; i < 3; i++) {
      const rp = clamp01((t - i * 0.25) / 1.8);
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, minDim * (0.14 + easeOutCubic(rp) * 0.44), 0, Math.PI * 2);
      ctx.strokeStyle = i === 1 ? 'rgba(251,191,36,0.34)' : 'rgba(59,130,246,0.34)';
      ctx.lineWidth = 2;
      ctx.globalAlpha = (1 - rp) * out;
      ctx.stroke();
    }

    ctx.globalAlpha = out;
    ctx.font = `600 ${minDim * 0.028}px ${MONO_FONT}`;
    ctx.fillStyle = '#FBBF24';
    ctx.textAlign = 'center';
    ctx.fillText('NEPAL · CLASSES 1–12', w / 2, h * 0.37);

    drawKineticLine(ctx, 'Something smarter', w / 2, h * 0.47, minDim * (portrait ? 0.088 : 0.082), seg(t, 0.12, 0.9), '#FFFFFF');
    drawKineticLine(ctx, 'is coming soon.', w / 2, h * (portrait ? 0.545 : 0.575), minDim * (portrait ? 0.088 : 0.082), seg(t, 0.4, 1.25), '#60A5FA');

    // Subtle rising dot shimmer
    ctx.font = `500 ${minDim * 0.026}px ${BODY_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    ctx.fillText('CDC · BLE · SEE · NEB Aligned', w / 2, h * (0.68 + (1 - easeOutCubic(p)) * 0.02));
    ctx.restore();
  }

  // Scene 2: 2.6 - 5.6s | Mascot Duo Entrance
  else if (t < 5.6) {
    const enter = easeOutBack(seg(t, 2.6, 3.45));
    const exit = 1 - seg(t, 5.2, 5.6);
    ctx.save();
    ctx.globalAlpha = exit;

    const cardW = portrait ? w * 0.72 : minDim * 0.52;
    const cardH = portrait ? cardW * 0.74 : cardW * 0.72;
    const cx = portrait ? w / 2 : w * 0.31;
    const cy = portrait ? h * 0.38 : h * 0.52;
    const floatY = Math.sin((t - 2.6) * 2.5) * 8;

    ctx.save();
    ctx.translate(cx, cy + floatY);
    ctx.scale(0.8 + enter * 0.2, 0.8 + enter * 0.2);
    ctx.rotate((1 - enter) * -0.05);
    drawCard(ctx, -cardW / 2 - 12, -cardH / 2 - 12, cardW + 24, cardH + 24, 34, '#F4F3EE', 'rgba(251,191,36,0.55)');
    drawCroppedMascot(ctx, assets.feltMascot, -cardW / 2, -cardH / 2, cardW, cardH, 26, 0.24, '#F4F3EE');
    ctx.restore();

    const textX = portrait ? w / 2 : w * 0.56;
    const align: CanvasTextAlign = portrait ? 'center' : 'left';
    const baseY = portrait ? h * 0.67 : h * 0.41;

    ctx.font = `600 ${minDim * 0.025}px ${MONO_FONT}`;
    ctx.fillStyle = '#FBBF24';
    ctx.textAlign = align;
    ctx.fillText('MEET YOUR STUDY BUDDIES', textX, baseY - minDim * 0.075);

    drawKineticLine(ctx, 'The AI tutor', textX, baseY, minDim * 0.072, seg(t, 2.85, 3.55), '#FFFFFF', align);
    drawKineticLine(ctx, 'parents actually', textX, baseY + minDim * 0.088, minDim * 0.072, seg(t, 3.1, 3.85), '#FFFFFF', align);
    drawKineticLine(ctx, 'trust.', textX, baseY + minDim * 0.176, minDim * 0.076, seg(t, 3.38, 4.1), '#10B981', align);
    ctx.restore();
  }

  // Scene 3: 5.6 - 8.8s | Rapid 4-Capability Cascade
  else if (t < 8.8) {
    const exit = 1 - seg(t, 8.45, 8.8);
    ctx.save();
    ctx.globalAlpha = exit;

    drawKineticLine(
      ctx,
      'Everything one family needs.',
      w / 2,
      portrait ? h * 0.18 : h * 0.22,
      minDim * (portrait ? 0.068 : 0.058),
      seg(t, 5.65, 6.2),
      '#FFFFFF',
    );

    const features = [
      { idx: '01', title: 'Hint-First AI Tutor', desc: 'Step-by-step EN + नेपाली clues', color: '#3B82F6' },
      { idx: '02', title: 'Rubric Sheet Checker', desc: 'SEE & NEB step-mark grading', color: '#FBBF24' },
      { idx: '03', title: 'Evening Focus Lock', desc: 'Blocks apps 7–9 PM with PIN', color: '#10B981' },
      { idx: '04', title: 'Friday WhatsApp Proof', desc: 'Auto weekly report to parents', color: '#F43F5E' },
    ];

    const cols = portrait ? 1 : 2;
    const gap = minDim * 0.032;
    const areaW = portrait ? w * 0.84 : w * 0.8;
    const cardW = (areaW - gap * (cols - 1)) / cols;
    const cardH = portrait ? h * 0.135 : h * 0.225;
    const startX = (w - areaW) / 2;
    const startY = portrait ? h * 0.26 : h * 0.34;

    features.forEach((f, i) => {
      const fp = easeOutExpo(seg(t, 5.8 + i * 0.32, 6.45 + i * 0.32));
      const col = portrait ? 0 : i % 2;
      const row = portrait ? i : Math.floor(i / 2);
      const x = startX + col * (cardW + gap);
      const y = startY + row * (cardH + gap) + (1 - fp) * 44;

      ctx.save();
      ctx.globalAlpha = fp * exit;
      drawCard(ctx, x, y, cardW, cardH, 24, 'rgba(19, 26, 51, 0.92)', `${f.color}55`);

      // Colored index mark
      ctx.fillStyle = f.color;
      roundRect(ctx, x + 22, y + 22, 46, 32, 10);
      ctx.fill();
      ctx.font = `700 ${Math.max(13, minDim * 0.022)}px ${MONO_FONT}`;
      ctx.fillStyle = '#0B1021';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(f.idx, x + 45, y + 38);

      ctx.textAlign = 'left';
      ctx.font = `800 ${Math.max(19, minDim * (portrait ? 0.042 : 0.033))}px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(f.title, x + 22, y + cardH * 0.57);

      ctx.font = `500 ${Math.max(14, minDim * (portrait ? 0.029 : 0.022))}px ${BODY_FONT}`;
      ctx.fillStyle = 'rgba(226,232,240,0.8)';
      ctx.fillText(f.desc, x + 22, y + cardH * 0.78);
      ctx.restore();
    });
    ctx.restore();
  }

  // Scene 4: 8.8 - 11.8s | Brand Lockup Reveal — "Study Sathi"
  else if (t < 11.8) {
    const enter = easeOutBack(seg(t, 8.8, 9.6));
    const exit = 1 - seg(t, 11.4, 11.8);
    ctx.save();
    ctx.globalAlpha = exit;

    const iconSize = minDim * (portrait ? 0.34 : 0.28);
    ctx.save();
    ctx.translate(w / 2, h * 0.36);
    ctx.scale(0.65 + enter * 0.35, 0.65 + enter * 0.35);
    drawCard(ctx, -iconSize / 2 - 12, -iconSize / 2 - 12, iconSize + 24, iconSize + 24, 38, '#F4F3EE', 'rgba(251,191,36,0.7)');
    drawCroppedMascot(ctx, assets.patchMascot, -iconSize / 2, -iconSize / 2, iconSize, iconSize, 30, 0.28, '#F4F3EE');
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = clamp01(seg(t, 9.15, 9.8)) * exit;
    drawWordmark(ctx, w / 2, h * (portrait ? 0.59 : 0.64), minDim * (portrait ? 0.13 : 0.125), true, '#FBBF24');
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = clamp01(seg(t, 9.55, 10.2)) * exit;
    ctx.font = `600 ${minDim * (portrait ? 0.036 : 0.031)}px ${BODY_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.textAlign = 'center';
    ctx.fillText('Your Hint-First AI Study Companion', w / 2, h * (portrait ? 0.67 : 0.76));
    ctx.restore();
    ctx.restore();
  }

  // Scene 5: 11.8 - 14.0s | Launch Countdown CTA
  else {
    const enter = easeOutExpo(seg(t, 11.8, 12.4));
    ctx.save();
    ctx.font = `700 ${minDim * 0.028}px ${MONO_FONT}`;
    ctx.fillStyle = '#10B981';
    ctx.textAlign = 'center';
    ctx.fillText('WAITLIST OPEN · 30 DAYS FREE', w / 2, h * 0.25);

    drawKineticLine(ctx, 'LAUNCHING', w / 2, h * 0.36, minDim * (portrait ? 0.115 : 0.105), seg(t, 11.8, 12.35), '#FFFFFF');
    drawKineticLine(ctx, 'SOON.', w / 2, h * (portrait ? 0.46 : 0.49), minDim * (portrait ? 0.13 : 0.115), seg(t, 11.98, 12.55), '#FBBF24');

    const pulse = 1 + Math.sin(t * 7) * 0.025;
    drawButton(
      ctx,
      'Join Early Access  →',
      w / 2,
      h * (portrait ? 0.63 : 0.68),
      minDim * (portrait ? 0.042 : 0.033),
      '#2563EB',
      '#FFFFFF',
      enter * pulse,
    );

    ctx.font = `600 ${minDim * (portrait ? 0.033 : 0.026)}px ${MONO_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillText('studysathi.np  ·  Classes 1–12', w / 2, h * (portrait ? 0.74 : 0.81));
    ctx.restore();
  }

  drawSceneCornerBrand(ctx, w, h, t, 14, assets, 'OFFICIAL TEASER');
}

// ============================================================
// VIDEO 2: HOOKED — "10:42 PM HOMEWORK FIGHT" (15s)
// ============================================================
function renderHookedHomework(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  assets: AdAssets,
) {
  const portrait = h > w;
  const minDim = Math.min(w, h);
  const tension = t < 5.6 ? 1 : 0;
  drawBackdrop(ctx, w, h, t, tension ? '#EF4444' : '#2563EB', '#10B981', tension);

  // Scene 1: 0.0 - 2.8s | Pattern-Interrupt Clock Hook
  if (t < 2.8) {
    const out = 1 - seg(t, 2.4, 2.8);
    const punch = easeOutBack(seg(t, 0, 0.55));
    ctx.save();
    ctx.globalAlpha = out;

    ctx.save();
    ctx.translate(w / 2, h * 0.36);
    ctx.scale(0.75 + punch * 0.25, 0.75 + punch * 0.25);
    ctx.font = `800 ${minDim * (portrait ? 0.165 : 0.155)}px ${MONO_FONT}`;
    ctx.fillStyle = '#EF4444';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const colon = Math.floor(t * 2) % 2 === 0 ? ':' : ' ';
    ctx.fillText(`10${colon}42`, 0, 0);
    ctx.font = `600 ${minDim * 0.032}px ${MONO_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillText('PM · TUESDAY NIGHT', 0, minDim * 0.115);
    ctx.restore();

    drawKineticLine(ctx, 'Still stuck on', w / 2, h * (portrait ? 0.58 : 0.62), minDim * 0.072, seg(t, 0.3, 0.9), '#FFFFFF');
    drawKineticLine(ctx, 'SEE Math homework?', w / 2, h * (portrait ? 0.655 : 0.72), minDim * 0.072, seg(t, 0.58, 1.2), '#FBBF24');
    ctx.restore();
  }

  // Scene 2: 2.8 - 5.6s | Problem Strike-Through
  else if (t < 5.6) {
    const enter = easeOutExpo(seg(t, 2.8, 3.4));
    const exit = 1 - seg(t, 5.2, 5.6);
    ctx.save();
    ctx.globalAlpha = exit;

    const cw = portrait ? w * 0.82 : w * 0.58;
    const ch = portrait ? h * 0.24 : h * 0.3;
    const cx = (w - cw) / 2;
    const cy = portrait ? h * 0.28 : h * 0.24;

    drawCard(ctx, cx, cy + (1 - enter) * 30, cw, ch, 28, '#231319', 'rgba(239,68,68,0.5)');
    ctx.font = `600 ${minDim * 0.025}px ${MONO_FONT}`;
    ctx.fillStyle = '#FCA5A5';
    ctx.textAlign = 'left';
    ctx.fillText('SHORTCUT AI APPS', cx + 32, cy + 44);

    ctx.font = `700 ${minDim * (portrait ? 0.056 : 0.048)}px ${MONO_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('2x + 6 = 16  →  x = 5', cx + 32, cy + ch * 0.56);

    // Animated diagonal red strike-through
    const sp = easeOutCubic(seg(t, 3.6, 4.15));
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = Math.max(5, minDim * 0.01);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + 24, cy + ch * 0.63);
    ctx.lineTo(cx + 24 + (cw - 48) * sp, cy + ch * 0.44);
    ctx.stroke();

    drawKineticLine(ctx, 'Copying answers', w / 2, h * (portrait ? 0.61 : 0.66), minDim * 0.072, seg(t, 3.7, 4.3), '#FFFFFF');
    drawKineticLine(ctx, 'fails the board exam.', w / 2, h * (portrait ? 0.685 : 0.76), minDim * 0.072, seg(t, 4.0, 4.65), '#F87171');
    ctx.restore();
  }

  // Scene 3: 5.6 - 9.2s | Hint-First AI Step Unlock
  else if (t < 9.2) {
    const exit = 1 - seg(t, 8.8, 9.2);
    ctx.save();
    ctx.globalAlpha = exit;

    drawKineticLine(
      ctx,
      'Study Sathi teaches the why.',
      w / 2,
      portrait ? h * 0.16 : h * 0.18,
      minDim * (portrait ? 0.066 : 0.058),
      seg(t, 5.65, 6.2),
      '#FFFFFF',
    );

    const cw = portrait ? w * 0.86 : w * 0.66;
    const ch = portrait ? h * 0.54 : h * 0.54;
    const cx = (w - cw) / 2;
    const cy = portrait ? h * 0.25 : h * 0.29;
    drawCard(ctx, cx, cy, cw, ch, 28, 'rgba(17, 24, 48, 0.94)', 'rgba(59,130,246,0.5)');

    ctx.font = `700 ${minDim * 0.025}px ${MONO_FONT}`;
    ctx.fillStyle = '#60A5FA';
    ctx.textAlign = 'left';
    ctx.fillText('HINT-FIRST TUTOR  ·  2x + 6 = 16', cx + 32, cy + 44);

    const steps = [
      { n: 'Hint 1', text: 'Move +6 to the right side by subtracting 6.', start: 6.0, bg: 'rgba(37,99,235,0.22)', border: '#3B82F6' },
      { n: 'Hint 2', text: 'Now divide both sides of 2x = 10 by 2.', start: 6.75, bg: 'rgba(251,191,36,0.18)', border: '#FBBF24' },
      { n: 'Solved', text: 'x = 5 — Concept unlocked! +25 XP', start: 7.55, bg: 'rgba(16,185,129,0.2)', border: '#10B981' },
    ];

    const stepH = (ch - 108) / 3 - 14;
    steps.forEach((s, i) => {
      const sp = easeOutExpo(seg(t, s.start, s.start + 0.5));
      if (sp <= 0) return;
      const sy = cy + 82 + i * (stepH + 14) + (1 - sp) * 26;
      ctx.save();
      ctx.globalAlpha = sp * exit;
      roundRect(ctx, cx + 28, sy, cw - 56, stepH, 18);
      ctx.fillStyle = s.bg;
      ctx.fill();
      ctx.strokeStyle = s.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = `700 ${Math.max(13, minDim * 0.022)}px ${MONO_FONT}`;
      ctx.fillStyle = s.border;
      ctx.fillText(s.n.toUpperCase(), cx + 50, sy + stepH * 0.34);

      ctx.font = `600 ${Math.max(15, minDim * (portrait ? 0.032 : 0.028))}px ${BODY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(s.text, cx + 50, sy + stepH * 0.68);
      ctx.restore();
    });
    ctx.restore();
  }

  // Scene 4: 9.2 - 12.4s | Board Rubric Score Ring
  else if (t < 12.4) {
    const exit = 1 - seg(t, 12.0, 12.4);
    const ringP = easeOutCubic(seg(t, 9.35, 10.65));
    ctx.save();
    ctx.globalAlpha = exit;

    const rcx = portrait ? w / 2 : w * 0.34;
    const rcy = portrait ? h * 0.37 : h * 0.51;
    const rad = minDim * (portrait ? 0.19 : 0.17);

    // Track ring
    ctx.beginPath();
    ctx.arc(rcx, rcy, rad, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = minDim * 0.028;
    ctx.stroke();

    // Progress arc (3.5 / 4 = 87.5%)
    ctx.beginPath();
    ctx.arc(rcx, rcy, rad, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * 0.875 * ringP);
    ctx.strokeStyle = '#10B981';
    ctx.lineCap = 'round';
    ctx.lineWidth = minDim * 0.028;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `800 ${minDim * 0.088}px ${MONO_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(`${(3.5 * ringP).toFixed(1)}/4`, rcx, rcy - 8);
    ctx.font = `600 ${minDim * 0.026}px ${MONO_FONT}`;
    ctx.fillStyle = '#10B981';
    ctx.fillText('SEE RUBRIC SCORE', rcx, rcy + minDim * 0.07);

    const tx = portrait ? w / 2 : w * 0.58;
    const align: CanvasTextAlign = portrait ? 'center' : 'left';
    const ty = portrait ? h * 0.66 : h * 0.42;
    drawKineticLine(ctx, 'Snap your answer.', tx, ty, minDim * 0.068, seg(t, 9.3, 9.9), '#FFFFFF', align);
    drawKineticLine(ctx, 'Fix lost marks', tx, ty + minDim * 0.085, minDim * 0.068, seg(t, 9.6, 10.2), '#FBBF24', align);
    drawKineticLine(ctx, 'before exams.', tx, ty + minDim * 0.17, minDim * 0.068, seg(t, 9.9, 10.5), '#10B981', align);
    ctx.restore();
  }

  // Scene 5: 12.4 - 15.0s | CTA Slam
  else {
    const enter = easeOutBack(seg(t, 12.4, 13.0));
    const iconSize = minDim * 0.17;
    ctx.save();
    drawCroppedMascot(
      ctx,
      assets.vectorMascot,
      w / 2 - iconSize / 2,
      h * 0.18,
      iconSize,
      iconSize,
      iconSize * 0.24,
      0.3,
      '#FFFFFF',
    );
    drawWordmark(ctx, w / 2, h * (portrait ? 0.36 : 0.47), minDim * 0.105, true, '#FBBF24');

    ctx.font = `600 ${minDim * (portrait ? 0.042 : 0.036)}px ${BODY_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.textAlign = 'center';
    ctx.fillText('No more homework fights.', w / 2, h * (portrait ? 0.45 : 0.58));

    const pulse = 1 + Math.sin(t * 7.2) * 0.024;
    drawButton(
      ctx,
      'Try 30 Days Free  →',
      w / 2,
      h * (portrait ? 0.58 : 0.72),
      minDim * (portrait ? 0.043 : 0.034),
      '#10B981',
      '#0B1021',
      enter * pulse,
    );

    ctx.font = `600 ${minDim * 0.026}px ${MONO_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText('studysathi.np  ·  No card required', w / 2, h * (portrait ? 0.69 : 0.85));
    ctx.restore();
  }

  drawSceneCornerBrand(ctx, w, h, t, 15, assets, 'HOOK AD · 01');
}

// ============================================================
// VIDEO 3: HOOKED — "THE PARENT SUPERPOWER" (15s)
// ============================================================
function renderHookedParent(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  assets: AdAssets,
) {
  const portrait = h > w;
  const minDim = Math.min(w, h);
  drawBackdrop(ctx, w, h, t, '#10B981', '#FBBF24', 0);

  // Scene 1: 0.0 - 2.8s | Distraction Hook
  if (t < 2.8) {
    const out = 1 - seg(t, 2.4, 2.8);
    ctx.save();
    ctx.globalAlpha = out;

    const apps = [
      { name: 'YouTube', x: portrait ? 0.24 : 0.22, y: portrait ? 0.26 : 0.28, color: '#EF4444' },
      { name: 'TikTok', x: portrait ? 0.75 : 0.78, y: portrait ? 0.24 : 0.3, color: '#EC4899' },
      { name: 'Reels', x: portrait ? 0.5 : 0.76, y: portrait ? 0.74 : 0.73, color: '#8B5CF6' },
      { name: 'Games', x: portrait ? 0.26 : 0.24, y: portrait ? 0.69 : 0.71, color: '#F59E0B' },
    ];

    apps.forEach((a, i) => {
      const shake = Math.sin(t * 14 + i * 2) * 3;
      const bw = minDim * 0.22;
      const bh = minDim * 0.085;
      const bx = w * a.x - bw / 2 + shake;
      const by = h * a.y - bh / 2;
      drawCard(ctx, bx, by, bw, bh, 18, 'rgba(30, 41, 59, 0.78)', `${a.color}66`);
      ctx.font = `700 ${minDim * 0.03}px ${DISPLAY_FONT}`;
      ctx.fillStyle = a.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(a.name, bx + bw / 2, by + bh / 2);
    });

    drawKineticLine(ctx, "They say they're studying...", w / 2, h * 0.45, minDim * (portrait ? 0.068 : 0.068), seg(t, 0.1, 0.75), '#FFFFFF');
    drawKineticLine(ctx, 'are they really?', w / 2, h * (portrait ? 0.53 : 0.56), minDim * (portrait ? 0.082 : 0.078), seg(t, 0.65, 1.3), '#FBBF24');
    ctx.restore();
  }

  // Scene 2: 2.8 - 5.8s | Focus Lock Shield Snap
  else if (t < 5.8) {
    const enter = easeOutBack(seg(t, 2.8, 3.45));
    const exit = 1 - seg(t, 5.4, 5.8);
    ctx.save();
    ctx.globalAlpha = exit;

    const cw = portrait ? w * 0.82 : w * 0.56;
    const ch = portrait ? h * 0.36 : h * 0.46;
    const cx = (w - cw) / 2;
    const cy = (h - ch) / 2;

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(0.84 + enter * 0.16, 0.84 + enter * 0.16);
    drawCard(ctx, -cw / 2, -ch / 2, cw, ch, 32, 'rgba(9, 32, 30, 0.94)', '#10B981');

    // Shield emblem drawn cleanly in vector
    ctx.fillStyle = '#10B981';
    const sr = minDim * 0.075;
    ctx.beginPath();
    ctx.moveTo(0, -ch * 0.3);
    ctx.lineTo(sr * 0.9, -ch * 0.22);
    ctx.quadraticCurveTo(sr * 0.9, -ch * 0.01, 0, -ch * 0.01 + sr * 0.55);
    ctx.quadraticCurveTo(-sr * 0.9, -ch * 0.01, -sr * 0.9, -ch * 0.22);
    ctx.closePath();
    ctx.fill();

    // Checkmark inside shield
    ctx.strokeStyle = '#09201E';
    ctx.lineWidth = Math.max(4, minDim * 0.01);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-sr * 0.28, -ch * 0.14);
    ctx.lineTo(-sr * 0.04, -ch * 0.09);
    ctx.lineTo(sr * 0.32, -ch * 0.19);
    ctx.stroke();

    ctx.font = `800 ${minDim * 0.064}px ${DISPLAY_FONT}`;
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.fillText('Focus Lock ON', 0, ch * 0.09);

    ctx.font = `600 ${minDim * 0.03}px ${MONO_FONT}`;
    ctx.fillStyle = '#6EE7B7';
    ctx.fillText('7:00 PM – 9:00 PM  ·  PIN Protected', 0, ch * 0.23);

    ctx.font = `500 ${minDim * 0.025}px ${BODY_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fillText('YouTube, TikTok & games paused automatically.', 0, ch * 0.35);
    ctx.restore();
    ctx.restore();
  }

  // Scene 3: 5.8 - 9.2s | Live Mastery Heatmap Bars
  else if (t < 9.2) {
    const exit = 1 - seg(t, 8.8, 9.2);
    ctx.save();
    ctx.globalAlpha = exit;

    drawKineticLine(ctx, 'Know every strong & weak chapter.', w / 2, portrait ? h * 0.18 : h * 0.21, minDim * (portrait ? 0.06 : 0.054), seg(t, 5.85, 6.4), '#FFFFFF');

    const cw = portrait ? w * 0.86 : w * 0.66;
    const ch = portrait ? h * 0.5 : h * 0.52;
    const cx = (w - cw) / 2;
    const cy = portrait ? h * 0.27 : h * 0.31;
    drawCard(ctx, cx, cy, cw, ch, 28, 'rgba(19, 26, 51, 0.94)', 'rgba(255,255,255,0.14)');

    const subjects = [
      { name: 'Mathematics', pct: 88, color: '#10B981' },
      { name: 'Science & Tech', pct: 79, color: '#3B82F6' },
      { name: 'English Grammar', pct: 92, color: '#FBBF24' },
      { name: 'Nepali व्याकरण', pct: 85, color: '#6EE7B7' },
    ];

    const rowH = (ch - 56) / 4;
    subjects.forEach((s, i) => {
      const bp = easeInOutCubic(seg(t, 6.0 + i * 0.22, 7.1 + i * 0.22));
      const ry = cy + 36 + i * rowH;

      ctx.font = `700 ${Math.max(15, minDim * 0.03)}px ${DISPLAY_FONT}`;
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.fillText(s.name, cx + 32, ry + 18);

      ctx.font = `700 ${Math.max(14, minDim * 0.028)}px ${MONO_FONT}`;
      ctx.fillStyle = s.color;
      ctx.textAlign = 'right';
      ctx.fillText(`${Math.round(s.pct * bp)}%`, cx + cw - 32, ry + 18);

      // Bar track
      const trackY = ry + 38;
      const trackW = cw - 64;
      const trackH = Math.max(14, minDim * 0.022);
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      roundRect(ctx, cx + 32, trackY, trackW, trackH, trackH / 2);
      ctx.fill();

      ctx.fillStyle = s.color;
      roundRect(ctx, cx + 32, trackY, trackW * (s.pct / 100) * bp, trackH, trackH / 2);
      ctx.fill();
    });
    ctx.restore();
  }

  // Scene 4: 9.2 - 12.4s | Friday 6 PM WhatsApp Report Card
  else if (t < 12.4) {
    const enter = easeOutBack(seg(t, 9.2, 9.85));
    const exit = 1 - seg(t, 12.0, 12.4);
    ctx.save();
    ctx.globalAlpha = exit;

    const cw = portrait ? w * 0.84 : w * 0.56;
    const ch = portrait ? h * 0.44 : h * 0.52;
    const cx = (w - cw) / 2;
    const cy = (h - ch) / 2 + (1 - enter) * 50;

    drawCard(ctx, cx, cy, cw, ch, 30, '#0E241C', '#25D366');
    ctx.font = `700 ${minDim * 0.026}px ${MONO_FONT}`;
    ctx.fillStyle = '#25D366';
    ctx.textAlign = 'left';
    ctx.fillText('FRIDAY 6:00 PM  ·  WHATSAPP REPORT', cx + 34, cy + 48);

    drawCard(ctx, cx + 28, cy + 78, cw - 56, ch - 114, 22, '#DCF8C6', 'rgba(0,0,0,0.06)');
    ctx.fillStyle = '#075E54';
    ctx.font = `800 ${minDim * (portrait ? 0.044 : 0.036)}px ${DISPLAY_FONT}`;
    ctx.fillText('Study Sathi Weekly Proof ✓✓', cx + 52, cy + 122);

    ctx.fillStyle = '#111827';
    ctx.font = `600 ${minDim * (portrait ? 0.035 : 0.029)}px ${BODY_FONT}`;
    ctx.fillText('• Focus time this week: 4 hrs 42 min', cx + 52, cy + 174);
    ctx.fillText('• Quizzes completed: 4 / 4 passed', cx + 52, cy + 216);
    ctx.fillText('• Mastery gain: +180 XP · 14-day streak', cx + 52, cy + 258);
    ctx.restore();
  }

  // Scene 5: 12.4 - 15.0s | Price Anchor & Brand Slam
  else {
    const enter = easeOutBack(seg(t, 12.4, 13.0));
    ctx.save();
    ctx.font = `600 ${minDim * (portrait ? 0.036 : 0.03)}px ${MONO_FONT}`;
    ctx.fillStyle = '#94A3B8';
    ctx.textAlign = 'center';
    ctx.fillText('HOME TUITION: NPR 5,000+ / MO', w / 2, h * 0.24);

    // Strikethrough over tuition line
    const lineW = minDim * 0.56;
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2 - lineW / 2, h * 0.24);
    ctx.lineTo(w / 2 + lineW / 2, h * 0.24);
    ctx.stroke();

    drawKineticLine(ctx, 'NPR 299 / mo', w / 2, h * 0.36, minDim * (portrait ? 0.115 : 0.105), seg(t, 12.45, 13.0), '#10B981');
    drawWordmark(ctx, w / 2, h * (portrait ? 0.49 : 0.52), minDim * 0.088, true, '#FBBF24');

    const pulse = 1 + Math.sin(t * 7) * 0.024;
    drawButton(
      ctx,
      'Start 30-Day Free Trial  →',
      w / 2,
      h * (portrait ? 0.64 : 0.7),
      minDim * (portrait ? 0.04 : 0.032),
      '#FBBF24',
      '#0B1021',
      enter * pulse,
    );

    ctx.font = `600 ${minDim * 0.026}px ${MONO_FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillText('eSewa & Khalti Ready  ·  studysathi.np', w / 2, h * (portrait ? 0.75 : 0.83));
    ctx.restore();
  }

  drawSceneCornerBrand(ctx, w, h, t, 15, assets, 'HOOK AD · 02');
}

export function renderAdFrame(
  ctx: CanvasRenderingContext2D,
  videoId: AdVideoId,
  width: number,
  height: number,
  timeSec: number,
  assets: AdAssets,
) {
  ctx.clearRect(0, 0, width, height);
  if (videoId === 'launching-soon') {
    renderLaunchingSoon(ctx, width, height, timeSec, assets);
  } else if (videoId === 'hooked-homework') {
    renderHookedHomework(ctx, width, height, timeSec, assets);
  } else {
    renderHookedParent(ctx, width, height, timeSec, assets);
  }
}

export function loadAdAssets(): Promise<AdAssets> {
  const loadOne = (src: string) =>
    new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });

  return Promise.all([
    loadOne('/assets/aistudio/image_5b3e3bce_9112a767.jpg'),
    loadOne('/assets/aistudio/image_d9e9b9da_bef9b36c.jpg'),
    loadOne('/assets/aistudio/image_ceea99f8_6fc657c2.jpg'),
  ]).then(([vectorMascot, patchMascot, feltMascot]) => ({
    vectorMascot,
    patchMascot,
    feltMascot,
  }));
}

/**
 * Generates an upbeat, modern SaaS synth bed using Web Audio API.
 * Returns a stop() handle and an optional MediaStreamAudioDestinationNode for WebM recording.
 */
export function startAdSoundtrack(
  videoId: AdVideoId,
  durationSec: number,
  ctx?: AudioContext,
  destination?: AudioNode,
): { stop: () => void; audioCtx: AudioContext } {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const audioCtx = ctx ?? new AudioCtx();
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }

  const master = audioCtx.createGain();
  master.gain.value = 0.22;
  master.connect(destination ?? audioCtx.destination);

  const now = audioCtx.currentTime;
  const bpm = videoId === 'hooked-homework' ? 124 : videoId === 'launching-soon' ? 118 : 112;
  const beat = 60 / bpm;
  const totalBeats = Math.ceil(durationSec / beat);
  const chords =
    videoId === 'hooked-parent'
      ? [220, 261.63, 329.63, 196] // warm Am/F/C/G feel
      : videoId === 'hooked-homework'
        ? [196, 246.94, 293.66, 220]
        : [261.63, 329.63, 392.0, 293.66];

  const oscs: OscillatorNode[] = [];

  for (let b = 0; b < totalBeats; b++) {
    const startAt = now + b * beat;

    // Soft kick pulse on beats
    if (b % 1 === 0) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, startAt);
      osc.frequency.exponentialRampToValueAtTime(42, startAt + 0.14);
      gain.gain.setValueAtTime(0.32, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.18);
      osc.connect(gain);
      gain.connect(master);
      osc.start(startAt);
      osc.stop(startAt + 0.2);
      oscs.push(osc);
    }

    // Crisp pluck arpeggio every half-bar
    if (b % 2 === 0) {
      const note = chords[Math.floor(b / 4) % chords.length] * (b % 4 === 0 ? 1 : 1.5);
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note, startAt);
      gain.gain.setValueAtTime(0.11, startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.36);
      osc.connect(gain);
      gain.connect(master);
      osc.start(startAt);
      osc.stop(startAt + 0.38);
      oscs.push(osc);
    }
  }

  return {
    audioCtx,
    stop: () => {
      oscs.forEach((osc) => {
        try {
          osc.stop();
        } catch {
          // Already stopped or not started
        }
      });
      try {
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), audioCtx.currentTime);
        master.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.06);
        setTimeout(() => {
          master.disconnect();
        }, 100);
      } catch {
        // Ignore audio teardown errors
      }
    },
  };
}

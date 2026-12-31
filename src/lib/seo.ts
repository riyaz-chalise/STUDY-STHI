export interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalPath: string;
  noindex?: boolean;
}

const ORIGIN = 'https://studysathi.pages.dev';

const PUBLIC_META: Record<string, RouteSeoMeta> = {
  '/': {
    title: 'Study Sathi — Hint-First AI Study Platform for Nepal (Classes 1–12)',
    description:
      'Curriculum-aligned AI tutoring, mock exams, interactive science labs, and verified parent visibility for Nepali students in Classes 1–12 (CDC, BLE, SEE, NEB).',
    canonicalPath: '/',
  },
  '/features': {
    title: 'Features — Study Sathi',
    description:
      'Explore Study Sathi’s hint-first AI tutor, handwritten answer checker, study packs, mistake vault, mock exams, focus timer, and interactive labs.',
    canonicalPath: '/features',
  },
  '/study-packs': {
    title: 'Study Packs & Flashcards — Study Sathi',
    description:
      'Class-wise and chapter-wise study packs, flashcards, and spaced-repetition Mistake Vault organized for Nepal Classes 1–12.',
    canonicalPath: '/study-packs',
  },
  '/ai-tutor': {
    title: 'Hint-First AI Tutor (English & Nepali) — Study Sathi',
    description:
      'Ask homework questions in English or Nepali and receive structured step-by-step hints instead of copy-paste answers.',
    canonicalPath: '/ai-tutor',
  },
  '/mock-exams': {
    title: 'Mock Exams & Question Bank — Study Sathi',
    description:
      'Practice BLE, SEE, and NEB mock exams with timed submissions, real scoring, explanations, and saved attempt history.',
    canonicalPath: '/mock-exams',
  },
  '/labs': {
    title: 'Interactive Science & Math Labs — Study Sathi',
    description:
      'Hands-on browser simulations for Ohm’s Law, 3D geometry exploration, and chemical equation balancing for Classes 6–12.',
    canonicalPath: '/labs',
  },
  '/for-parents': {
    title: 'For Parents — Study Sathi',
    description:
      'Link your child’s account with explicit approval to review real mock scores, completed study sessions, and weak subjects.',
    canonicalPath: '/for-parents',
  },
  '/for-schools': {
    title: 'For Teachers & Schools — Study Sathi',
    description:
      'Create classes, share join codes, assign structured homework links, and manage assignments from a dedicated teacher workspace.',
    canonicalPath: '/for-schools',
  },
  '/pricing': {
    title: 'Pricing Plans (NPR) — Study Sathi',
    description:
      'Transparent proposed plans for Nepal families: Starter NPR 0, Sathi Pass NPR 299, Board Pro NPR 399, and Topper Plus NPR 499/month.',
    canonicalPath: '/pricing',
  },
  '/about': {
    title: 'About Study Sathi — Independent Nepal EdTech',
    description:
      'Learn about Study Sathi’s hint-first teaching mission, privacy commitments, and curriculum organization for Nepali families.',
    canonicalPath: '/about',
  },
  '/contact': {
    title: 'Contact & Support — Study Sathi',
    description:
      'Contact Study Sathi for technical support, billing questions, school inquiries, or data deletion requests via form or WhatsApp 9803800080.',
    canonicalPath: '/contact',
  },
  '/faq': {
    title: 'Frequently Asked Questions — Study Sathi',
    description:
      'Answers about hint-first tutoring, Nepal curricula, pricing, manual eSewa verification, privacy, and minor safety.',
    canonicalPath: '/faq',
  },
  '/privacy': {
    title: 'Privacy Policy — Study Sathi',
    description:
      'How Study Sathi protects student data, handles optional AI requests, supports parental oversight, and enables account deletion.',
    canonicalPath: '/privacy',
  },
  '/terms': {
    title: 'Terms of Service — Study Sathi',
    description:
      'Terms governing educational use, academic integrity, accounts, manual eSewa payment verification, and service availability.',
    canonicalPath: '/terms',
  },
};

function upsertMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function applyRouteSeo(pathname: string) {
  if (typeof document === 'undefined') return;

  const isPrivate =
    pathname.startsWith('/app') ||
    pathname.startsWith('/parent') ||
    pathname.startsWith('/teacher') ||
    pathname.startsWith('/admin') ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/forgot-password' ||
    pathname === '/reset-password' ||
    pathname === '/verify-email';

  const meta = PUBLIC_META[pathname];
  if (meta) {
    document.title = meta.title;
    upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
    upsertMeta('meta[property="og:url"]', 'property', 'og:url', `${ORIGIN}${meta.canonicalPath}`);
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
    upsertMeta('meta[name="robots"]', 'name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1');
    upsertCanonical(`${ORIGIN}${meta.canonicalPath}`);
    return;
  }

  if (isPrivate) {
    const segment = pathname.split('/').filter(Boolean).pop() || 'workspace';
    const pretty = segment
      .split('-')
      .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
      .join(' ');
    document.title = `${pretty} · Study Sathi`;
    upsertMeta('meta[name="robots"]', 'name', 'robots', 'noindex, nofollow');
    upsertCanonical(`${ORIGIN}${pathname}`);
    return;
  }

  document.title = 'Page Not Found · Study Sathi';
  upsertMeta('meta[name="robots"]', 'name', 'robots', 'noindex, nofollow');
}

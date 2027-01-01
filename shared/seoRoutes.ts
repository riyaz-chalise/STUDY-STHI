export interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalPath: string;
  breadcrumbName: string;
  changefreq: 'weekly' | 'monthly' | 'yearly';
  priority: string;
  ogType?: 'website' | 'article';
  includeFaqSchema?: boolean;
}

export const SEO_ORIGIN = 'https://gyanzy.pages.dev';

export const PRIVATE_ROUTE_PREFIXES = ['/api', '/app', '/parent', '/teacher', '/admin'] as const;

export const AUTH_PATHS_LIST = [
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
] as const;

export const PUBLIC_SEO_ROUTES: Record<string, RouteSeoMeta> = {
  '/': {
    title: 'Gyanzy — Hint-First AI Study Platform for Nepal (Classes 1–12)',
    description:
      'Independent AI tutoring, study packs, mock exams, interactive labs, and approval-gated parent access for students in Nepal (Classes 1–12).',
    canonicalPath: '/',
    breadcrumbName: 'Home',
    changefreq: 'weekly',
    priority: '1.0',
    ogType: 'website',
    includeFaqSchema: true,
  },
  '/features': {
    title: 'Features — Gyanzy AI Learning Platform',
    description:
      'Explore Gyanzy’s hint-first AI tutor, answer checker, study packs, mistake vault, mock exams, interactive labs, and approval-gated portals.',
    canonicalPath: '/features',
    breadcrumbName: 'Features',
    changefreq: 'monthly',
    priority: '0.9',
    ogType: 'website',
  },
  '/ai-tutor': {
    title: 'Hint-First AI Tutor (English & Nepali) — Gyanzy',
    description:
      'Ask homework questions in English or Nepali and get structured step-by-step hints and concept explanations instead of copy-paste answers.',
    canonicalPath: '/ai-tutor',
    breadcrumbName: 'AI Tutor',
    changefreq: 'monthly',
    priority: '0.9',
    ogType: 'website',
  },
  '/study-packs': {
    title: 'Study Packs & Flashcards (Classes 1–12) — Gyanzy',
    description:
      'Organized study packs, flashcards, and Mistake Vault spaced review across Nepal grade bands: Classes 1–5, 6–8 (BLE), 9–10 (SEE), and 11–12 (NEB).',
    canonicalPath: '/study-packs',
    breadcrumbName: 'Study Packs',
    changefreq: 'monthly',
    priority: '0.9',
    ogType: 'website',
  },
  '/mock-exams': {
    title: 'Mock Exams & Practice Questions — Gyanzy',
    description:
      'Practice BLE, SEE, and NEB style mock exams with timed submissions, honest scoring, explanations, and saved attempt history.',
    canonicalPath: '/mock-exams',
    breadcrumbName: 'Mock Exams',
    changefreq: 'monthly',
    priority: '0.9',
    ogType: 'website',
  },
  '/labs': {
    title: 'Interactive Science & Math Labs — Gyanzy',
    description:
      'Hands-on browser simulations for Ohm’s Law, 3D geometry exploration, and chemical equation balancing for Classes 6–12.',
    canonicalPath: '/labs',
    breadcrumbName: 'Interactive Labs',
    changefreq: 'monthly',
    priority: '0.8',
    ogType: 'website',
  },
  '/for-parents': {
    title: 'For Parents & Guardians — Gyanzy',
    description:
      'Link to your child’s account using their student-created 6-character code from Settings and review real progress only after their explicit approval.',
    canonicalPath: '/for-parents',
    breadcrumbName: 'For Parents',
    changefreq: 'monthly',
    priority: '0.8',
    ogType: 'website',
  },
  '/for-schools': {
    title: 'For Teachers & Schools — Gyanzy',
    description:
      'Create classes with join codes, draft homework assignments, and share clean practice links from Gyanzy’s dedicated teacher workspace.',
    canonicalPath: '/for-schools',
    breadcrumbName: 'For Schools',
    changefreq: 'monthly',
    priority: '0.8',
    ogType: 'website',
  },
  '/pricing': {
    title: 'Pricing Plans in NPR — Gyanzy',
    description:
      'Transparent monthly plans for Nepal families: Starter NPR 0, Gyanzy Pass NPR 299, Board Pro NPR 399, and Topper Plus NPR 499 via manual eSewa QR.',
    canonicalPath: '/pricing',
    breadcrumbName: 'Pricing',
    changefreq: 'monthly',
    priority: '0.8',
    ogType: 'website',
  },
  '/about': {
    title: 'About Gyanzy — Independent Learning Platform',
    description:
      'Learn what Gyanzy is, who it serves, its hint-first learning mission, privacy defaults, and independent status in Nepal education.',
    canonicalPath: '/about',
    breadcrumbName: 'About',
    changefreq: 'monthly',
    priority: '0.7',
    ogType: 'article',
  },
  '/faq': {
    title: 'Frequently Asked Questions — Gyanzy',
    description:
      'Direct answers on hint-first tutoring, Nepal class bands, student-created parent link codes, pricing, manual eSewa verification, and privacy.',
    canonicalPath: '/faq',
    breadcrumbName: 'FAQ',
    changefreq: 'monthly',
    priority: '0.7',
    ogType: 'website',
    includeFaqSchema: true,
  },
  '/contact': {
    title: 'Contact & Support — Gyanzy',
    description:
      'Contact Gyanzy for technical support, manual eSewa billing questions, school inquiries, or account and data removal requests.',
    canonicalPath: '/contact',
    breadcrumbName: 'Contact',
    changefreq: 'monthly',
    priority: '0.6',
    ogType: 'website',
  },
  '/privacy': {
    title: 'Privacy Policy — Gyanzy',
    description:
      'How Gyanzy minimizes student data, handles server-side AI requests, supports approval-gated parent access, and enables account deletion.',
    canonicalPath: '/privacy',
    breadcrumbName: 'Privacy Policy',
    changefreq: 'yearly',
    priority: '0.4',
    ogType: 'article',
  },
  '/terms': {
    title: 'Terms of Service — Gyanzy',
    description:
      'Terms governing educational use, academic honesty, accounts, manual eSewa payment verification, and platform availability.',
    canonicalPath: '/terms',
    breadcrumbName: 'Terms of Service',
    changefreq: 'yearly',
    priority: '0.4',
    ogType: 'article',
  },
};

export const SHARED_FAQ_ITEMS: { question: string; answer: string }[] = [
  {
    question: 'How does hint-first tutoring stop homework copying?',
    answer:
      'Instead of printing the final answer immediately, Gyanzy breaks the problem into the relevant formula or rule, reveals step-by-step hints in English or Nepali, and prompts the student to think before checking the worked solution.',
  },
  {
    question: 'Which Nepal school classes and exams are supported?',
    answer:
      'Content is organized into four grade bands: Classes 1–5 (Primary foundations), Classes 6–8 (BLE preparation), Classes 9–10 (SEE preparation), and Classes 11–12 (NEB preparation). Gyanzy is independent and not officially affiliated with CDC, NEB, or the Government of Nepal.',
  },
  {
    question: 'How does the Parent Portal keep student data private?',
    answer:
      'Parents cannot search or view arbitrary student accounts. A student generates a 6-character parent link code inside Settings, the parent submits a link request with that code, and Firestore security rules block read access until the student explicitly approves the link.',
  },
  {
    question: 'Can Gyanzy block YouTube or TikTok on my child’s phone?',
    answer:
      'No. Web browsers cannot remotely lock or block other applications on Android or iOS devices. The web app provides a Focus Timer and session logger; device-level app blocking would require a separate native Android application.',
  },
  {
    question: 'How do paid subscriptions and payments work right now?',
    answer:
      'Paid plans use manual eSewa QR verification. Starter is NPR 0, Gyanzy Pass is NPR 299/month, Board Pro is NPR 399/month, and Topper Plus is NPR 499/month. Khalti and ConnectIPS automated checkout are not yet live.',
  },
  {
    question: 'How do I delete my account or student data?',
    answer:
      'Signed-in users can permanently delete their Firebase account and profile from Settings inside the app, clear local browser data anytime, or submit a data removal request via the Contact page.',
  },
];

export function isPrivateOrAuthPath(pathname: string): boolean {
  const clean = (pathname || '/').split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  const lower = clean.toLowerCase();
  if ((AUTH_PATHS_LIST as readonly string[]).includes(lower)) return true;
  return PRIVATE_ROUTE_PREFIXES.some((prefix) => lower === prefix || lower.startsWith(`${prefix}/`));
}

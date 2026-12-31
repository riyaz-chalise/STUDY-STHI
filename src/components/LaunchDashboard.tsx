import { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cloud,
  CloudOff,
  Database,
  Globe2,
  Handshake,
  Headphones,
  Languages,
  LogIn,
  LogOut,
  Megaphone,
  RefreshCw,
  Rocket,
  Search,
  Server,
  ShieldCheck,
} from 'lucide-react';
import { BrandFoundationBook } from './BrandFoundationBook';
import { SearchPwaHub } from './SearchPwaHub';

interface LaunchPhase {
  id: string;
  phase: string;
  title: string;
  status: 'Completed' | 'Ready to Provision' | 'Planned';
  percent: number;
  summary: string;
  deliverables: { label: string; done: boolean }[];
}

interface HealthRoute {
  path: string;
  model: string;
  role: string;
}

const LAUNCH_PHASES: LaunchPhase[] = [
  {
    id: 'p1',
    phase: 'Phase 1',
    title: 'Design System & Student Studio',
    status: 'Completed',
    percent: 100,
    summary: 'Day Studio (#F8F9FA) & Midnight Owl (#0B1021) themes, floating dark pill navbar, kinetic hero typography, 5 custom felt Study Buddies, scroll-triggered manifesto, and 4-column Bento grid.',
    deliverables: [
      { label: 'Dual theme (Day Mode & Night Owl) with Tailwind v4', done: true },
      { label: '5 custom tactile 3D/felt Study Buddy mascots', done: true },
      { label: 'Kinetic hero prompt bar with quick-tap actions', done: true },
    ],
  },
  {
    id: 'p2',
    phase: 'Phase 2',
    title: 'Age-Adaptive Learning & Study Packs',
    status: 'Completed',
    percent: 100,
    summary: 'Primary voice flashcards & visual puzzles (1–5), timed BLE/SEE/NEB mocks, 3D Flip Flashcards, Mistake Vault 60-sec mastery sprint, and searchable Sure-Shot Exam Bank.',
    deliverables: [
      { label: '3D flip flashcards + automatic Mistake Vault', done: true },
      { label: 'Sure-Shot Exam Bank with mark weights & hints', done: true },
      { label: 'Read-aloud Nepali/English cards for Classes 1–5', done: true },
    ],
  },
  {
    id: 'p3',
    phase: 'Phase 3',
    title: 'Interactive Labs & Engagement Loop',
    status: 'Completed',
    percent: 100,
    summary: 'Ohm’s Law animated circuit lab, rotatable 3D geometry cube, chemical equation balancer, live Focus Session Timer synced to Parent Pulse, and Sunday Live Mock League.',
    deliverables: [
      { label: 'Ohm’s Law, 3D Geometry & Chemistry labs', done: true },
      { label: 'Live Focus Timer syncing Study Pulse to parent view', done: true },
      { label: 'District-filtered Sunday Live Mock League', done: true },
    ],
  },
  {
    id: 'p4',
    phase: 'Phase 4',
    title: 'Parent Command Center & Monetization',
    status: 'Completed',
    percent: 100,
    summary: 'PIN-protected parent view (default 2082), live Study Pulse, Evening Focus Lock (7–9 PM), CDC Chapter Mastery Heatmap, Tuition ROI tracker, Family Reward Jar, printable Friday WhatsApp report, and 30-Day Free + NPR 299/399/499 pricing.',
    deliverables: [
      { label: 'PIN lock, Focus Lock & Green/Yellow/Red Heatmap', done: true },
      { label: 'Tuition ROI, Reward Jar & printable report card', done: true },
      { label: '30-Day Free + Sathi 299 / Board Pro 399 / Topper 499', done: true },
    ],
  },
  {
    id: 'p5',
    phase: 'Phase 5',
    title: 'Server-Side Gemini AI APIs',
    status: 'Completed',
    percent: 100,
    summary: 'Five live Express API endpoints using @google/genai Interactions API: Hint-First Homework Helper, Handwritten Sheet Grader, Custom Quiz Generator, Nepanglish Dual-Speaker Audio Podcast TTS, and 30-Day BS Exam Planner.',
    deliverables: [
      { label: 'Hint-first multimodal homework & sheet grading APIs', done: true },
      { label: 'Dual-speaker Nepanglish TTS podcast generation', done: true },
      { label: 'Persistent local AI Study History drawer', done: true },
    ],
  },
  {
    id: 'p6',
    phase: 'Phase 6',
    title: 'School Partner Portal & Offline Readiness',
    status: 'Completed',
    percent: 100,
    summary: 'Teacher mini-portal for 10-minute homework links and class-wide weak-spot radar, BS exam countdown calendar, and Offline Bus / Load-Shedding cache toggle.',
    deliverables: [
      { label: 'Teacher homework link builder & weak-spot radar', done: true },
      { label: 'Bikram Sambat (BS) exam date countdown sync', done: true },
      { label: 'Offline local cache mode for data drops', done: true },
    ],
  },
  {
    id: 'p7',
    phase: 'Phase 7',
    title: 'Live Cloud Database & Auth Sync',
    status: 'Completed',
    percent: 100,
    summary: 'Firestore database provisioned with deployed owner-only security rules and Google Sign-In cloud sync across devices. External WhatsApp & eSewa webhooks can be plugged in when going live with merchant keys.',
    deliverables: [
      { label: 'Firestore database provisioned & rules deployed', done: true },
      { label: 'Google Sign-In & cross-device profile cloud sync', done: true },
      { label: 'Parent PIN, Focus Lock & XP persisted securely', done: true },
    ],
  },
];

const GLOBAL_PLAYBOOK_PILLARS = [
  {
    id: 'partnerships',
    title: 'Global Partnerships',
    horizon: 'Q1–Q4',
    icon: Handshake,
    objective: 'Build distribution flywheels through trusted schools, payment rails, and diaspora communities.',
    actions: [
      'Onboard private school networks & tuition centers with the free Homework Link Portal',
      'Co-market with eSewa, Khalti, ConnectIPS, and telecom youth data bundles (zero-rated quizzes)',
      'Partner with Nepali diaspora associations in Australia, UK, US, UAE, and Japan for family gifting',
    ],
    kpi: 'Target: 50+ partner schools & 3 payment/telco alliances in Year 1',
  },
  {
    id: 'pr',
    title: 'International PR',
    horizon: 'Launch–Q3',
    icon: Megaphone,
    objective: 'Position Study Sathi as South Asia’s model for parent-approved, anti-cheating AI tutoring.',
    actions: [
      'Lead press narrative: “Hint-First AI That Proves Studying via Friday WhatsApp Reports”',
      'Publish quarterly anonymized exam-readiness reports across Nepal districts (SEE / NEB insights)',
      'Pitch EdTech Asia, TechCrunch, Rest of World, and Nepali national media around board-exam season',
    ],
    kpi: 'Target: 15+ earned media features & 100k organic parent impressions at launch',
  },
  {
    id: 'research',
    title: 'Market Research',
    horizon: 'Continuous',
    icon: Search,
    objective: 'Validate willingness-to-pay, retention drivers, and next-market curriculum fit.',
    actions: [
      'Run 30-day cohort tracking on Day-6 trial-to-paid conversion across urban vs. semi-urban families',
      'Interview parents on monthly tuition displacement (NPR 299–499 vs. home tutors)',
      'Benchmark comparable board-exam markets: India (CBSE/State), Bangladesh (NCTB), Bhutan & diaspora',
    ],
    kpi: 'Target: >40% weekly active retention & >12% trial-to-paid conversion',
  },
  {
    id: 'localization',
    title: 'Localization Strategy',
    horizon: 'Q1–Q4',
    icon: Languages,
    objective: 'Deliver native-feeling cultural, linguistic, and calendar relevance in every region.',
    actions: [
      'Deepen English / Devanagari Nepali / Nepanglish audio podcasts and BS calendar exam syncing',
      'Localize pricing psychology (PPP tiers, sibling bundles, local wallets) and regional exam rubrics',
      'Prepare i18n resource catalogs so Maithili, Bhojpuri, Hindi, Bengali, and English ship cleanly',
    ],
    kpi: 'Target: 100% syllabus alignment & localized payment checkout per country',
  },
  {
    id: 'support',
    title: 'Global Customer Support',
    horizon: 'Launch–Q4',
    icon: Headphones,
    objective: 'Deliver fast, reassuring parent-first support across WhatsApp, Viber, and time zones.',
    actions: [
      'Launch bilingual WhatsApp/Viber helpdesk with <2-hour peak response during evening study lock hours',
      'Maintain self-serve parent guides covering PIN reset, Focus Lock setup, and billing receipts',
      'Scale follow-the-sun shifts (NPT core + diaspora coverage) with clear escalation SLAs',
    ],
    kpi: 'Target: CSAT >92% & first-response under 15 minutes during exam weeks',
  },
  {
    id: 'scalability',
    title: 'Scalability Strategy',
    horizon: 'Q2–Year 2',
    icon: Server,
    objective: 'Stay fast, cost-efficient, and reliable through 100k+ concurrent Sunday Mock League surges.',
    actions: [
      'Stateless Cloud Run autoscaling with structured Gemini JSON caching for repeated textbook prompts',
      'Multi-region CDN caching + offline-first quiz packs to handle low-bandwidth/rural connectivity',
      'Firestore subcollection sharding, quota alerts, automated backups, and strict security rule audits',
    ],
    kpi: 'Target: 99.9% uptime & sub-300ms API latency at 50k concurrent students',
  },
];

const LAUNCH_WAVES = [
  {
    wave: 'Wave 1 · Days 1–30',
    title: 'Nepal Core Launch & Proof',
    focus: 'Ship live via Publish, onboard first 10 Kathmandu/Pokhara/Nuwakot schools, activate Day-6 WhatsApp parent proof loops, and track SEE/BLE mock completion.',
    milestone: '1,000 active families · 10 partner schools',
  },
  {
    wave: 'Wave 2 · Months 2–6',
    title: 'National Scale & Merchant Rails',
    focus: 'Integrate live eSewa/Khalti/ConnectIPS merchant webhooks, automated WhatsApp Business API reports, telco data bundles, and national Sunday Live Mock League prizes.',
    milestone: '10,000 active families · 3 telco/wallet partners',
  },
  {
    wave: 'Wave 3 · Months 7–12+',
    title: 'Diaspora & Regional Expansion',
    focus: 'Roll out family gifting for Nepali diaspora (AU/UK/US/UAE), localize i18n packs for South Asian boards, and scale Cloud Run & Firestore quota tiers globally.',
    milestone: '50,000+ families · Multi-region readiness',
  },
];

interface CloudUserSummary {
  displayName: string | null;
  email: string | null;
}

interface LaunchDashboardProps {
  xp: number;
  mistakeCount: number;
  masteredCardsCount: number;
  practicedSureShotCount: number;
  offlineEnabled: boolean;
  onJumpSection: (id: string) => void;
  cloudUser: CloudUserSummary | null;
  cloudStatus: 'local' | 'syncing' | 'synced' | 'error';
  cloudMessage: string | null;
  lastSyncedLabel: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onManualSync: () => void;
  onOpenAdmin?: () => void;
}

export function LaunchDashboard({
  xp,
  mistakeCount,
  masteredCardsCount,
  practicedSureShotCount,
  offlineEnabled,
  onJumpSection,
  cloudUser,
  cloudStatus,
  cloudMessage,
  lastSyncedLabel,
  onSignIn,
  onSignOut,
  onManualSync,
  onOpenAdmin,
}: LaunchDashboardProps) {
  const [selectedPhaseId, setSelectedPhaseId] = useState<string>('all');
  const [healthLoading, setHealthLoading] = useState(false);
  const [healthData, setHealthData] = useState<{
    ok: boolean;
    aiConfigured: boolean;
    aiPool?: {
      totalKeys: number;
      healthyKeys: number;
      cooldownKeys: number;
      totalRequests: number;
      totalFailovers: number;
      autoFailoverEnabled: boolean;
    };
    routes: HealthRoute[];
  } | null>(null);

  // Interactive Nepal MRR Revenue Simulator for Launch Planning
  const [sathiFamilies, setSathiFamilies] = useState(120);
  const [boardProFamilies, setBoardProFamilies] = useState(180);
  const [topperFamilies, setTopperFamilies] = useState(60);

  const monthlyMrr = sathiFamilies * 299 + boardProFamilies * 399 + topperFamilies * 499;
  const annualArr = monthlyMrr * 12;

  const checkHealth = async () => {
    setHealthLoading(true);
    try {
      const resp = await fetch('/api/health');
      const data = await resp.json();
      if (resp.ok) setHealthData(data);
    } catch {
      setHealthData(null);
    } finally {
      setHealthLoading(false);
    }
  };

  useEffect(() => {
    void checkHealth();
  }, []);

  const overallPercent = Math.round(
    LAUNCH_PHASES.reduce((sum, p) => sum + p.percent, 0) / LAUNCH_PHASES.length,
  );

  const visiblePhases =
    selectedPhaseId === 'all'
      ? LAUNCH_PHASES
      : LAUNCH_PHASES.filter((p) => p.id === selectedPhaseId);

  return (
    <section
      id="roadmap"
      className="py-14 sm:py-20 px-4 sm:px-6 border-t border-slate-200/80 dark:border-white/10"
    >
      <div className="max-w-[1200px] mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] mb-2">
              <Rocket className="w-4 h-4" />
              Study Sathi Launch Command Dashboard
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-[#111827] dark:text-white [text-wrap:balance]">
              Phase 1 to Phase 7 Build &amp; Launch Console
            </h2>
            <p className="text-sm text-[#4B5563] dark:text-slate-300 mt-1.5 max-w-2xl">
              Track every product phase, inspect live server-side Gemini API endpoints, review real local study state, and model Nepal launch revenue across your NPR 299 / 399 / 499 tiers.
            </p>
          </div>

          <div className="flex items-center gap-4 font-mono tabular-nums text-xs">
            <div className="rounded-2xl bg-[#11141C] dark:bg-[#131A33] text-white px-4 py-3 border border-white/10">
              <div className="text-[11px] text-slate-400">Overall Launch Progress</div>
              <div className="text-2xl font-bold text-[#10B981]">{overallPercent}%</div>
            </div>
          </div>
        </div>

        {/* Live Telemetry & Product State Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4">
            <div className="text-xs text-[#6B7280] dark:text-slate-400">Phases Completed</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#111827] dark:text-white">
              7 / 7
            </div>
            <div className="text-[11px] text-[#059669] dark:text-[#10B981]">Cloud DB &amp; Auth connected</div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4">
            <div className="text-xs text-[#6B7280] dark:text-slate-400">AI API Endpoints</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#2563EB] dark:text-[#FBBF24]">
              {healthData ? `${healthData.routes.length} Live` : '5 Configured'}
            </div>
            <div className="text-[11px] text-[#4B5563] dark:text-slate-300 tabular-nums">
              {healthData?.aiConfigured
                ? `${healthData.aiPool?.healthyKeys ?? 1}/${healthData.aiPool?.totalKeys ?? 1} key${(healthData.aiPool?.totalKeys ?? 1) === 1 ? '' : 's'} ready · Auto-failover`
                : 'Add key in Settings > Secrets'}
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4">
            <div className="text-xs text-[#6B7280] dark:text-slate-400">Student Progress Saved</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#111827] dark:text-white">
              {xp.toLocaleString()} XP
            </div>
            <div className="text-[11px] text-[#4B5563] dark:text-slate-300 tabular-nums">
              {masteredCardsCount} cards · {practicedSureShotCount} sure-shots · {mistakeCount} vault
            </div>
          </div>
          <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4">
            <div className="text-xs text-[#6B7280] dark:text-slate-400">Cloud Sync Status</div>
            <div className="mt-1 font-display text-2xl font-bold text-[#111827] dark:text-white">
              {cloudStatus === 'synced'
                ? 'Synced'
                : cloudStatus === 'syncing'
                  ? 'Syncing'
                  : cloudStatus === 'error'
                    ? 'Attention'
                    : 'Local'}
            </div>
            <div className="text-[11px] text-[#4B5563] dark:text-slate-300">
              {cloudUser
                ? lastSyncedLabel || `Signed in as ${cloudUser.displayName || 'Family'}`
                : offlineEnabled
                  ? 'Offline cache active'
                  : 'Sign in below to sync'}
            </div>
          </div>
        </div>

        {/* Phase Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedPhaseId('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer border ${
              selectedPhaseId === 'all'
                ? 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] border-transparent'
                : 'border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#4B5563] dark:text-slate-300'
            }`}
          >
            All Phases (1–7)
          </button>
          {LAUNCH_PHASES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedPhaseId(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border whitespace-nowrap ${
                selectedPhaseId === p.id
                  ? 'bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] border-transparent'
                  : 'border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#4B5563] dark:text-slate-300'
              }`}
            >
              {p.phase}
            </button>
          ))}
        </div>

        {/* Phase Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {visiblePhases.map((p) => {
            const isComplete = p.status === 'Completed';
            return (
              <div
                key={p.id}
                className={`rounded-3xl p-5 border flex flex-col justify-between gap-4 ${
                  isComplete
                    ? 'bg-white dark:bg-[#131A33] border-slate-200 dark:border-white/10'
                    : 'bg-[#FFF8EB] dark:bg-[#241E14] border-[#F5E1B8] dark:border-[#FBBF24]/35'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-[#2563EB] dark:text-[#FBBF24]">
                      {p.phase}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#059669] dark:text-[#10B981]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {p.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                      {p.title}
                    </h3>
                    <p className="text-xs text-[#4B5563] dark:text-slate-300 mt-1 leading-relaxed">
                      {p.summary}
                    </p>
                  </div>

                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#059669] dark:bg-[#10B981]"
                      style={{ width: `${p.percent}%` }}
                    />
                  </div>

                  <ul className="space-y-1.5 text-xs text-[#374151] dark:text-slate-200">
                    {p.deliverables.map((d) => (
                      <li key={d.label} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#059669] dark:text-[#10B981]" />
                        <span>{d.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-white/10 flex justify-between items-center text-xs">
                  <span className="font-mono tabular-nums text-[#6B7280] dark:text-slate-400">
                    {p.percent}% ready
                  </span>
                  {p.id === 'p1' && (
                    <button type="button" onClick={() => onJumpSection('studio')} className="font-semibold text-[#2563EB] dark:text-[#FBBF24] cursor-pointer">Open Studio →</button>
                  )}
                  {p.id === 'p2' && (
                    <button type="button" onClick={() => onJumpSection('packs')} className="font-semibold text-[#2563EB] dark:text-[#FBBF24] cursor-pointer">Open Packs →</button>
                  )}
                  {p.id === 'p3' && (
                    <button type="button" onClick={() => onJumpSection('explorers')} className="font-semibold text-[#2563EB] dark:text-[#FBBF24] cursor-pointer">Open 3D Labs →</button>
                  )}
                  {p.id === 'p4' && (
                    <button type="button" onClick={() => onJumpSection('parent')} className="font-semibold text-[#2563EB] dark:text-[#FBBF24] cursor-pointer">Open Parent →</button>
                  )}
                  {p.id === 'p5' && (
                    <button type="button" onClick={() => onJumpSection('tutor')} className="font-semibold text-[#2563EB] dark:text-[#FBBF24] cursor-pointer">Open AI Tutor →</button>
                  )}
                  {p.id === 'p6' && (
                    <button type="button" onClick={() => onJumpSection('league')} className="font-semibold text-[#2563EB] dark:text-[#FBBF24] cursor-pointer">Open League →</button>
                  )}
                  {p.id === 'p7' && (
                    <a href="#cloud-sync-panel" className="inline-flex items-center gap-1 font-semibold text-[#059669] dark:text-[#10B981]">
                      <Database className="w-3.5 h-3.5" /> Live Sync ↓
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Phase 7 Live Cloud Sync Bar */}
        <div
          id="cloud-sync-panel"
          className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
        >
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#059669] dark:text-[#10B981]">
              {cloudUser ? <Cloud className="w-4 h-4" /> : <CloudOff className="w-4 h-4 text-[#6B7280] dark:text-slate-400" />}
              Phase 7 · Firestore Cloud Sync &amp; Family Login
            </div>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#111827] dark:text-white">
              {cloudUser
                ? `Connected: ${cloudUser.displayName || cloudUser.email || 'Study Sathi Family'}`
                : 'Sign in with Google or Email to sync across phones'}
            </h3>
            <p className="text-xs text-[#4B5563] dark:text-slate-300 max-w-2xl">
              {cloudMessage
                ? cloudMessage
                : cloudUser
                  ? `XP, streaks, coins, Focus Lock schedule, parent PIN, and reward goal save automatically to Firestore${lastSyncedLabel ? ` (${lastSyncedLabel})` : ''}.`
                  : '30-day free trial works immediately with nothing required. Sign in anytime with Google or Email to back up progress privately in Cloud Firestore.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {cloudUser ? (
              <>
                <button
                  type="button"
                  onClick={onManualSync}
                  disabled={cloudStatus === 'syncing'}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${cloudStatus === 'syncing' ? 'animate-spin' : ''}`} />
                  {cloudStatus === 'syncing' ? 'Syncing…' : 'Sync Now'}
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-[#374151] dark:text-slate-200 text-xs font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer hover:opacity-90"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In / Create Account
              </button>
            )}
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1021] text-[#374151] dark:text-slate-200 text-xs font-semibold cursor-pointer hover:border-[#059669] dark:hover:border-[#10B981]"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
                Admin Panel
              </button>
            )}
          </div>
        </div>

        {/* Bottom Split: Live Phase 5 AI API Matrix + Nepal Revenue Launch Calculator */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Live AI API Routes */}
          <div className="lg:col-span-7 rounded-3xl bg-[#11141C] dark:bg-[#0D1328] text-white border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#10B981]">
                  <Activity className="w-4 h-4" /> Phase 5 · Server-Side AI Endpoints
                </div>
                <h3 className="font-display text-xl font-bold mt-1">
                  Live Gemini Integration Status
                </h3>
              </div>
              <button
                type="button"
                onClick={() => void checkHealth()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${healthLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400">
                    <th className="py-2 pr-3 font-medium">Endpoint</th>
                    <th className="py-2 px-3 font-medium">Model</th>
                    <th className="py-2 pl-3 font-medium">Capability</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(healthData?.routes ?? [
                    { path: '/api/study/ask', model: 'gemini-helium', role: 'Hint-First Homework Helper' },
                    { path: '/api/study/grade-answer', model: 'gemini-helium', role: 'Handwritten Answer Sheet Checker' },
                    { path: '/api/study/generate-quiz', model: 'gemini-helium', role: 'Custom Chapter Mock Generator' },
                    { path: '/api/study/podcast', model: 'gemini-3.8-flash-tts', role: 'Nepanglish 2-Host Audio Podcast' },
                    { path: '/api/study/exam-plan', model: 'gemini-helium', role: '30-Day BS Exam Crash Planner' },
                  ]).map((r) => (
                    <tr key={r.path}>
                      <td className="py-2.5 pr-3 font-mono text-[#38BDF8] whitespace-nowrap">{r.path}</td>
                      <td className="py-2.5 px-3 font-mono text-[#FBBF24] whitespace-nowrap">{r.model}</td>
                      <td className="py-2.5 pl-3 text-slate-200">{r.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#10B981] shrink-0" />
                {healthData?.aiPool
                  ? `Auto-failover pool: ${healthData.aiPool.healthyKeys}/${healthData.aiPool.totalKeys} healthy · ${healthData.aiPool.cooldownKeys} cooling · ${healthData.aiPool.totalFailovers} rotations`
                  : 'All Gemini calls run securely server-side with automatic multi-key failover.'}
              </span>
              <a
                href="https://wa.me/9779803800080?text=Hi%20Study%20Sathi%20Support"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#10B981] hover:underline whitespace-nowrap"
              >
                Support: WhatsApp 9803800080
              </a>
            </div>
          </div>

          {/* Nepal Launch Revenue Simulator */}
          <div className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white">
                  Nepal Launch Revenue Simulator
                </h3>
                <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
                  Estimate monthly recurring revenue (MRR) from paying families across your three paid tiers.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between text-xs font-medium text-[#111827] dark:text-white mb-1">
                    <label htmlFor="sathi-slider">Sathi Pass (NPR 299)</label>
                    <span className="font-mono tabular-nums">{sathiFamilies} families</span>
                  </div>
                  <input id="sathi-slider" type="range" min={0} max={1000} step={10} value={sathiFamilies} onChange={(e) => setSathiFamilies(Number(e.target.value))} className="w-full accent-[#2563EB]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-medium text-[#111827] dark:text-white mb-1">
                    <label htmlFor="board-slider">Board Pro (NPR 399)</label>
                    <span className="font-mono tabular-nums">{boardProFamilies} families</span>
                  </div>
                  <input id="board-slider" type="range" min={0} max={1000} step={10} value={boardProFamilies} onChange={(e) => setBoardProFamilies(Number(e.target.value))} className="w-full accent-[#2563EB] dark:accent-[#FBBF24]" />
                </div>
                <div>
                  <div className="flex justify-between text-xs font-medium text-[#111827] dark:text-white mb-1">
                    <label htmlFor="topper-slider">Topper Plus (NPR 499)</label>
                    <span className="font-mono tabular-nums">{topperFamilies} families</span>
                  </div>
                  <input id="topper-slider" type="range" min={0} max={1000} step={10} value={topperFamilies} onChange={(e) => setTopperFamilies(Number(e.target.value))} className="w-full accent-[#059669] dark:accent-[#10B981]" />
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-4 grid grid-cols-2 gap-4 font-mono tabular-nums">
              <div>
                <div className="text-[11px] text-[#6B7280] dark:text-slate-400">Monthly Revenue</div>
                <div className="text-xl font-bold text-[#2563EB] dark:text-[#FBBF24]">
                  NPR {monthlyMrr.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#6B7280] dark:text-slate-400">Annual Run Rate</div>
                <div className="text-xl font-bold text-[#059669] dark:text-[#10B981]">
                  NPR {(annualArr / 100000).toFixed(1)}L
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Ready to Launch Global Expansion Playbook */}
        <div
          id="global-playbook"
          className="pt-8 border-t border-slate-200/80 dark:border-white/10 space-y-6"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669] dark:text-[#10B981] mb-2">
                <Globe2 className="w-4 h-4" />
                Ready to Launch · Global Go-To-Market Playbook
              </div>
              <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111827] dark:text-white [text-wrap:balance]">
                Professional Launch Roadmap &amp; 6 Global Growth Pillars
              </h3>
              <p className="text-sm text-[#4B5563] dark:text-slate-300 mt-1.5 max-w-2xl">
                Product engineering is 7/7 phases complete. Execute this phased launch and international expansion strategy to grow from Nepal’s top family study studio into a scalable regional EdTech platform.
              </p>
            </div>
            <div className="rounded-2xl bg-[#ECFDF5] dark:bg-[#064E3B]/40 border border-[#A7F3D0] dark:border-[#10B981]/30 px-4 py-2.5 text-xs font-semibold text-[#047857] dark:text-[#6EE7B7] shrink-0">
              Launch Status: Ready to Publish
            </div>
          </div>

          {/* 3-Wave Launch Roadmap */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {LAUNCH_WAVES.map((item) => (
              <div
                key={item.wave}
                className="rounded-3xl bg-[#11141C] dark:bg-[#0D1328] text-white border border-white/10 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="font-mono text-[11px] font-semibold text-[#FBBF24]">
                    {item.wave}
                  </div>
                  <h4 className="font-display text-lg font-bold">{item.title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.focus}</p>
                </div>
                <div className="pt-3 border-t border-white/10 text-xs font-mono text-[#10B981]">
                  {item.milestone}
                </div>
              </div>
            ))}
          </div>

          {/* 6 Professional Global Strategy Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
            {GLOBAL_PLAYBOOK_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.id}
                  className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-semibold text-[#2563EB] dark:text-[#FBBF24]">
                        <Icon className="w-4 h-4 shrink-0" />
                        {pillar.title}
                      </span>
                      <span className="font-mono text-[11px] text-[#6B7280] dark:text-slate-400">
                        {pillar.horizon}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#111827] dark:text-white leading-relaxed">
                      {pillar.objective}
                    </p>
                    <ul className="space-y-1.5 text-xs text-[#4B5563] dark:text-slate-300">
                      {pillar.actions.map((action) => (
                        <li key={action} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#059669] dark:text-[#10B981]" />
                          <span>{action}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 dark:border-white/10 text-[11px] font-mono text-[#374151] dark:text-slate-300">
                    {pillar.kpi}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <BrandFoundationBook />

        <SearchPwaHub />
      </div>
    </section>
  );
}

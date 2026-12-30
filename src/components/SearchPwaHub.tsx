import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Gauge,
  Globe,
  SearchCheck,
  Sparkles,
} from 'lucide-react';

type VisibilityCategory = 'all' | 'perf' | 'seo' | 'ai' | 'indexing';

interface VisibilityItem {
  id: string;
  category: Exclude<VisibilityCategory, 'all'>;
  title: string;
  status: string;
  detail: string;
}

const STORAGE_KEY = 'study-sahi-seo-pwa-checklist-v1';

const VISIBILITY_ITEMS: VisibilityItem[] = [
  // Core Web Vitals, Mobile, PWA & Maintenance
  { id: 'cwv', category: 'perf', title: 'Core Web Vitals', status: 'Optimized', detail: 'Preconnected Google Fonts, lean Vite bundle, zero layout shift on mascot containers, and GPU-safe transitions (LCP/INP/CLS).' },
  { id: 'mobile', category: 'perf', title: 'Mobile Optimization', status: 'Live', detail: 'Responsive grids from 360px phones to wide desktops, thumb-friendly buttons, safe viewport meta, and clean Night Owl contrast.' },
  { id: 'pwa', category: 'perf', title: 'PWA Development', status: 'Installed', detail: 'vite-plugin-pwa manifest, Workbox runtime font caching, 192/512/maskable PNG icons, iOS apple-touch-icon, Install button & Offline banner.' },
  { id: 'maint', category: 'perf', title: 'Website Maintenance', status: 'Ready', detail: 'Automated /api/health endpoint, Firestore rules check, local fallback resilience, and clean TypeScript lint/build gates.' },

  // Classic & Technical Search SEO
  { id: 'seo', category: 'seo', title: 'SEO', status: 'Live', detail: 'Branded title, compelling 155-char description, clean semantic headings, and clear Nepal CDC/BLE/SEE/NEB keyword alignment.' },
  { id: 'tech-seo', category: 'seo', title: 'Technical SEO', status: 'Live', detail: 'robots.txt, sitemap.xml, clean UTF-8 HTML, canonical/OG dynamic hooks, and fast Vite static compression.' },
  { id: 'on-page', category: 'seo', title: 'On-Page SEO', status: 'Live', detail: 'Strong H1 hierarchy, descriptive section anchors (#tutor, #packs, #explorers, #mocks, #parent), and clear internal links.' },
  { id: 'off-page', category: 'seo', title: 'Off-Page SEO', status: 'Planned', detail: 'Backlink engine via partner schools, teacher homework share links, scholarship drives, and national exam press reports.' },
  { id: 'local-seo', category: 'seo', title: 'Local SEO', status: 'Ready', detail: 'District-targeted landing signals (Kathmandu, Pokhara, Nuwakot, Lalitpur, Chitwan, Biratnagar) and BS exam date relevance.' },
  { id: 'intl-seo', category: 'seo', title: 'International SEO', status: 'Ready', detail: 'hreflang en/ne/x-default signals and og:locale alternates prepared for Nepal and global diaspora households.' },
  { id: 'semantic', category: 'seo', title: 'Semantic SEO', status: 'Live', detail: 'Clear topic clusters spanning Classes 1–12, algebra, physics, chemistry, English, Nepali, study locks, and parent proof.' },
  { id: 'prog-seo', category: 'seo', title: 'Programmatic SEO', status: 'Roadmap', detail: 'Template-ready chapter hubs (e.g., /see/trigonometry, /ble/algebra) generated from structured curriculum metadata.' },
  { id: 'img-seo', category: 'seo', title: 'Image SEO', status: 'Live', detail: 'Descriptive alt text on all 5 mascots and backdrop imagery, explicit aspect sizing, and clean root-relative bundled assets.' },
  { id: 'video-seo', category: 'seo', title: 'Video SEO', status: 'Roadmap', detail: 'Short vertical lesson clips paired with transcripts, VideoObject schema, and chapter timestamps for Google Video results.' },
  { id: 'yt-seo', category: 'seo', title: 'YouTube SEO', status: 'Roadmap', detail: '“Aarav Dai & Prakriti Didi” 3-minute Nepanglish revision Shorts linking back to free interactive chapter quizzes.' },
  { id: 'aso', category: 'seo', title: 'ASO', status: 'Roadmap', detail: 'Play Store / App Store listing assets via TWA wrapper: concise title, localized EN/NE screenshots, and parent-safety reviews.' },

  // AI Search & Answer Engine Visibility
  { id: 'aeo', category: 'ai', title: 'AEO', status: 'Live', detail: 'Direct question-and-answer FAQPage JSON-LD schema covering cost, Focus Lock, CDC/NEB alignment, and Friday WhatsApp reports.' },
  { id: 'geo', category: 'ai', title: 'GEO', status: 'Live', detail: 'Published /llms.txt structured facts so generative search engines summarize Study Sathi pricing, features, and mission accurately.' },
  { id: 'aio', category: 'ai', title: 'AIO', status: 'Live', detail: 'Concise factual summaries, comparison tables (NPR 299–499 vs. home tuition), and explicit curriculum citations for AI Overviews.' },
  { id: 'llmo', category: 'ai', title: 'LLMO', status: 'Live', detail: 'Explicit crawler permissions in robots.txt for OAI-SearchBot, GPTBot, ClaudeBot, PerplexityBot, and Google-Extended.' },
  { id: 'voice', category: 'ai', title: 'Voice Search Optimization', status: 'Ready', detail: 'Natural spoken-style FAQ phrasing (“What is the best study app for SEE in Nepal?”) aligned with mobile voice queries.' },
  { id: 'ai-vis', category: 'ai', title: 'AI Search Visibility', status: 'Live', detail: 'Consistent brand wording across HTML meta, JSON-LD @graph, /llms.txt, and visible hero/footer copy.' },
  { id: 'ai-cite', category: 'ai', title: 'AI Citation Optimization', status: 'Live', detail: 'Clear quotable numbers: 30-day free trial, NPR 299/399/499 tiers, 50% sibling off, Classes 1–12, 7–9 PM Focus Lock.' },

  // Entities, Schema & Indexing
  { id: 'entity', category: 'indexing', title: 'Entity SEO', status: 'Live', detail: 'Explicit Organization + SoftwareApplication entity binding “Study Sathi” to Nepal CDC/BLE/SEE/NEB education.' },
  { id: 'kg', category: 'indexing', title: 'Knowledge Graph Optimization', status: 'Ready', detail: 'Consistent @id URIs, official name, category, audience, and regional availability inside Schema.org @graph.' },
  { id: 'schema', category: 'indexing', title: 'Schema Markup', status: 'Live', detail: 'Valid JSON-LD Organization, WebSite, WebApplication, Offer catalog, and FAQPage embedded in index.html.' },
  { id: 'structured', category: 'indexing', title: 'Structured Data', status: 'Live', detail: 'Machine-readable prices in NPR, bilingual inLanguage [en, ne], and EducationalApplication metadata.' },
  { id: 'google-idx', category: 'indexing', title: 'Google Indexing', status: 'Ready', detail: 'robots.txt + sitemap.xml + index, follow directives ready for immediate Google Search Console submission.' },
  { id: 'bing-idx', category: 'indexing', title: 'Bing Indexing', status: 'Ready', detail: 'Explicit Bingbot rules + sitemap.xml ready for Bing Webmaster Tools and IndexNow submission on custom domain.' },
  { id: 'kp', category: 'indexing', title: 'Knowledge Panel Optimization', status: 'Roadmap', detail: 'Verify official domain, consistent social handles (`sameAs`), press mentions, and Wikidata/organization references post-launch.' },
];

export function SearchPwaHub() {
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return VISIBILITY_ITEMS.filter((i) => i.status !== 'Roadmap' && i.status !== 'Planned').map(
      (i) => i.id,
    );
  });

  const [category, setCategory] = useState<VisibilityCategory>('all');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage error
    }
  }, [checkedIds]);

  const toggleItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const visibleItems =
    category === 'all'
      ? VISIBILITY_ITEMS
      : VISIBILITY_ITEMS.filter((item) => item.category === category);

  const pct = Math.round((checkedIds.length / VISIBILITY_ITEMS.length) * 100);

  return (
    <div
      id="search-pwa-hub"
      className="pt-8 border-t border-slate-200/80 dark:border-white/10 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669] dark:text-[#10B981] mb-2">
            <SearchCheck className="w-4 h-4" />
            Core Web Vitals · PWA · Section 3: Search &amp; AI Visibility
          </div>
          <h3 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111827] dark:text-white [text-wrap:balance]">
            Performance, PWA &amp; 30-Point Search / AI Visibility Stack
          </h3>
          <p className="text-sm text-[#4B5563] dark:text-slate-300 mt-1.5 max-w-2xl">
            Live technical foundations are shipped right in this build: PWA manifest &amp; service worker, offline indicator, JSON-LD Schema.org graph, robots.txt, sitemap.xml, and /llms.txt for AI citation engines.
          </p>
        </div>

        <div className="rounded-2xl bg-[#11141C] dark:bg-[#0D1328] text-white px-4 py-3 border border-white/10 font-mono tabular-nums shrink-0 min-w-[168px]">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Stack Active</span>
            <span className="text-[#10B981] font-bold">{pct}%</span>
          </div>
          <div className="text-xl font-bold mt-0.5">
            {checkedIds.length} / {VISIBILITY_ITEMS.length}
          </div>
          <div className="w-full h-1.5 rounded-full bg-white/10 mt-2 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#10B981] transition-all"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Live Deployed Artifacts Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        {[
          { label: '/robots.txt', sub: 'Search + AI crawlers', href: '/robots.txt', icon: Globe },
          { label: '/sitemap.xml', sub: 'Google & Bing ready', href: '/sitemap.xml', icon: SearchCheck },
          { label: '/llms.txt', sub: 'AEO / GEO / LLMO spec', href: '/llms.txt', icon: Sparkles },
          { label: 'PWA Manifest', sub: 'Icons + Offline SW', href: '/icon.svg', icon: Gauge },
        ].map((a) => {
          const Icon = a.icon;
          return (
            <a
              key={a.label}
              href={a.href}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-3.5 hover:border-[#2563EB]/50 dark:hover:border-[#FBBF24]/50 transition-colors flex items-center gap-3"
            >
              <Icon className="w-4 h-4 shrink-0 text-[#2563EB] dark:text-[#FBBF24]" />
              <div className="min-w-0">
                <div className="font-mono font-semibold text-[#111827] dark:text-white truncate">
                  {a.label}
                </div>
                <div className="text-[11px] text-[#6B7280] dark:text-slate-400 truncate">
                  {a.sub}
                </div>
              </div>
            </a>
          );
        })}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: 'All 30 Signals' },
            { id: 'perf', label: 'Web Vitals & PWA (4)' },
            { id: 'seo', label: 'SEO Channels (12)' },
            { id: 'ai', label: 'AI Search / AEO / GEO (7)' },
            { id: 'indexing', label: 'Entities & Indexing (7)' },
          ] as { id: VisibilityCategory; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategory(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border whitespace-nowrap ${
              category === tab.id
                ? 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] border-transparent font-semibold'
                : 'border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#4B5563] dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Checklist Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 items-stretch">
        {visibleItems.map((item) => {
          const isChecked = checkedIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleItem(item.id)}
              className={`text-left rounded-2xl p-4 border flex flex-col justify-between gap-2 cursor-pointer transition-colors ${
                isChecked
                  ? 'bg-white dark:bg-[#131A33] border-slate-200 dark:border-white/10 hover:border-[#059669]/50 dark:hover:border-[#10B981]/50'
                  : 'bg-[#F8F9FA] dark:bg-[#0B1021] border-dashed border-slate-300 dark:border-white/20'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="font-display text-sm font-bold text-[#111827] dark:text-white">
                  {item.title}
                </h4>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold shrink-0 ${
                    isChecked
                      ? 'text-[#059669] dark:text-[#10B981]'
                      : 'text-[#6B7280] dark:text-slate-400'
                  }`}
                >
                  {isChecked ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                  {isChecked ? item.status : 'Pending'}
                </span>
              </div>
              <p className="text-[11px] text-[#4B5563] dark:text-slate-300 leading-relaxed">
                {item.detail}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

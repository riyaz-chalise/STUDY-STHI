import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  EyeOff,
  Gift,
  Image as ImageIcon,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Menu,
  Moon,
  RefreshCw,
  ScrollText,
  Search,
  Shield,
  Sun,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { ThemeMode } from '../types/study';
import { BrandMark } from './ui/DesignSystem';

interface AdminStats {
  pendingPayments: number;
  approvedPayments: number;
  rejectedPayments: number;
  verifiedRevenueNpr: number;
  activeProUsers: number;
  openContacts: number;
  totalContacts: number;
  auditLogCount: number;
  aiPool: {
    totalKeys: number;
    healthyKeys: number;
    cooldownKeys: number;
    totalRequests: number;
    totalFailovers: number;
    autoFailoverEnabled?: boolean;
  };
  emailAlertsConfigured: boolean;
  alertEmail: string;
}

interface AdminPayment {
  id: string;
  user_email: string;
  plan_name: string;
  amount_npr: number;
  transaction_code: string;
  has_screenshot?: boolean;
  review_note?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  reviewed_at?: string | null;
}

interface AdminUserRow {
  email: string;
  isPro: boolean;
  proPlan: string | null;
  updatedAt: string;
  totalSubmissions: number;
  approvedCount: number;
  pendingCount: number;
  totalPaidNpr: number;
  lastSubmittedAt: string | null;
}

interface AdminContact {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  created_at: string;
  resolved?: boolean;
  resolved_at?: string | null;
}

interface AuditEntry {
  id: string;
  action: string;
  target: string;
  note: string;
  created_at: string;
}

interface HealthRoute {
  path: string;
  model: string;
  role: string;
}

interface AdminAnalytics {
  totalEvents: number;
  dau: number;
  wau: number;
  mau: number;
  signups: number;
  activatedLearners: number;
  retention: {
    d1: { eligible: number; retained: number; percent: number | null };
    d7: { eligible: number; retained: number; percent: number | null };
    d30: { eligible: number; retained: number; percent: number | null };
  };
  featureAdoption: { event: string; count: number }[];
  aiRoutes: {
    route: string;
    requests: number;
    successes: number;
    failures: number;
    avgLatencyMs: number;
    errorRatePercent: number;
    lastErrorCategory: string | null;
  }[];
  referrals: {
    totalCodes: number;
    totalClicks: number;
    totalClaims: number;
    converted: number;
    conversionPercent: number | null;
  };
}

interface AdminReferralsPayload {
  campaign: {
    active: boolean;
    rewardDays: number;
    rulesSummary: string;
    updatedAt: string;
  };
  totalCodes: number;
  totalClicks: number;
  referrals: {
    id: string;
    code: string;
    status: string;
    flagReason: string | null;
    rewardDays: number;
    createdAt: string;
  }[];
}

type AdminTab = 'overview' | 'analytics' | 'referrals' | 'payments' | 'users' | 'contacts' | 'audit' | 'health';

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof Activity }[] = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'analytics', label: 'Growth & Analytics', icon: BarChart3 },
  { id: 'referrals', label: 'Referrals', icon: Gift },
  { id: 'payments', label: 'Payments Queue', icon: CreditCard },
  { id: 'users', label: 'Accounts & Pro', icon: Users },
  { id: 'contacts', label: 'Support Inbox', icon: Mail },
  { id: 'audit', label: 'Security Audit', icon: ScrollText },
  { id: 'health', label: 'API & AI Pool', icon: Shield },
];

const TAB_TITLES: Record<AdminTab, string> = {
  overview: 'Overview',
  analytics: 'Growth & Product Analytics',
  referrals: 'Referral Engine & Campaigns',
  payments: 'Payments Queue',
  users: 'Accounts & Pro Entitlements',
  contacts: 'Support Inbox',
  audit: 'Security Audit Log',
  health: 'API & AI Pool Health',
};

function formatDateTime(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escapeCsvCell(val: unknown): string {
  const s = String(val ?? '');
  return `"${s.replace(/"/g, '""')}"`;
}

interface AdminDashboardPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onNavigate: (path: string) => void;
}

export function AdminDashboardPage({
  theme,
  onToggleTheme,
  onNavigate,
}: AdminDashboardPageProps) {
  const [token, setToken] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('study-sathi-admin-token');
    } catch {
      return null;
    }
  });
  const [configState, setConfigState] = useState<{ envConfigured: boolean; claimed: boolean } | null>(null);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [referralsData, setReferralsData] = useState<AdminReferralsPayload | null>(null);
  const [campaignDays, setCampaignDays] = useState(14);
  const [campaignRules, setCampaignRules] = useState('');
  const [campaignActive, setCampaignActive] = useState(true);
  const [payments, setPayments] = useState<AdminPayment[]>([]);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [contacts, setContacts] = useState<AdminContact[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [routes, setRoutes] = useState<HealthRoute[]>([]);
  const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Filters & search
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [paymentQuery, setPaymentQuery] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'pro' | 'pending'>('all');
  const [userQuery, setUserQuery] = useState('');
  const [contactFilter, setContactFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [contactQuery, setContactQuery] = useState('');
  const [auditFilter, setAuditFilter] = useState<string>('all');
  const [auditQuery, setAuditQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Review note input per payment
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});

  // Screenshot modal state
  const [screenshotModal, setScreenshotModal] = useState<{
    open: boolean;
    loading: boolean;
    url: string | null;
    title: string;
    error: string | null;
  }>({ open: false, loading: false, url: null, title: '', error: null });

  const authHeaders = useCallback(
    () => ({
      Authorization: `Bearer ${token || ''}`,
      'Content-Type': 'application/json',
    }),
    [token],
  );

  useEffect(() => {
    if (token) return;
    fetch('/api/admin/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setConfigState(data);
      })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const closeScreenshotModal = useCallback(() => {
    setScreenshotModal((prev) => {
      if (prev.url) URL.revokeObjectURL(prev.url);
      return { open: false, loading: false, url: null, title: '', error: null };
    });
  }, []);

  const fetchAll = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setActionError(null);
    try {
      const [sResp, pResp, uResp, cResp, aResp, hResp, anResp, refResp] = await Promise.all([
        fetch('/api/admin/stats', { headers: authHeaders() }),
        fetch('/api/admin/payments', { headers: authHeaders() }),
        fetch('/api/admin/users', { headers: authHeaders() }),
        fetch('/api/admin/contacts', { headers: authHeaders() }),
        fetch('/api/admin/audit', { headers: authHeaders() }),
        fetch('/api/health'),
        fetch('/api/admin/analytics', { headers: authHeaders() }),
        fetch('/api/admin/referrals', { headers: authHeaders() }),
      ]);

      if (sResp.status === 401 || pResp.status === 401) {
        setToken(null);
        try {
          sessionStorage.removeItem('study-sathi-admin-token');
        } catch {
          // Ignore storage error
        }
        return;
      }

      if (sResp.ok) setStats(await sResp.json());
      if (pResp.ok) {
        const pData = await pResp.json();
        setPayments(Array.isArray(pData.payments) ? pData.payments : []);
      }
      if (uResp.ok) {
        const uData = await uResp.json();
        setUsers(Array.isArray(uData.users) ? uData.users : []);
      }
      if (cResp.ok) {
        const cData = await cResp.json();
        setContacts(Array.isArray(cData.contacts) ? cData.contacts : []);
      }
      if (aResp.ok) {
        const aData = await aResp.json();
        setAuditLogs(Array.isArray(aData.logs) ? aData.logs : []);
      }
      if (hResp.ok) {
        const hData = await hResp.json();
        setRoutes(Array.isArray(hData.routes) ? hData.routes : []);
      }
      if (anResp.ok) {
        setAnalytics(await anResp.json());
      }
      if (refResp.ok) {
        const rData = (await refResp.json()) as AdminReferralsPayload;
        setReferralsData(rData);
        setCampaignActive(rData.campaign.active);
        setCampaignDays(rData.campaign.rewardDays);
        setCampaignRules(rData.campaign.rulesSummary);
      }
      setLastRefreshed(new Date());
    } catch {
      setActionError('Could not load admin data from server. Check connection and retry.');
    } finally {
      setLoading(false);
    }
  }, [token, authHeaders]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  const showNotice = (msg: string) => {
    setActionNotice(msg);
    window.setTimeout(() => setActionNotice((prev) => (prev === msg ? null : prev)), 3200);
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError(null);
    const isSetup = Boolean(configState && !configState.envConfigured && !configState.claimed);
    const endpoint = isSetup ? '/api/admin/setup' : '/api/admin/login';
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setToken(data.token);
      setPassword('');
      try {
        sessionStorage.setItem('study-sathi-admin-token', data.token);
      } catch {
        // Ignore storage error
      }
    } catch {
      setAuthError('Network error while contacting admin server.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      void fetch('/api/admin/logout', { method: 'POST', headers: authHeaders() }).catch(() => {});
    }
    setToken(null);
    setStats(null);
    setPayments([]);
    setUsers([]);
    setContacts([]);
    setAuditLogs([]);
    try {
      sessionStorage.removeItem('study-sathi-admin-token');
    } catch {
      // Ignore storage error
    }
  };

  const handlePaymentAction = async (id: string, action: 'approve' | 'reject') => {
    setActionError(null);
    setActionBusyId(id);
    const note =
      reviewNotes[id]?.trim() ||
      (action === 'approve' ? 'Verified in eSewa' : 'Rejected after manual review');
    try {
      const resp = await fetch(`/api/admin/payments/${id}/${action}`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ note }),
      });
      if (!resp.ok) {
        const d = await resp.json().catch(() => ({}));
        setActionError(d.error || 'Could not update payment status.');
        return;
      }
      setReviewNotes((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      showNotice(action === 'approve' ? 'Payment approved and Pro unlocked.' : 'Payment marked rejected.');
      await fetchAll();
    } catch {
      setActionError('Network error while updating payment.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleViewScreenshot = async (payment: AdminPayment) => {
    if (!token) return;
    setScreenshotModal({
      open: true,
      loading: true,
      url: null,
      title: `${payment.transaction_code} · ${payment.user_email}`,
      error: null,
    });
    try {
      const resp = await fetch(`/api/admin/payments/${payment.id}/screenshot`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        setScreenshotModal((prev) => ({
          ...prev,
          loading: false,
          error: 'Could not load screenshot from server.',
        }));
        return;
      }
      const blob = await resp.blob();
      const objUrl = URL.createObjectURL(blob);
      setScreenshotModal((prev) => ({ ...prev, loading: false, url: objUrl }));
    } catch {
      setScreenshotModal((prev) => ({
        ...prev,
        loading: false,
        error: 'Network error while fetching receipt screenshot.',
      }));
    }
  };

  const handleResolveContact = async (id: string, resolved: boolean) => {
    setActionError(null);
    setActionBusyId(id);
    try {
      const resp = await fetch(`/api/admin/contacts/${id}/resolve`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ resolved }),
      });
      if (!resp.ok) {
        setActionError('Could not update support ticket.');
        return;
      }
      showNotice(resolved ? 'Inquiry marked resolved.' : 'Inquiry reopened.');
      await fetchAll();
    } catch {
      setActionError('Network error while updating inquiry.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteContact = async (id: string) => {
    setActionError(null);
    setActionBusyId(id);
    try {
      const resp = await fetch(`/api/admin/contacts/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (!resp.ok) {
        setActionError('Could not delete support inquiry.');
        return;
      }
      setConfirmDeleteId(null);
      showNotice('Support inquiry deleted and logged.');
      await fetchAll();
    } catch {
      setActionError('Network error while deleting inquiry.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleExportPaymentsCsv = () => {
    const header = ['Date', 'Email', 'Plan', 'Amount (NPR)', 'Transaction Code', 'Status', 'Review Note'];
    const rows = filteredPayments.map((p) => [
      p.created_at,
      p.user_email,
      p.plan_name,
      p.amount_npr,
      p.transaction_code,
      p.status,
      p.review_note || '',
    ]);
    const csv = [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `study-sathi-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredPayments = useMemo(() => {
    const q = paymentQuery.trim().toLowerCase();
    return payments.filter((p) => {
      if (paymentFilter !== 'all' && p.status !== paymentFilter) return false;
      if (!q) return true;
      return (
        p.user_email.toLowerCase().includes(q) ||
        p.transaction_code.toLowerCase().includes(q) ||
        p.plan_name.toLowerCase().includes(q)
      );
    });
  }, [payments, paymentFilter, paymentQuery]);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (userFilter === 'pro' && !u.isPro) return false;
      if (userFilter === 'pending' && u.pendingCount === 0) return false;
      if (!q) return true;
      return u.email.toLowerCase().includes(q) || (u.proPlan || '').toLowerCase().includes(q);
    });
  }, [users, userFilter, userQuery]);

  const filteredContacts = useMemo(() => {
    const q = contactQuery.trim().toLowerCase();
    return contacts.filter((c) => {
      if (contactFilter === 'open' && c.resolved) return false;
      if (contactFilter === 'resolved' && !c.resolved) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.message.toLowerCase().includes(q)
      );
    });
  }, [contacts, contactFilter, contactQuery]);

  const filteredAudit = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    return auditLogs.filter((l) => {
      if (auditFilter !== 'all' && l.action !== auditFilter) return false;
      if (!q) return true;
      return (
        l.action.toLowerCase().includes(q) ||
        l.target.toLowerCase().includes(q) ||
        l.note.toLowerCase().includes(q)
      );
    });
  }, [auditLogs, auditFilter, auditQuery]);

  const auditActions = useMemo(
    () => Array.from(new Set(auditLogs.map((l) => l.action))).sort(),
    [auditLogs],
  );

  // Unauthenticated Server-Verified Login View (unified with AuthPages)
  if (!token) {
    const isSetup = Boolean(configState && !configState.envConfigured && !configState.claimed);
    return (
      <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC] flex flex-col">
        <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#374151] dark:text-slate-200 hover:text-[#111827] dark:hover:text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="font-display font-bold tracking-tight">Study Sathi</span>
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] cursor-pointer"
          >
            {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-12">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-7 sm:p-8 space-y-6">
            <div className="space-y-2">
              <div className="w-11 h-11 rounded-xl bg-[#EFF6FF] dark:bg-[#1E294D] text-[#2563EB] dark:text-[#FBBF24] inline-flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <h1 className="font-display text-2xl font-bold tracking-tight">
                {isSetup ? 'Set up Admin Console' : 'Admin Console Sign In'}
              </h1>
              <p className="text-sm text-[#6B7280] dark:text-slate-400">
                {isSetup
                  ? 'No admin password is set yet. Create one (8–128 characters) to lock this console.'
                  : 'Protected by server-side ADMIN_PASSWORD verification. Standard student, parent, and teacher accounts cannot access this panel.'}
              </p>
            </div>

            <form onSubmit={(e) => void handleAuthSubmit(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-password-input"
                  className="block text-xs font-semibold text-[#374151] dark:text-slate-200 mb-1.5"
                >
                  {isSetup ? 'Create Admin Password' : 'Admin Password'}
                </label>
                <div className="relative">
                  <input
                    id="admin-password-input"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={isSetup ? 8 : 1}
                    autoComplete={isSetup ? 'new-password' : 'current-password'}
                    placeholder={isSetup ? 'Minimum 8 characters' : 'Enter server admin password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full text-sm rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-3.5 py-2.5 pr-10 focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#FBBF24]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#111827] dark:hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
                >
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#111827] hover:bg-[#1F2937] dark:bg-[#FBBF24] dark:hover:bg-[#F59E0B] text-white dark:text-[#0B1021] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                {authBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
                {authBusy ? 'Verifying…' : isSetup ? 'Create Password & Unlock' : 'Unlock Admin Console'}
              </button>
            </form>

            <div className="pt-3 border-t border-slate-100 dark:border-white/10 text-xs text-[#6B7280] dark:text-slate-400 flex items-center justify-between">
              <span>Rate-limited · scrypt protected</span>
              <button
                type="button"
                onClick={() => onNavigate('/login')}
                className="font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
              >
                Student Login
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const renderSidebar = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-white/10 shrink-0">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="shrink-0"
        >
          <BrandMark size="sm" subtitle="Admin Console" />
        </a>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close admin menu"
          className="md:hidden p-1.5 rounded-lg text-slate-400 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Admin console navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        <div className="px-3 pb-2 text-[11px] font-semibold text-[#6B7280] dark:text-slate-400">
          Operations
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          const count =
            item.id === 'payments'
              ? stats?.pendingPayments ?? 0
              : item.id === 'contacts'
                ? stats?.openContacts ?? 0
                : 0;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                setTab(item.id);
                setDrawerOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 md:py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#EFF6FF] dark:bg-[#1E294D] text-[#1D4ED8] dark:text-[#FBBF24] font-semibold'
                  : 'text-[#4B5563] dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/5 hover:text-[#111827] dark:hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {count > 0 && (
                <span className="font-mono tabular-nums text-[11px] font-bold text-[#DC2626] dark:text-[#FBBF24]">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-white/10 space-y-2 shrink-0 text-xs">
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 dark:border-white/15 font-semibold text-[#374151] dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Lock Console
        </button>
        <div className="flex items-center justify-between px-2 pt-1 text-[#6B7280] dark:text-slate-400">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="hover:text-[#111827] dark:hover:text-white"
          >
            Public Site
          </a>
          <a
            href="/app/dashboard"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/app/dashboard');
            }}
            className="hover:text-[#111827] dark:hover:text-white"
          >
            Student App
          </a>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-[#F8FAFC]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-60 shrink-0 bg-white dark:bg-[#0F162C] border-r border-slate-200 dark:border-white/10 sticky top-0 h-screen">
        {renderSidebar()}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full bg-white dark:bg-[#0F162C] border-r border-slate-200 dark:border-white/10 shadow-2xl">
            {renderSidebar()}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0F162C]/95 backdrop-blur border-b border-slate-200 dark:border-white/10 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 dark:border-white/15 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#6B7280] dark:text-slate-400">Admin Console</span>
              <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-600">/</span>
              <span className="font-display font-bold truncate">{TAB_TITLES[tab]}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {lastRefreshed && (
              <span className="hidden lg:inline text-xs font-mono text-[#6B7280] dark:text-slate-400 whitespace-nowrap">
                Updated {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            <button
              type="button"
              onClick={() => void fetchAll()}
              disabled={loading}
              aria-label="Refresh admin data"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] cursor-pointer"
            >
              {theme === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
          {actionError && (
            <div
              role="alert"
              className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/30 px-4 py-3 text-xs text-red-700 dark:text-red-300 flex items-center justify-between gap-3"
            >
              <span>{actionError}</span>
              <button type="button" onClick={() => setActionError(null)} aria-label="Dismiss error" className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {actionNotice && (
            <div
              role="status"
              className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 px-4 py-3 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{actionNotice}</span>
            </div>
          )}

          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                  Operations Overview
                </h1>
                <p className="text-sm text-[#6B7280] dark:text-slate-400 mt-1">
                  Real server-verified metrics from payments, support inquiries, security audits, and the Gemini failover pool.
                </p>
              </div>

              {loading && !stats ? (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="h-28 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 animate-pulse" />
                  ))}
                </div>
              ) : stats ? (
                <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-xs text-[#6B7280] dark:text-slate-400">Verified Revenue</div>
                    <div className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold">
                      NPR {stats.verifiedRevenueNpr.toLocaleString()}
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
                      {stats.approvedPayments} approved · {stats.rejectedPayments} rejected
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-xs text-[#6B7280] dark:text-slate-400">Active Pro Accounts</div>
                    <div className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold">
                      {stats.activeProUsers}
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
                      {users.length} total billing accounts
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-xs text-[#6B7280] dark:text-slate-400">Pending eSewa Proofs</div>
                    <div className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold">
                      {stats.pendingPayments}
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
                      Awaiting manual verification
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-xs text-[#6B7280] dark:text-slate-400">Open Support Tickets</div>
                    <div className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold">
                      {stats.openContacts}
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
                      {stats.totalContacts} total inquiries
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-xs text-[#6B7280] dark:text-slate-400">Gemini Failover Pool</div>
                    <div className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#059669] dark:text-[#10B981]">
                      {stats.aiPool.healthyKeys}/{stats.aiPool.totalKeys}
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
                      {stats.aiPool.totalRequests} requests · {stats.aiPool.totalFailovers} failovers
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-xs text-[#6B7280] dark:text-slate-400">Email Alerts &amp; Audit</div>
                    <div className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold">
                      {stats.emailAlertsConfigured ? 'Ready' : 'Unset'}
                    </div>
                    <div className="text-xs text-[#6B7280] dark:text-slate-400 mt-1 truncate">
                      {stats.alertEmail} · {stats.auditLogCount} events
                    </div>
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold">Pending Payment Queue</h2>
                    <button
                      type="button"
                      onClick={() => setTab('payments')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
                    >
                      Review all <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {payments.filter((p) => p.status === 'pending').length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/15 py-10 text-center text-xs text-[#6B7280] dark:text-slate-400">
                      No pending eSewa payments waiting for review.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-white/5">
                      {payments
                        .filter((p) => p.status === 'pending')
                        .slice(0, 5)
                        .map((p) => (
                          <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="min-w-0">
                              <div className="font-semibold text-sm text-[#111827] dark:text-white truncate">
                                {p.plan_name} · Rs {p.amount_npr.toLocaleString()}
                              </div>
                              <div className="text-[#6B7280] dark:text-slate-400 truncate">
                                {p.user_email} · <span className="font-mono">{p.transaction_code}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={actionBusyId === p.id}
                                onClick={() => void handlePaymentAction(p.id, 'approve')}
                                className="px-3 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-semibold cursor-pointer disabled:opacity-50"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={actionBusyId === p.id}
                                onClick={() => void handlePaymentAction(p.id, 'reject')}
                                className="px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-300 font-semibold cursor-pointer disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold">Recent Audit Activity</h2>
                    <button
                      type="button"
                      onClick={() => setTab('audit')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
                    >
                      View log <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {auditLogs.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/15 py-10 text-center text-xs text-[#6B7280] dark:text-slate-400">
                      No audit events logged yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-white/5 text-xs">
                      {auditLogs.slice(0, 6).map((l) => (
                        <div key={l.id} className="py-2.5 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-mono font-semibold text-[#111827] dark:text-white truncate">
                              {l.action}
                            </div>
                            <div className="text-[#6B7280] dark:text-slate-400 truncate mt-0.5">
                              {l.target} — {l.note}
                            </div>
                          </div>
                          <span className="font-mono text-[10px] text-[#9CA3AF] whitespace-nowrap shrink-0">
                            {new Date(l.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* PAYMENTS QUEUE */}
          {tab === 'payments' && (
            <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display text-xl font-bold">Manual eSewa Payment Queue</h1>
                  <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-0.5">
                    Review receipts, check unique transaction codes, and unlock Pro access manually.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleExportPaymentsCsv}
                  disabled={filteredPayments.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer disabled:opacity-50 self-start sm:self-auto whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B1021] self-start">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setPaymentFilter(status)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer whitespace-nowrap ${
                        paymentFilter === status
                          ? 'bg-white dark:bg-[#1E294D] text-[#111827] dark:text-white shadow-xs'
                          : 'text-[#6B7280] dark:text-slate-400'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={paymentQuery}
                    onChange={(e) => setPaymentQuery(e.target.value)}
                    placeholder="Search email, code, plan…"
                    className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] pl-9 pr-3 py-2"
                  />
                </div>
              </div>

              {loading && payments.length === 0 ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="w-5 h-5 animate-spin text-slate-400" />
                </div>
              ) : filteredPayments.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/15 py-12 text-center text-xs text-[#6B7280] dark:text-slate-400">
                  No payment submissions match this filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[780px]">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-white/10 text-[#6B7280] dark:text-slate-400">
                        <th className="py-2.5 pr-4 font-semibold">Submitted</th>
                        <th className="py-2.5 pr-4 font-semibold">Student / Email</th>
                        <th className="py-2.5 pr-4 font-semibold">Plan &amp; Amount</th>
                        <th className="py-2.5 pr-4 font-semibold">Tx Code</th>
                        <th className="py-2.5 pr-4 font-semibold">Receipt</th>
                        <th className="py-2.5 pr-4 font-semibold">Status</th>
                        <th className="py-2.5 text-right font-semibold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {filteredPayments.map((p) => (
                        <tr key={p.id} className="align-top">
                          <td className="py-3.5 pr-4 font-mono text-[11px] text-[#6B7280] dark:text-slate-400 whitespace-nowrap">
                            {formatDateTime(p.created_at)}
                          </td>
                          <td className="py-3.5 pr-4 font-medium">{p.user_email}</td>
                          <td className="py-3.5 pr-4 whitespace-nowrap">
                            <span className="font-semibold">{p.plan_name}</span>
                            <span className="text-[#6B7280] dark:text-slate-400 font-mono tabular-nums">
                              {' '}· Rs {p.amount_npr.toLocaleString()}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4 font-mono font-semibold">{p.transaction_code}</td>
                          <td className="py-3.5 pr-4">
                            {p.has_screenshot ? (
                              <button
                                type="button"
                                onClick={() => void handleViewScreenshot(p)}
                                className="inline-flex items-center gap-1 text-[#2563EB] dark:text-[#FBBF24] font-semibold hover:underline cursor-pointer whitespace-nowrap"
                              >
                                <ImageIcon className="w-3.5 h-3.5" />
                                View
                              </button>
                            ) : (
                              <span className="text-[#9CA3AF]">None</span>
                            )}
                          </td>
                          <td className="py-3.5 pr-4 capitalize font-semibold">
                            <span
                              className={
                                p.status === 'approved'
                                  ? 'text-[#059669] dark:text-[#10B981]'
                                  : p.status === 'rejected'
                                    ? 'text-[#DC2626] dark:text-red-400'
                                    : 'text-[#D97706] dark:text-[#FBBF24]'
                              }
                            >
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3.5 text-right">
                            {p.status === 'pending' ? (
                              <div className="flex flex-col items-end gap-2">
                                <input
                                  type="text"
                                  placeholder="Optional note"
                                  value={reviewNotes[p.id] || ''}
                                  onChange={(e) =>
                                    setReviewNotes((prev) => ({ ...prev, [p.id]: e.target.value }))
                                  }
                                  className="w-40 text-[11px] rounded-md border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2 py-1"
                                />
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={actionBusyId === p.id}
                                    onClick={() => void handlePaymentAction(p.id, 'approve')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] text-white font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                                  </button>
                                  <button
                                    type="button"
                                    disabled={actionBusyId === p.id}
                                    onClick={() => void handlePaymentAction(p.id, 'reject')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-300 font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                                  >
                                    <XCircle className="w-3.5 h-3.5" /> Reject
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <span className="text-[#6B7280] dark:text-slate-400">
                                {p.review_note || 'Reviewed'}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* USERS & PRO ENTITLEMENTS */}
          {tab === 'users' && (
            <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-5">
              <div>
                <h1 className="font-display text-xl font-bold">Accounts &amp; Pro Entitlements</h1>
                <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-0.5">
                  Real billing accounts derived strictly from verified eSewa submissions (no sample users).
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B1021] self-start">
                  {(['all', 'pro', 'pending'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setUserFilter(f)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer whitespace-nowrap ${
                        userFilter === f
                          ? 'bg-white dark:bg-[#1E294D] text-[#111827] dark:text-white shadow-xs'
                          : 'text-[#6B7280] dark:text-slate-400'
                      }`}
                    >
                      {f === 'pro' ? 'Active Pro' : f}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="Search email or plan…"
                    className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] pl-9 pr-3 py-2"
                  />
                </div>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/15 py-12 text-center text-xs text-[#6B7280] dark:text-slate-400">
                  No billing accounts recorded yet. Accounts appear here once users submit an eSewa proof.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[640px]">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-white/10 text-[#6B7280] dark:text-slate-400">
                        <th className="py-2.5 pr-4 font-semibold">Email</th>
                        <th className="py-2.5 pr-4 font-semibold">Entitlement</th>
                        <th className="py-2.5 pr-4 font-semibold">Submissions</th>
                        <th className="py-2.5 pr-4 font-semibold text-right">Verified Paid</th>
                        <th className="py-2.5 text-right font-semibold">Last Activity</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {filteredUsers.map((u) => (
                        <tr key={u.email}>
                          <td className="py-3 pr-4 font-medium">{u.email}</td>
                          <td className="py-3 pr-4">
                            <span
                              className={
                                u.isPro
                                  ? 'font-semibold text-[#059669] dark:text-[#10B981]'
                                  : 'text-[#6B7280] dark:text-slate-400'
                              }
                            >
                              {u.isPro ? `Pro · ${u.proPlan || 'Active'}` : 'Free / Pending'}
                            </span>
                          </td>
                          <td className="py-3 pr-4 font-mono tabular-nums text-[#6B7280] dark:text-slate-400">
                            {u.approvedCount} ok · {u.pendingCount} pending · {u.totalSubmissions} total
                          </td>
                          <td className="py-3 pr-4 text-right font-mono tabular-nums font-semibold">
                            Rs {u.totalPaidNpr.toLocaleString()}
                          </td>
                          <td className="py-3 text-right font-mono text-[11px] text-[#6B7280] dark:text-slate-400 whitespace-nowrap">
                            {formatDateTime(u.lastSubmittedAt || u.updatedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* SUPPORT INBOX */}
          {tab === 'contacts' && (
            <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-5">
              <div>
                <h1 className="font-display text-xl font-bold">Support &amp; Contact Inbox</h1>
                <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-0.5">
                  Messages submitted from the public Contact page (`POST /api/contact`).
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#0B1021] self-start">
                  {(['all', 'open', 'resolved'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setContactFilter(f)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer whitespace-nowrap ${
                        contactFilter === f
                          ? 'bg-white dark:bg-[#1E294D] text-[#111827] dark:text-white shadow-xs'
                          : 'text-[#6B7280] dark:text-slate-400'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={contactQuery}
                    onChange={(e) => setContactQuery(e.target.value)}
                    placeholder="Search inquiries…"
                    className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] pl-9 pr-3 py-2"
                  />
                </div>
              </div>

              {filteredContacts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/15 py-12 text-center text-xs text-[#6B7280] dark:text-slate-400">
                  No support inquiries match this filter.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-white/5">
                  {filteredContacts.map((c) => (
                    <div key={c.id} className="py-4 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="space-y-1 text-xs min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-[#111827] dark:text-white">
                            {c.subject}
                          </span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                          <span className="font-medium">{c.name}</span>
                          <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">·</span>
                          <span
                            className={`font-semibold ${
                              c.resolved
                                ? 'text-[#059669] dark:text-[#10B981]'
                                : 'text-[#D97706] dark:text-[#FBBF24]'
                            }`}
                          >
                            {c.resolved ? 'Resolved' : 'Open'}
                          </span>
                        </div>
                        <div className="text-[#6B7280] dark:text-slate-400">
                          {c.email} · {formatDateTime(c.created_at)}
                        </div>
                        <p className="text-[#374151] dark:text-slate-200 whitespace-pre-wrap pt-1.5 leading-relaxed">
                          {c.message}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <a
                          href={`mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent(`Re: ${c.subject}`)}`}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-white/5 whitespace-nowrap"
                        >
                          Reply
                        </a>
                        <button
                          type="button"
                          disabled={actionBusyId === c.id}
                          onClick={() => void handleResolveContact(c.id, !c.resolved)}
                          className="px-3 py-1.5 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        >
                          {c.resolved ? 'Reopen' : 'Mark Resolved'}
                        </button>
                        {confirmDeleteId === c.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={actionBusyId === c.id}
                              onClick={() => void handleDeleteContact(c.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold cursor-pointer"
                            >
                              Confirm Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(c.id)}
                            aria-label={`Delete inquiry from ${c.name}`}
                            className="p-1.5 rounded-lg border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SECURITY AUDIT LOG */}
          {tab === 'audit' && (
            <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-5">
              <div>
                <h1 className="font-display text-xl font-bold">Security Audit Log</h1>
                <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-0.5">
                  Chronological record of admin logins, setup, payment reviews, and ticket deletions.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <select
                  aria-label="Filter audit action"
                  value={auditFilter}
                  onChange={(e) => setAuditFilter(e.target.value)}
                  className="h-9 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-xs font-semibold self-start"
                >
                  <option value="all">All actions</option>
                  {auditActions.map((act) => (
                    <option key={act} value={act}>{act}</option>
                  ))}
                </select>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={auditQuery}
                    onChange={(e) => setAuditQuery(e.target.value)}
                    placeholder="Search target or note…"
                    className="w-full text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] pl-9 pr-3 py-2"
                  />
                </div>
              </div>

              {filteredAudit.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/15 py-12 text-center text-xs text-[#6B7280] dark:text-slate-400">
                  No audit events match this filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[620px]">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-white/10 text-[#6B7280] dark:text-slate-400">
                        <th className="py-2.5 pr-4 font-semibold">Timestamp</th>
                        <th className="py-2.5 pr-4 font-semibold">Action</th>
                        <th className="py-2.5 pr-4 font-semibold">Target</th>
                        <th className="py-2.5 font-semibold">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {filteredAudit.map((l) => (
                        <tr key={l.id}>
                          <td className="py-2.5 pr-4 font-mono text-[11px] text-[#6B7280] dark:text-slate-400 whitespace-nowrap">
                            {formatDateTime(l.created_at)}
                          </td>
                          <td className="py-2.5 pr-4 font-mono font-semibold whitespace-nowrap">{l.action}</td>
                          <td className="py-2.5 pr-4 font-medium">{l.target}</td>
                          <td className="py-2.5 text-[#6B7280] dark:text-slate-400">{l.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* GROWTH & INTERNAL ANALYTICS */}
          {tab === 'analytics' && analytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                  <div className="text-xs text-[#6B7280] dark:text-slate-400">DAU (24h)</div>
                  <div className="mt-2 font-mono tabular-nums text-2xl font-bold">{analytics.dau}</div>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                  <div className="text-xs text-[#6B7280] dark:text-slate-400">WAU (7d)</div>
                  <div className="mt-2 font-mono tabular-nums text-2xl font-bold">{analytics.wau}</div>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                  <div className="text-xs text-[#6B7280] dark:text-slate-400">MAU (30d)</div>
                  <div className="mt-2 font-mono tabular-nums text-2xl font-bold">{analytics.mau}</div>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                  <div className="text-xs text-[#6B7280] dark:text-slate-400">Activated Learners</div>
                  <div className="mt-2 font-mono tabular-nums text-2xl font-bold">{analytics.activatedLearners}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {([
                  ['D1 Retention', analytics.retention.d1],
                  ['D7 Retention', analytics.retention.d7],
                  ['D30 Retention', analytics.retention.d30],
                ] as const).map(([label, r]) => (
                  <div key={label} className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-xs text-[#6B7280] dark:text-slate-400">{label}</div>
                    <div className="mt-2 font-mono tabular-nums text-2xl font-bold">
                      {r.percent === null ? '—' : `${r.percent}%`}
                    </div>
                    <div className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-1">
                      {r.retained} of {r.eligible} eligible
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3">
                  <h2 className="font-display text-lg font-bold">Feature Adoption</h2>
                  {analytics.featureAdoption.length === 0 ? (
                    <p className="text-xs text-[#6B7280] dark:text-slate-400">No real events recorded yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {analytics.featureAdoption.slice(0, 12).map((row) => (
                        <div key={row.event} className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-white/5 pb-2">
                          <span className="font-mono">{row.event}</span>
                          <span className="font-mono font-bold">{row.count}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3">
                  <h2 className="font-display text-lg font-bold">AI Route Latency & Failures</h2>
                  {analytics.aiRoutes.length === 0 ? (
                    <p className="text-xs text-[#6B7280] dark:text-slate-400">No AI requests recorded yet.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead>
                          <tr className="border-b border-slate-200 dark:border-white/10 text-[#6B7280]">
                            <th className="py-2 pr-3">Route</th>
                            <th className="py-2 pr-3">OK/Fail</th>
                            <th className="py-2 text-right">Avg ms</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                          {analytics.aiRoutes.map((m) => (
                            <tr key={m.route}>
                              <td className="py-2 pr-3 font-mono">{m.route}</td>
                              <td className="py-2 pr-3 font-mono">{m.successes}/{m.failures}</td>
                              <td className="py-2 text-right font-mono">{m.avgLatencyMs}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* REFERRALS CAMPAIGN & REVIEW */}
          {tab === 'referrals' && referralsData && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                  <div className="text-xs text-[#6B7280] dark:text-slate-400">Referral Codes</div>
                  <div className="mt-2 font-mono text-2xl font-bold">{referralsData.totalCodes}</div>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                  <div className="text-xs text-[#6B7280] dark:text-slate-400">Total Clicks</div>
                  <div className="mt-2 font-mono text-2xl font-bold">{referralsData.totalClicks}</div>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                  <div className="text-xs text-[#6B7280] dark:text-slate-400">Claims</div>
                  <div className="mt-2 font-mono text-2xl font-bold">{referralsData.referrals.length}</div>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                  <div className="text-xs text-[#6B7280] dark:text-slate-400">Flagged</div>
                  <div className="mt-2 font-mono text-2xl font-bold">
                    {referralsData.referrals.filter((r) => r.status === 'flagged').length}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
                <h2 className="font-display text-lg font-bold">Campaign Configuration</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={campaignActive}
                      onChange={(e) => setCampaignActive(e.target.checked)}
                    />
                    Campaign Active
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={campaignDays}
                    onChange={(e) => setCampaignDays(Number(e.target.value) || 14)}
                    className="h-10 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent text-sm"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const resp = await fetch('/api/admin/referrals/campaign', {
                        method: 'POST',
                        headers: authHeaders(),
                        body: JSON.stringify({
                          active: campaignActive,
                          rewardDays: campaignDays,
                          rulesSummary: campaignRules,
                        }),
                      });
                      if (resp.ok) {
                        setActionNotice('Referral campaign updated.');
                        void fetchAll();
                      }
                    }}
                    className="h-10 px-4 rounded-lg bg-[#2563EB] text-white text-sm font-semibold cursor-pointer"
                  >
                    Save Campaign
                  </button>
                </div>
                <input
                  type="text"
                  value={campaignRules}
                  onChange={(e) => setCampaignRules(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-white/15 bg-transparent text-sm"
                  placeholder="Transparent reward rules summary"
                />
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-3">
                <h2 className="font-display text-lg font-bold">Referral Claims</h2>
                {referralsData.referrals.length === 0 ? (
                  <p className="text-xs text-[#6B7280] dark:text-slate-400">No referral claims yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left min-w-[560px]">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-white/10 text-[#6B7280]">
                          <th className="py-2 pr-3">Code</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2 pr-3">Reward</th>
                          <th className="py-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                        {referralsData.referrals.map((r) => (
                          <tr key={r.id}>
                            <td className="py-2.5 pr-3 font-mono font-semibold">{r.code}</td>
                            <td className="py-2.5 pr-3 capitalize">
                              {r.status}
                              {r.flagReason ? ` — ${r.flagReason}` : ''}
                            </td>
                            <td className="py-2.5 pr-3 font-mono">{r.rewardDays}d</td>
                            <td className="py-2.5 text-right space-x-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  await fetch(`/api/admin/referrals/${r.id}/award`, {
                                    method: 'POST',
                                    headers: authHeaders(),
                                    body: JSON.stringify({ action: 'reward' }),
                                  });
                                  void fetchAll();
                                }}
                                className="px-2.5 py-1 rounded bg-[#059669] text-white font-semibold cursor-pointer"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await fetch(`/api/admin/referrals/${r.id}/award`, {
                                    method: 'POST',
                                    headers: authHeaders(),
                                    body: JSON.stringify({ action: 'flag' }),
                                  });
                                  void fetchAll();
                                }}
                                className="px-2.5 py-1 rounded border border-slate-300 dark:border-white/20 cursor-pointer"
                              >
                                Flag
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* API & AI POOL HEALTH */}
          {tab === 'health' && (
            <div className="space-y-6">
              {stats && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-xs text-[#6B7280] dark:text-slate-400">Total Gemini Keys</div>
                    <div className="mt-2 font-mono tabular-nums text-2xl font-bold">{stats.aiPool.totalKeys}</div>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-xs text-[#6B7280] dark:text-slate-400">Healthy Keys</div>
                    <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-[#059669] dark:text-[#10B981]">
                      {stats.aiPool.healthyKeys}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-xs text-[#6B7280] dark:text-slate-400">Keys in Cooldown</div>
                    <div className="mt-2 font-mono tabular-nums text-2xl font-bold">{stats.aiPool.cooldownKeys}</div>
                  </div>
                  <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5">
                    <div className="text-xs text-[#6B7280] dark:text-slate-400">Auto-Failovers</div>
                    <div className="mt-2 font-mono tabular-nums text-2xl font-bold">{stats.aiPool.totalFailovers}</div>
                  </div>
                </div>
              )}

              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
                <div>
                  <h1 className="font-display text-xl font-bold">Live AI Routes</h1>
                  <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-0.5">
                    Server-proxied endpoints rotating automatically across configured Gemini keys. No keys are exposed to browsers.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[520px]">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-white/10 text-[#6B7280] dark:text-slate-400">
                        <th className="py-2.5 pr-4 font-semibold">Endpoint</th>
                        <th className="py-2.5 pr-4 font-semibold">Role</th>
                        <th className="py-2.5 text-right font-semibold">Model</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {routes.map((r) => (
                        <tr key={r.path}>
                          <td className="py-3 pr-4 font-mono font-semibold">{r.path}</td>
                          <td className="py-3 pr-4 text-[#6B7280] dark:text-slate-400">{r.role}</td>
                          <td className="py-3 text-right font-mono text-[#059669] dark:text-[#10B981]">
                            {r.model}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Authenticated Screenshot Lightbox Modal */}
      {screenshotModal.open && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={closeScreenshotModal}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="text-xs font-mono font-semibold truncate">{screenshotModal.title}</div>
              <button
                type="button"
                onClick={closeScreenshotModal}
                aria-label="Close receipt preview"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 flex items-center justify-center min-h-[260px] bg-[#F8F9FA] dark:bg-[#0B1021]">
              {screenshotModal.loading ? (
                <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
              ) : screenshotModal.error ? (
                <p className="text-xs text-red-600 dark:text-red-400">{screenshotModal.error}</p>
              ) : screenshotModal.url ? (
                <img
                  src={screenshotModal.url}
                  alt="Submitted eSewa payment receipt"
                  className="max-h-[70vh] w-auto rounded-lg object-contain"
                />
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

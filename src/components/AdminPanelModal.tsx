import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Lock,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { AdminCommunityEmailPanel } from './AdminCommunityEmailPanel';

interface AdminPaymentRow {
  id: string;
  user_email: string;
  plan_name: string;
  amount_npr: number;
  transaction_code: string;
  has_screenshot: boolean;
  status: 'pending' | 'approved' | 'rejected';
  review_note: string | null;
  created_at: string;
  reviewed_at: string | null;
}

interface AdminCounts {
  all: number;
  pending: number;
  approved: number;
  rejected: number;
  approvedRevenueNpr: number;
  proUsersCount: number;
}

interface ProUserRow {
  email: string;
  is_pro: boolean;
  pro_plan: string | null;
  updated_at: string;
}

interface AdminPlanRow {
  id: 'free' | 'plus' | 'premium' | 'school';
  name: string;
  tagline: string;
  priceMonthlyNpr: number;
  priceYearlyNpr: number;
  enabled: boolean;
  availableNow: boolean;
  recommended?: boolean;
  limits: {
    aiMessagesPerDay: number;
    quizGenerationsPerDay: number;
    answerChecksPerDay: number;
    podcastsPerDay: number;
    examPlansPerDay: number;
    storageMb: number;
  };
}

interface AuditRow {
  id: string;
  actor: string;
  action: string;
  target: string;
  summary: string;
  timestamp: string;
}

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  onPaymentsChanged?: () => void;
}

export function AdminPanelModal({ open, onClose, onPaymentsChanged }: AdminPanelModalProps) {
  const [token, setToken] = useState<string | null>(null);
  const [config, setConfig] = useState<{ envConfigured: boolean; claimed: boolean } | null>(null);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [payments, setPayments] = useState<AdminPaymentRow[]>([]);
  const [proUsers, setProUsers] = useState<ProUserRow[]>([]);
  const [counts, setCounts] = useState<AdminCounts>({
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    approvedRevenueNpr: 0,
    proUsersCount: 0,
  });
  const [actionId, setActionId] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'payments' | 'pro' | 'plans' | 'audit' | 'community'>('payments');
  const [adminPlans, setAdminPlans] = useState<AdminPlanRow[]>([]);
  const [auditRows, setAuditRows] = useState<AuditRow[]>([]);
  const [savingPlanId, setSavingPlanId] = useState<string | null>(null);
  const [planMessage, setPlanMessage] = useState<string | null>(null);
  const [panelError, setPanelError] = useState<string | null>(null);

  // Cleanup blob URL when preview closes
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!open || token) return;
    void (async () => {
      try {
        const resp = await fetch('/api/admin/config');
        if (resp.ok) setConfig(await resp.json());
      } catch {
        setConfig(null);
      }
    })();
  }, [open, token]);

  const loadPayments = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setPanelError(null);
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        q: searchQuery.trim(),
      });
      const resp = await fetch(`/api/admin/payments?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.status === 401) {
        setToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      const data = await resp.json();
      if (!resp.ok) {
        setPanelError(data.error || 'Could not load payments.');
        return;
      }
      setCounts(data.counts);
      setPayments(data.payments);
      setProUsers(data.proUsers || []);
    } catch {
      setPanelError('Network error loading payment queue.');
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, searchQuery]);

  const loadPlansAndAudit = useCallback(async () => {
    if (!token) return;
    try {
      const resp = await fetch('/api/admin/plans', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) return;
      const data = await resp.json();
      setAdminPlans(Array.isArray(data.plans) ? data.plans : []);
      setAuditRows(Array.isArray(data.audit) ? data.audit : []);
    } catch {
      // Keep previous list on transient failure
    }
  }, [token]);

  const handleUpdatePlan = async (plan: AdminPlanRow) => {
    if (!token) return;
    setSavingPlanId(plan.id);
    setPanelError(null);
    setPlanMessage(null);
    try {
      const resp = await fetch(`/api/admin/plans/${plan.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(plan),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        setPanelError(data.error || 'Could not update plan.');
        return;
      }
      setPlanMessage(`Saved ${plan.name} configuration.`);
      await loadPlansAndAudit();
    } catch {
      setPanelError('Network error saving plan.');
    } finally {
      setSavingPlanId(null);
    }
  };

  useEffect(() => {
    if (open && token) {
      void loadPayments();
      void loadPlansAndAudit();
    }
  }, [open, token, loadPayments, loadPlansAndAudit]);

  if (!open) return null;

  const isFirstRunSetup = Boolean(config && !config.envConfigured && !config.claimed);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = isFirstRunSetup ? '/api/admin/setup' : '/api/admin/login';
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = (await resp.json()) as { token?: string; error?: string };
      if (!resp.ok || !data.token) {
        setAuthError(data.error || 'Authentication failed.');
        return;
      }
      setToken(data.token);
      setPassword('');
    } catch {
      setAuthError('Network error reaching admin server.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch('/api/admin/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore logout network issue
      }
    }
    setToken(null);
    setPayments([]);
    setProUsers([]);
  };

  const handleAction = async (id: string, action: 'approve' | 'reject') => {
    if (!token) return;
    setActionId(id);
    setPanelError(null);
    try {
      const resp = await fetch(`/api/admin/payments/${id}/${action}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });
      if (!resp.ok) {
        const data = await resp.json().catch(() => ({}));
        setPanelError(data.error || `Could not ${action} payment.`);
        return;
      }
      await loadPayments();
      onPaymentsChanged?.();
    } catch {
      setPanelError('Network error updating payment status.');
    } finally {
      setActionId(null);
    }
  };

  const handleViewScreenshot = async (row: AdminPaymentRow) => {
    if (!token) return;
    setPanelError(null);
    try {
      const resp = await fetch(`/api/admin/payments/${row.id}/screenshot`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        setPanelError('Could not load screenshot preview.');
        return;
      }
      const blob = await resp.blob();
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(blob));
      setPreviewTitle(`${row.transaction_code} · ${row.user_email} (Rs ${row.amount_npr})`);
    } catch {
      setPanelError('Failed to fetch payment screenshot.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Study Sathi Admin Panel"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="sticky top-0 z-10 flex items-center justify-between px-5 sm:px-6 py-4 bg-white/95 dark:bg-[#131A33]/95 backdrop-blur-xs border-b border-slate-200 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#059669] dark:text-[#10B981]" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#111827] dark:text-white leading-tight">
                Study Sathi Admin Panel
              </h2>
              <p className="text-[11px] text-[#6B7280] dark:text-slate-400">
                Manual eSewa QR Verification &amp; Pro Unlocks
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {token && (
              <button
                type="button"
                onClick={() => void handleLogout()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-medium text-[#374151] dark:text-slate-200 cursor-pointer hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <LogOut className="w-3.5 h-3.5" /> Lock
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin panel"
              className="w-8 h-8 rounded-full border border-slate-200 dark:border-white/15 flex items-center justify-center text-[#374151] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {!token ? (
          /* Admin Password Gate (with safe one-time first-run setup when ADMIN_PASSWORD env is unset) */
          <div className="p-6 sm:p-10 max-w-md mx-auto">
            <div className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white">
                  {isFirstRunSetup ? 'Create Admin Password' : 'Admin Verification Login'}
                </h3>
                <p className="text-xs text-[#4B5563] dark:text-slate-300 mt-1 leading-relaxed">
                  {isFirstRunSetup
                    ? 'First-time setup: create a strong admin password (8+ chars). It is hashed securely on the server. You can also override it anytime via ADMIN_PASSWORD in Settings → Secrets.'
                    : 'Enter your admin password to review pending eSewa transaction codes, inspect screenshots, and approve Pro unlocks.'}
                </p>
              </div>

              <form onSubmit={(e) => void handleAuthSubmit(e)} className="space-y-3">
                <input
                  type="password"
                  required
                  minLength={isFirstRunSetup ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isFirstRunSetup ? 'Set admin password (min 8 chars)' : 'Admin password'}
                  aria-label="Admin password"
                  className="w-full rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-sm text-[#111827] dark:text-white px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
                {authError && (
                  <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#3A1618] border border-[#FECACA] dark:border-[#EF4444]/30 px-3 py-2 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                    {authError}
                  </div>
                )}
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer disabled:opacity-60"
                >
                  {authLoading
                    ? 'Verifying…'
                    : isFirstRunSetup
                      ? 'Save Password & Open Admin Panel'
                      : 'Unlock Admin Panel'}
                </button>
              </form>
            </div>
          </div>
        ) : (
          /* Authenticated Admin Workspace */
          <div className="p-5 sm:p-6 space-y-5">
            {/* Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4">
                <div className="text-xs text-[#6B7280] dark:text-slate-400">Pending Review</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#D97706] dark:text-[#FBBF24]">
                  {counts.pending}
                </div>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4">
                <div className="text-xs text-[#6B7280] dark:text-slate-400">Approved Payments</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#059669] dark:text-[#10B981]">
                  {counts.approved}
                </div>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4">
                <div className="text-xs text-[#6B7280] dark:text-slate-400">Verified Revenue</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#111827] dark:text-white">
                  Rs {counts.approvedRevenueNpr.toLocaleString()}
                </div>
              </div>
              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4">
                <div className="text-xs text-[#6B7280] dark:text-slate-400">Active Pro Accounts</div>
                <div className="mt-1 font-display text-2xl font-bold tabular-nums text-[#2563EB] dark:text-[#38BDF8]">
                  {counts.proUsersCount}
                </div>
              </div>
            </div>

            {/* Tabs & Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('payments')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeTab === 'payments'
                      ? 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]'
                      : 'bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  Payment Queue ({counts.all})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('pro')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeTab === 'pro'
                      ? 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]'
                      : 'bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  Unlocked Pro Users ({counts.proUsersCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('plans')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeTab === 'plans'
                      ? 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]'
                      : 'bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  Plans &amp; Limits ({adminPlans.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('audit')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeTab === 'audit'
                      ? 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]'
                      : 'bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  Audit Log ({auditRows.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('community')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    activeTab === 'community'
                      ? 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]'
                      : 'bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  Events, Certs &amp; Email
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  void loadPayments();
                  void loadPlansAndAudit();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white cursor-pointer self-start"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {panelError && (
              <div className="rounded-xl bg-[#FEF2F2] dark:bg-[#3A1618] border border-[#FECACA] dark:border-[#EF4444]/30 px-3 py-2 text-xs text-[#991B1B] dark:text-[#FCA5A5]">
                {panelError}
              </div>
            )}

            {activeTab === 'payments' ? (
              <>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['pending', 'approved', 'rejected', 'all'] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStatusFilter(s)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer border ${
                          statusFilter === s
                            ? 'bg-[#2563EB] dark:bg-[#10B981] text-white dark:text-[#0B1021] border-transparent'
                            : 'bg-white dark:bg-[#131A33] border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
                        }`}
                      >
                        {s} ({counts[s]})
                      </button>
                    ))}
                  </div>
                  <div className="relative flex-1 min-w-[200px]">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search email, code, or plan…"
                      className="w-full rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] pl-8 pr-3 py-1.5 text-xs text-[#111827] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    />
                  </div>
                </div>

                {/* Queue List */}
                <div className="space-y-3">
                  {payments.length === 0 ? (
                    <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-10 text-center text-xs text-[#6B7280] dark:text-slate-400">
                      No {statusFilter === 'all' ? '' : statusFilter} eSewa submissions yet.
                    </div>
                  ) : (
                    payments.map((row) => (
                      <div
                        key={row.id}
                        className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono font-bold text-[#111827] dark:text-white bg-slate-100 dark:bg-white/10 px-2 py-0.5 rounded-md">
                              {row.transaction_code}
                            </span>
                            <span className="font-mono font-bold text-[#059669] dark:text-[#10B981]">
                              Rs {row.amount_npr.toLocaleString()}
                            </span>
                            <span className="text-[#4B5563] dark:text-slate-300 font-medium">
                              {row.plan_name}
                            </span>
                            <span
                              className={`text-[11px] font-semibold capitalize ${
                                row.status === 'approved'
                                  ? 'text-[#059669] dark:text-[#10B981]'
                                  : row.status === 'rejected'
                                    ? 'text-[#DC2626] dark:text-[#F87171]'
                                    : 'text-[#D97706] dark:text-[#FBBF24]'
                              }`}
                            >
                              · {row.status}
                            </span>
                          </div>
                          <div className="text-xs text-[#111827] dark:text-slate-200 font-medium truncate">
                            {row.user_email}
                          </div>
                          <div className="text-[11px] text-[#6B7280] dark:text-slate-400">
                            Submitted {new Date(row.created_at).toLocaleString()}
                            {row.review_note ? ` · ${row.review_note}` : ''}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {row.has_screenshot && (
                            <button
                              type="button"
                              onClick={() => void handleViewScreenshot(row)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" /> Screenshot
                            </button>
                          )}

                          {row.status !== 'approved' && (
                            <button
                              type="button"
                              disabled={actionId === row.id}
                              onClick={() => void handleAction(row.id, 'approve')}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {actionId === row.id ? 'Updating…' : 'Approve & Unlock Pro'}
                            </button>
                          )}

                          {row.status === 'pending' && (
                            <button
                              type="button"
                              disabled={actionId === row.id}
                              onClick={() => void handleAction(row.id, 'reject')}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#FECACA] dark:border-[#EF4444]/40 text-[#DC2626] dark:text-[#FCA5A5] text-xs font-semibold hover:bg-[#FEF2F2] dark:hover:bg-[#3A1618] cursor-pointer disabled:opacity-60"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : activeTab === 'plans' ? (
              <div className="space-y-4">
                {planMessage && (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-200">
                    {planMessage}
                  </div>
                )}
                {adminPlans.map((plan, idx) => (
                  <div
                    key={plan.id}
                    className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-bold text-[#111827] dark:text-white">
                          {plan.name} <span className="font-mono text-[11px] text-[#6B7280]">({plan.id})</span>
                        </div>
                        <div className="text-[11px] text-[#6B7280] dark:text-slate-400">{plan.tagline}</div>
                      </div>
                      <button
                        type="button"
                        disabled={savingPlanId === plan.id}
                        onClick={() => void handleUpdatePlan(plan)}
                        className="px-3.5 py-1.5 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {savingPlanId === plan.id ? 'Saving…' : 'Save Changes'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#6B7280]">Monthly NPR</span>
                        <input
                          type="number"
                          min={0}
                          value={plan.priceMonthlyNpr}
                          onChange={(e) => {
                            const next = [...adminPlans];
                            next[idx] = { ...plan, priceMonthlyNpr: Number(e.target.value) || 0 };
                            setAdminPlans(next);
                          }}
                          className="w-full font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-1.5"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#6B7280]">Yearly NPR</span>
                        <input
                          type="number"
                          min={0}
                          value={plan.priceYearlyNpr}
                          onChange={(e) => {
                            const next = [...adminPlans];
                            next[idx] = { ...plan, priceYearlyNpr: Number(e.target.value) || 0 };
                            setAdminPlans(next);
                          }}
                          className="w-full font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-1.5"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#6B7280]">AI Tutor / day</span>
                        <input
                          type="number"
                          min={0}
                          value={plan.limits.aiMessagesPerDay}
                          onChange={(e) => {
                            const next = [...adminPlans];
                            next[idx] = {
                              ...plan,
                              limits: { ...plan.limits, aiMessagesPerDay: Number(e.target.value) || 0 },
                            };
                            setAdminPlans(next);
                          }}
                          className="w-full font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-1.5"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#6B7280]">Quizzes / day</span>
                        <input
                          type="number"
                          min={0}
                          value={plan.limits.quizGenerationsPerDay}
                          onChange={(e) => {
                            const next = [...adminPlans];
                            next[idx] = {
                              ...plan,
                              limits: { ...plan.limits, quizGenerationsPerDay: Number(e.target.value) || 0 },
                            };
                            setAdminPlans(next);
                          }}
                          className="w-full font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-1.5"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#6B7280]">Checks / day</span>
                        <input
                          type="number"
                          min={0}
                          value={plan.limits.answerChecksPerDay}
                          onChange={(e) => {
                            const next = [...adminPlans];
                            next[idx] = {
                              ...plan,
                              limits: { ...plan.limits, answerChecksPerDay: Number(e.target.value) || 0 },
                            };
                            setAdminPlans(next);
                          }}
                          className="w-full font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-1.5"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#6B7280]">Podcasts / day</span>
                        <input
                          type="number"
                          min={0}
                          value={plan.limits.podcastsPerDay}
                          onChange={(e) => {
                            const next = [...adminPlans];
                            next[idx] = {
                              ...plan,
                              limits: { ...plan.limits, podcastsPerDay: Number(e.target.value) || 0 },
                            };
                            setAdminPlans(next);
                          }}
                          className="w-full font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-1.5"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] text-[#6B7280]">Storage (MB)</span>
                        <input
                          type="number"
                          min={0}
                          value={plan.limits.storageMb}
                          onChange={(e) => {
                            const next = [...adminPlans];
                            next[idx] = {
                              ...plan,
                              limits: { ...plan.limits, storageMb: Number(e.target.value) || 0 },
                            };
                            setAdminPlans(next);
                          }}
                          className="w-full font-mono rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] px-2.5 py-1.5"
                        />
                      </label>
                      <div className="flex flex-col justify-end gap-1.5">
                        <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={plan.enabled}
                            onChange={(e) => {
                              const next = [...adminPlans];
                              next[idx] = { ...plan, enabled: e.target.checked };
                              setAdminPlans(next);
                            }}
                          />
                          Enabled
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={plan.availableNow}
                            onChange={(e) => {
                              const next = [...adminPlans];
                              next[idx] = { ...plan, availableNow: e.target.checked };
                              setAdminPlans(next);
                            }}
                          />
                          Available now
                        </label>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : activeTab === 'audit' ? (
              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 overflow-hidden">
                {auditRows.length === 0 ? (
                  <div className="p-10 text-center text-xs text-[#6B7280] dark:text-slate-400">
                    No subscription or plan audit events recorded yet.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-white/10 text-[#6B7280] dark:text-slate-400">
                          <th className="py-3 px-4 font-medium">Time</th>
                          <th className="py-3 px-4 font-medium">Action</th>
                          <th className="py-3 px-4 font-medium">Target</th>
                          <th className="py-3 px-4 font-medium">Summary</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                        {auditRows.map((row) => (
                          <tr key={row.id}>
                            <td className="py-2.5 px-4 font-mono text-[11px] text-[#6B7280] whitespace-nowrap">
                              {new Date(row.timestamp).toLocaleString()}
                            </td>
                            <td className="py-2.5 px-4 font-mono font-semibold">{row.action}</td>
                            <td className="py-2.5 px-4">{row.target}</td>
                            <td className="py-2.5 px-4 text-[#4B5563] dark:text-slate-300">{row.summary}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : activeTab === 'community' ? (
              <AdminCommunityEmailPanel token={token} />
            ) : (
              /* Unlocked Pro Accounts List */
              <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 overflow-hidden">
                {proUsers.length === 0 ? (
                  <div className="p-10 text-center text-xs text-[#6B7280] dark:text-slate-400">
                    No Pro accounts unlocked yet. Approve a pending eSewa submission to unlock Pro automatically.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 dark:border-white/10 text-[#6B7280] dark:text-slate-400">
                          <th className="py-3 px-4 font-medium">User Email</th>
                          <th className="py-3 px-4 font-medium">Plan</th>
                          <th className="py-3 px-4 font-medium">Status</th>
                          <th className="py-3 px-4 font-medium">Unlocked At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                        {proUsers.map((u) => (
                          <tr key={u.email}>
                            <td className="py-3 px-4 font-medium text-[#111827] dark:text-white">
                              {u.email}
                            </td>
                            <td className="py-3 px-4 text-[#374151] dark:text-slate-200">
                              {u.pro_plan || 'Pro'}
                            </td>
                            <td className="py-3 px-4 font-semibold text-[#059669] dark:text-[#10B981]">
                              Pro Active
                            </td>
                            <td className="py-3 px-4 text-[#6B7280] dark:text-slate-400 font-mono">
                              {new Date(u.updated_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Screenshot Preview Lightbox */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80"
          onClick={(e) => {
            e.stopPropagation();
            URL.revokeObjectURL(previewUrl);
            setPreviewUrl(null);
          }}
        >
          <div
            className="max-w-lg w-full rounded-3xl bg-white dark:bg-[#131A33] p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="text-xs font-mono font-semibold text-[#111827] dark:text-white truncate">
                {previewTitle}
              </div>
              <button
                type="button"
                onClick={() => {
                  URL.revokeObjectURL(previewUrl);
                  setPreviewUrl(null);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={previewUrl}
              alt="Submitted eSewa payment screenshot"
              className="w-full max-h-[70vh] object-contain rounded-2xl bg-slate-50 dark:bg-[#0B1021]"
            />
          </div>
        </div>
      )}
    </div>
  );
}

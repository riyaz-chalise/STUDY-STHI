import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Lock, Loader2, Save } from 'lucide-react';

interface Prefs {
  accountSecurity: true;
  learningReminders: boolean;
  eventAnnouncements: boolean;
  communityNotifications: boolean;
  productUpdates: boolean;
  marketingEmails: boolean;
}

interface NotificationPreferencesPanelProps {
  studentUid?: string | null;
}

export function NotificationPreferencesPanel({ studentUid }: NotificationPreferencesPanelProps) {
  const [prefs, setPrefs] = useState<Prefs>({
    accountSecurity: true,
    learningReminders: false,
    eventAnnouncements: true,
    communityNotifications: true,
    productUpdates: false,
    marketingEmails: false,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!studentUid) return;
    let active = true;
    setLoading(true);
    fetch('/api/notifications/preferences', {
      headers: { 'x-student-uid': studentUid },
    })
      .then((r) => r.json())
      .then((data) => {
        if (active && data?.preferences) {
          setPrefs({
            accountSecurity: true,
            learningReminders: Boolean(data.preferences.learningReminders),
            eventAnnouncements: Boolean(data.preferences.eventAnnouncements),
            communityNotifications: Boolean(data.preferences.communityNotifications),
            productUpdates: Boolean(data.preferences.productUpdates),
            marketingEmails: Boolean(data.preferences.marketingEmails),
          });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [studentUid]);

  const handleSave = async () => {
    if (!studentUid) {
      setError('Sign in to save your email and notification preferences.');
      return;
    }
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const resp = await fetch('/api/notifications/preferences', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-student-uid': studentUid,
        },
        body: JSON.stringify(prefs),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Could not save preferences.');
      } else {
        setNotice('Notification preferences saved.');
      }
    } catch {
      setError('Network error while saving preferences.');
    } finally {
      setSaving(false);
    }
  };

  const toggleRows: { key: Exclude<keyof Prefs, 'accountSecurity'>; label: string; desc: string }[] = [
    {
      key: 'learningReminders',
      label: 'Study Plan Reminders',
      desc: 'Gentle optional reminders when you ask us to nudge you back to your plan.',
    },
    {
      key: 'eventAnnouncements',
      label: 'Events & Certificate Updates',
      desc: 'Registration confirmations, submission updates, and certificate ready alerts.',
    },
    {
      key: 'communityNotifications',
      label: 'Community Replies & Updates',
      desc: 'Replies to your questions, helpful notes, and moderation updates on your posts.',
    },
    {
      key: 'productUpdates',
      label: 'Platform Updates',
      desc: 'Occasional summaries of new Study Sathi learning features.',
    },
    {
      key: 'marketingEmails',
      label: 'Optional Promotional Emails',
      desc: 'Opt-in only. Off by default and completely separate from essential account emails.',
    },
  ];

  return (
    <div className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24]">
            <Bell className="w-4 h-4" />
            Email &amp; Notification Preferences
          </div>
          <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white mt-1">
            Control what we send you
          </h3>
          <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
            You stay in charge. Optional emails are never forced, and essential security emails remain separate.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="py-6 flex items-center gap-2 text-xs text-[#6B7280] dark:text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading preferences...
        </div>
      ) : (
        <div className="space-y-3">
          {/* Essential security row */}
          <div className="flex items-start justify-between gap-4 rounded-2xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-4">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#111827] dark:text-white">
                <Lock className="w-3.5 h-3.5 text-[#059669] dark:text-[#10B981]" />
                Account &amp; Security Emails (Essential)
              </div>
              <p className="text-[11px] text-[#6B7280] dark:text-slate-400">
                Verification, password reset, security changes, and billing receipts. Always enabled for account safety.
              </p>
            </div>
            <span className="text-[11px] font-semibold text-[#059669] dark:text-[#10B981] whitespace-nowrap">
              Always On
            </span>
          </div>

          {toggleRows.map((row) => (
            <label
              key={row.key}
              className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 dark:border-white/10 p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-white/[0.03] transition-colors"
            >
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-[#111827] dark:text-white">{row.label}</div>
                <p className="text-[11px] text-[#6B7280] dark:text-slate-400">{row.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={prefs[row.key]}
                onChange={(e) => setPrefs((prev) => ({ ...prev, [row.key]: e.target.checked }))}
                className="mt-1 h-4 w-4 accent-[#2563EB] dark:accent-[#FBBF24] cursor-pointer"
              />
            </label>
          ))}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-1.5 text-xs text-[#059669] dark:text-[#10B981] font-medium">
          <CheckCircle2 className="w-4 h-4" />
          {notice}
        </div>
      )}
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

      <button
        type="button"
        disabled={saving}
        onClick={() => void handleSave()}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-60"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        Save Preferences
      </button>
    </div>
  );
}

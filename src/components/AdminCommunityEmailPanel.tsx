import { useEffect, useState } from 'react';
import {
  Award,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Mail,
  Megaphone,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';

interface AdminCommunityEmailPanelProps {
  token: string;
}

type SubTab = 'events' | 'certificates' | 'community' | 'email';

export function AdminCommunityEmailPanel({ token }: AdminCommunityEmailPanelProps) {
  const [subTab, setSubTab] = useState<SubTab>('events');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const [stats, setStats] = useState<Record<string, number>>({});
  const [events, setEvents] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [regs, setRegs] = useState<any[]>([]);
  const [certs, setCerts] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [posts, setPosts] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);

  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDesc, setNewEventDesc] = useState('');
  const [newEventOrg, setNewEventOrg] = useState('Study Sathi Team');
  const [newEventStatus, setNewEventStatus] = useState('draft');
  const [newEventStart, setNewEventStart] = useState('');
  const [newEventEnd, setNewEventEnd] = useState('');
  const [issuerName, setIssuerName] = useState('');

  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  const [emailSettings, setEmailSettings] = useState<any>(null);
  const [readiness, setReadiness] = useState<any>(null);
  const [ledger, setLedger] = useState<any[]>([]);
  const [ledgerSummary, setLedgerSummary] = useState<any>(null);
  const [testTo, setTestTo] = useState('');

  const authHeaders = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  const loadAll = async () => {
    setBusy(true);
    try {
      const [ovR, evR, certR, repR, annR, emR, ledR] = await Promise.all([
        fetch('/api/admin/community/overview', { headers: authHeaders }),
        fetch('/api/admin/events', { headers: authHeaders }),
        fetch('/api/admin/certificates', { headers: authHeaders }),
        fetch('/api/admin/community/reports', { headers: authHeaders }),
        fetch('/api/announcements'),
        fetch('/api/admin/notifications/settings', { headers: authHeaders }),
        fetch('/api/admin/notifications/ledger', { headers: authHeaders }),
      ]);
      const [ov, ev, ct, rp, an, em, ld] = await Promise.all([
        ovR.json(), evR.json(), certR.json(), repR.json(), annR.json(), emR.json(), ledR.json(),
      ]);
      if (ov.stats) setStats(ov.stats);
      if (Array.isArray(ev.events)) setEvents(ev.events);
      if (Array.isArray(ev.draftTemplates)) setTemplates(ev.draftTemplates);
      if (Array.isArray(ct.certificates)) setCerts(ct.certificates);
      if (Array.isArray(rp.reports)) setReports(rp.reports);
      if (Array.isArray(rp.posts)) setPosts(rp.posts);
      if (Array.isArray(an.announcements)) setAnnouncements(an.announcements);
      if (em.settings) {
        setEmailSettings(em.settings);
        if (!testTo && em.settings.adminEmail) setTestTo(em.settings.adminEmail);
      }
      if (em.readiness) setReadiness(em.readiness);
      if (Array.isArray(ld.entries)) setLedger(ld.entries);
      if (ld.summary) setLedgerSummary(ld.summary);
    } catch {
      setErr('Could not load admin control centre data.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, [token]);

  const loadRegs = async (eventId: string) => {
    setSelectedEventId(eventId);
    const resp = await fetch(`/api/admin/events/${encodeURIComponent(eventId)}/registrations`, { headers: authHeaders });
    const data = await resp.json();
    setRegs(Array.isArray(data.registrations) ? data.registrations : []);
  };

  const createEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null); setMsg(null);
    const resp = await fetch('/api/admin/events', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        title: newEventTitle,
        description: newEventDesc,
        organizerName: newEventOrg,
        status: newEventStatus,
        startsAt: newEventStart,
        endsAt: newEventEnd,
      }),
    });
    const data = await resp.json();
    if (!resp.ok) setErr(data.error || 'Could not create event.');
    else {
      setMsg(`Saved event "${data.event.title}" (${data.event.status}).`);
      setNewEventTitle(''); setNewEventDesc('');
      await loadAll();
    }
  };

  const updateEventStatus = async (eventId: string, status: string) => {
    const resp = await fetch(`/api/admin/events/${encodeURIComponent(eventId)}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ status }),
    });
    if (resp.ok) {
      setMsg(`Event status updated to ${status}.`);
      await loadAll();
    }
  };

  const verifyReg = async (eventId: string, regId: string, verified: boolean) => {
    const resp = await fetch(`/api/admin/events/${encodeURIComponent(eventId)}/registrations/${encodeURIComponent(regId)}/verify`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ verified, reviewStatus: verified ? 'approved' : 'pending' }),
    });
    if (resp.ok) {
      setMsg(verified ? 'Participant verified.' : 'Verification removed.');
      await loadRegs(eventId);
    }
  };

  const issueCert = async (eventId: string, registrationId: string) => {
    setErr(null); setMsg(null);
    const resp = await fetch('/api/admin/certificates/issue', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        eventId,
        registrationId,
        issuerName: issuerName.trim(),
        issuerTitle: 'Authorized Event Coordinator',
        certificateType: 'participation',
      }),
    });
    const data = await resp.json();
    if (!resp.ok) setErr(data.error || 'Could not issue certificate.');
    else {
      setMsg(`Issued certificate ${data.certificate.certId}.`);
      await loadAll();
    }
  };

  const revokeCert = async (certId: string) => {
    const resp = await fetch(`/api/admin/certificates/${encodeURIComponent(certId)}/revoke`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ reason: 'Revoked by authorized administrator.' }),
    });
    if (resp.ok) {
      setMsg(`Revoked certificate ${certId}.`);
      await loadAll();
    }
  };

  const publishAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const resp = await fetch('/api/admin/announcements', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ title: annTitle, body: annBody, category: 'update' }),
    });
    const data = await resp.json();
    if (!resp.ok) setErr(data.error || 'Could not publish announcement.');
    else {
      setAnnTitle(''); setAnnBody('');
      setMsg('Announcement published.');
      await loadAll();
    }
  };

  const deleteAnnouncement = async (id: string) => {
    await fetch(`/api/admin/announcements/${encodeURIComponent(id)}`, { method: 'DELETE', headers: authHeaders });
    await loadAll();
  };

  const saveEmailSettings = async () => {
    setErr(null); setMsg(null);
    const resp = await fetch('/api/admin/notifications/settings', {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify(emailSettings),
    });
    const data = await resp.json();
    if (!resp.ok) setErr(data.error || 'Could not save notification settings.');
    else {
      setEmailSettings(data.settings);
      setMsg('Admin email notification settings saved.');
    }
  };

  const sendTestEmail = async () => {
    setErr(null); setMsg(null);
    const resp = await fetch('/api/admin/notifications/test', {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ to: testTo }),
    });
    const data = await resp.json();
    if (resp.ok) setMsg(`Test email sent via Resend (ID: ${data.entry?.providerMessageId || 'confirmed'}).`);
    else setErr(data.entry?.failureReason || data.error || 'Test email did not send.');
    await loadAll();
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Real Analytics Only */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          { label: 'Published Events', val: stats.publishedEvents ?? 0 },
          { label: 'Community Posts', val: stats.totalPosts ?? 0 },
          { label: 'Open Reports', val: stats.openReports ?? 0 },
          { label: 'Valid Certificates', val: stats.validCertificates ?? 0 },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-3">
            <div className="text-[10px] text-[#6B7280] dark:text-slate-400">{kpi.label}</div>
            <div className="font-mono text-lg font-bold text-[#111827] dark:text-white mt-0.5">{kpi.val}</div>
          </div>
        ))}
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-white/10 pb-3">
        {[
          { id: 'events' as const, label: '2027 Events', icon: CalendarDays },
          { id: 'certificates' as const, label: 'Certificates', icon: Award },
          { id: 'community' as const, label: 'Community & News', icon: Megaphone },
          { id: 'email' as const, label: 'Resend Email', icon: Mail },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
              subTab === t.id
                ? 'bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]'
                : 'border border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
            }`}
          >
            <t.icon className="w-3.5 h-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {busy && (
        <div className="flex items-center gap-2 text-[#6B7280]">
          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading...
        </div>
      )}
      {msg && <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 px-3 py-2 text-[#059669] dark:text-[#10B981] font-medium">{msg}</div>}
      {err && <div className="rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 px-3 py-2 text-red-700 dark:text-red-300 font-medium">{err}</div>}

      {/* EVENTS TAB */}
      {subTab === 'events' && (
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="font-bold text-[#111827] dark:text-white">Load 2027 Concept Template (stays Draft until published)</div>
            <div className="flex flex-wrap gap-1.5">
              {templates.map((tpl) => (
                <button
                  key={tpl.templateKey}
                  type="button"
                  onClick={() => {
                    setNewEventTitle(tpl.title);
                    setNewEventDesc(tpl.description);
                    setNewEventStatus('draft');
                  }}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1021] hover:border-[#2563EB] cursor-pointer"
                >
                  {tpl.title}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={(e) => void createEvent(e)} className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-2.5 bg-[#F8F9FA] dark:bg-[#0B1021]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input required value={newEventTitle} onChange={(e) => setNewEventTitle(e.target.value)} placeholder="Event title" className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33]" />
              <input value={newEventOrg} onChange={(e) => setNewEventOrg(e.target.value)} placeholder="Confirmed organizer name" className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33]" />
              <input value={newEventStart} onChange={(e) => setNewEventStart(e.target.value)} placeholder="Start date (e.g. 2027-03-10)" className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33]" />
              <select value={newEventStatus} onChange={(e) => setNewEventStatus(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33]">
                <option value="draft">Draft (hidden)</option>
                <option value="upcoming">Upcoming</option>
                <option value="registration_open">Registration Open</option>
                <option value="registration_closed">Registration Closed</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <textarea required rows={2} value={newEventDesc} onChange={(e) => setNewEventDesc(e.target.value)} placeholder="Event description, rules, and eligibility" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33]" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] font-semibold cursor-pointer">
              Save Event
            </button>
          </form>

          <div className="space-y-2">
            {events.length === 0 ? (
              <p className="text-[#6B7280]">No events created yet.</p>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="rounded-xl border border-slate-200 dark:border-white/10 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{ev.title}</div>
                    <div className="text-[11px] text-[#6B7280]">
                      {ev.status} · {ev.registrationCount} registered · {ev.submissionCount} submitted
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={ev.status}
                      onChange={(e) => void updateEventStatus(ev.id, e.target.value)}
                      className="px-2 py-1 rounded border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1021]"
                    >
                      <option value="draft">draft</option>
                      <option value="upcoming">upcoming</option>
                      <option value="registration_open">registration_open</option>
                      <option value="registration_closed">registration_closed</option>
                      <option value="ongoing">ongoing</option>
                      <option value="completed">completed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                    <button type="button" onClick={() => void loadRegs(ev.id)} className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/15 font-semibold cursor-pointer">
                      Registrations
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {selectedEventId && (
            <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold">Registrations &amp; Certificate Issuance</div>
                <input
                  value={issuerName}
                  onChange={(e) => setIssuerName(e.target.value)}
                  placeholder="Authorized issuer name (required to issue)"
                  className="px-2.5 py-1 rounded border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1021] w-64"
                />
              </div>
              {regs.length === 0 ? (
                <p className="text-[#6B7280]">No registrations yet for this event.</p>
              ) : (
                regs.map((r) => (
                  <div key={r.id} className="rounded-lg bg-[#F8F9FA] dark:bg-[#0B1021] p-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold">{r.displayName} (Cert: {r.certificateName})</div>
                      <div className="text-[11px] text-[#6B7280]">
                        {r.participationVerified ? 'Verified participant' : 'Not yet verified'}
                        {r.submission ? ` · Submission: ${r.submission.title}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void verifyReg(selectedEventId, r.id, !r.participationVerified)}
                        className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold cursor-pointer"
                      >
                        {r.participationVerified ? 'Unverify' : 'Verify Participation'}
                      </button>
                      {r.participationVerified && (
                        <button
                          type="button"
                          onClick={() => void issueCert(selectedEventId, r.id)}
                          className="px-2.5 py-1 rounded bg-[#2563EB] text-white font-semibold cursor-pointer"
                        >
                          Issue Cert
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* CERTIFICATES TAB */}
      {subTab === 'certificates' && (
        <div className="space-y-2.5">
          {certs.length === 0 ? (
            <p className="text-[#6B7280]">No certificates have been issued yet. Verify a participant under 2027 Events first.</p>
          ) : (
            certs.map((c) => (
              <div key={c.certId} className="rounded-xl border border-slate-200 dark:border-white/10 p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono font-bold text-[#2563EB] dark:text-[#FBBF24]">{c.certId}</div>
                  <div>{c.recipientName} — {c.eventTitle} ({c.status})</div>
                </div>
                {c.status === 'valid' && (
                  <button
                    type="button"
                    onClick={() => void revokeCert(c.certId)}
                    className="px-3 py-1 rounded-lg bg-red-600 text-white font-semibold cursor-pointer"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* COMMUNITY & ANNOUNCEMENTS TAB */}
      {subTab === 'community' && (
        <div className="space-y-4">
          <form onSubmit={(e) => void publishAnnouncement(e)} className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-2.5 bg-[#F8F9FA] dark:bg-[#0B1021]">
            <div className="font-bold">Publish Official Announcement</div>
            <input required value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Announcement title" className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33]" />
            <textarea required rows={2} value={annBody} onChange={(e) => setAnnBody(e.target.value)} placeholder="Announcement message..." className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33]" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] font-semibold cursor-pointer">
              Publish
            </button>
          </form>

          <div className="space-y-2">
            <div className="font-bold">Published Announcements ({announcements.length})</div>
            {announcements.map((a) => (
              <div key={a.id} className="rounded-xl border border-slate-200 dark:border-white/10 p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold">{a.title}</div>
                  <div className="text-[11px] text-[#6B7280]">{new Date(a.publishedAt).toLocaleDateString()}</div>
                </div>
                <button type="button" onClick={() => void deleteAnnouncement(a.id)} className="text-red-500 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="font-bold">Open Reports ({reports.filter((r) => r.status === 'open').length})</div>
            {reports.length === 0 ? (
              <p className="text-[#6B7280]">No community reports yet.</p>
            ) : (
              reports.map((r) => (
                <div key={r.id} className="rounded-xl border border-slate-200 dark:border-white/10 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold flex items-center gap-1"><ShieldAlert className="w-3.5 h-3.5 text-amber-500" /> {r.reason}</div>
                    <div className="text-[11px] text-[#6B7280]">Post: {r.postId} · Status: {r.status}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/community/posts/${encodeURIComponent(r.postId)}/moderate`, {
                          method: 'POST', headers: authHeaders, body: JSON.stringify({ hidden: true, note: r.reason }),
                        });
                        await fetch(`/api/admin/community/reports/${encodeURIComponent(r.id)}/resolve`, {
                          method: 'POST', headers: authHeaders, body: JSON.stringify({ status: 'resolved', note: 'Post hidden' }),
                        });
                        await loadAll();
                      }}
                      className="px-2.5 py-1 rounded bg-red-600 text-white font-semibold cursor-pointer"
                    >
                      Hide Post
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await fetch(`/api/admin/community/reports/${encodeURIComponent(r.id)}/resolve`, {
                          method: 'POST', headers: authHeaders, body: JSON.stringify({ status: 'dismissed' }),
                        });
                        await loadAll();
                      }}
                      className="px-2.5 py-1 rounded border font-semibold cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
          {posts.length > 0 && (
            <div className="text-[11px] text-[#6B7280]">Total stored community posts: {posts.length}</div>
          )}
        </div>
      )}

      {/* RESEND EMAIL TAB */}
      {subTab === 'email' && emailSettings && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-2 bg-[#F8F9FA] dark:bg-[#0B1021]">
            <div className="font-bold">Resend Integration Readiness</div>
            <div className="flex flex-wrap gap-3 text-[11px]">
              <span className={readiness?.resendConfigured ? 'text-[#059669] font-semibold' : 'text-amber-600 font-semibold'}>
                RESEND_API_KEY: {readiness?.resendConfigured ? 'Configured' : 'Missing'}
              </span>
              <span className={readiness?.fromEmailConfigured ? 'text-[#059669] font-semibold' : 'text-amber-600 font-semibold'}>
                Sender Email: {readiness?.fromEmailConfigured ? 'Configured' : 'Missing'}
              </span>
              <span className={readiness?.adminEmailConfigured ? 'text-[#059669] font-semibold' : 'text-amber-600 font-semibold'}>
                Admin Email: {readiness?.adminEmailConfigured ? 'Configured' : 'Missing'}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 space-y-3">
            <label className="block space-y-1">
              <span className="font-bold">Admin Notification Email</span>
              <input
                type="email"
                value={emailSettings.adminEmail || ''}
                onChange={(e) => setEmailSettings({ ...emailSettings, adminEmail: e.target.value })}
                placeholder="admin@yourdomain.com"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021]"
              />
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {Object.keys(emailSettings.alerts || {}).map((k) => (
                <label key={k} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(emailSettings.alerts[k])}
                    onChange={(e) =>
                      setEmailSettings({
                        ...emailSettings,
                        alerts: { ...emailSettings.alerts, [k]: e.target.checked },
                      })
                    }
                  />
                  <span className="capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                </label>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={emailSettings.activitySummaryFrequency}
                onChange={(e) => setEmailSettings({ ...emailSettings, activitySummaryFrequency: e.target.value })}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021]"
              >
                <option value="off">Activity summary: Off</option>
                <option value="daily">Activity summary: Daily</option>
                <option value="weekly">Activity summary: Weekly</option>
              </select>
              <button type="button" onClick={() => void saveEmailSettings()} className="px-4 py-1.5 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] font-semibold cursor-pointer">
                Save Settings
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              type="email"
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
              placeholder="Send real test email to..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1021]"
            />
            <button type="button" onClick={() => void sendTestEmail()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] text-white font-semibold cursor-pointer">
              <Send className="w-3.5 h-3.5" /> Send Test Email
            </button>
          </div>

          {ledgerSummary && (
            <div className="text-[11px] text-[#6B7280] flex flex-wrap gap-3">
              <span>Total: {ledgerSummary.total}</span>
              <span className="text-[#059669]">Sent: {ledgerSummary.sent}</span>
              <span className="text-red-500">Failed: {ledgerSummary.failed}</span>
              <span>Unconfigured: {ledgerSummary.skippedUnconfigured}</span>
              <span>Duplicates Blocked: {ledgerSummary.duplicateBlocked}</span>
            </div>
          )}

          <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-white/10 rounded-xl border border-slate-200 dark:border-white/10">
            {ledger.length === 0 ? (
              <div className="p-4 text-center text-[#6B7280]">No email events logged yet.</div>
            ) : (
              ledger.slice(0, 20).map((item) => (
                <div key={item.id} className="px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                  <div className="truncate">
                    <span className="font-mono font-semibold">{item.eventType}</span> → {item.recipient}
                  </div>
                  <span className={item.status === 'sent' ? 'text-[#059669] font-semibold' : 'text-amber-600 font-semibold'}>
                    {item.status === 'sent' && <CheckCircle2 className="w-3 h-3 inline mr-1" />}
                    {item.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

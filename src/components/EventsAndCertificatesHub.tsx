import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Award,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Printer,
  Send,
  ShieldCheck,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';

interface EventItem {
  id: string;
  title: string;
  description: string;
  category: string;
  organizerName: string;
  eligibility: string;
  rules: string;
  participationInstructions: string;
  submissionRequirements: string;
  registrationOpenAt: string;
  registrationCloseAt: string;
  startsAt: string;
  endsAt: string;
  certificateEnabled: boolean;
  certificateType: string;
  resultsSummary: string;
  status: string;
  registrationCount: number;
}

interface RegistrationItem {
  id: string;
  eventId: string;
  displayName: string;
  certificateName: string;
  participationVerified: boolean;
  registeredAt: string;
  submission?: {
    title: string;
    summary: string;
    link?: string;
    reviewStatus: string;
    reviewNote?: string;
  };
  event: EventItem | null;
}

interface CertificateItem {
  certId: string;
  eventTitle: string;
  recipientName: string;
  certificateType: string;
  achievementNote: string;
  issuerName: string;
  issuerTitle: string;
  issuerOrg: string;
  issuedAt: string;
  status: 'valid' | 'revoked';
  verificationUrl: string;
}

interface EventsAndCertificatesHubProps {
  studentUid?: string | null;
  defaultDisplayName?: string;
  defaultGradeBand?: string;
  onOpenVerify?: (certId?: string) => void;
}

function CertificateQr({ url }: { url: string }) {
  const [dataUrl, setDataUrl] = useState<string>('');
  useEffect(() => {
    QRCode.toDataURL(url, { width: 120, margin: 1 })
      .then(setDataUrl)
      .catch(() => setDataUrl(''));
  }, [url]);
  if (!dataUrl) return null;
  return <img src={dataUrl} alt="QR code for certificate verification" className="w-24 h-24 rounded-lg border border-slate-200 bg-white p-1" />;
}

export function EventsAndCertificatesHub({
  studentUid,
  defaultDisplayName = '',
  defaultGradeBand = '9-10',
  onOpenVerify,
}: EventsAndCertificatesHubProps) {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [myRegs, setMyRegs] = useState<RegistrationItem[]>([]);
  const [myCerts, setMyCerts] = useState<CertificateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [submitEventId, setSubmitEventId] = useState<string | null>(null);
  const [previewCert, setPreviewCert] = useState<CertificateItem | null>(null);

  const [displayName, setDisplayName] = useState(defaultDisplayName);
  const [certName, setCertName] = useState(defaultDisplayName);
  const [regNotes, setRegNotes] = useState('');
  const [subTitle, setSubTitle] = useState('');
  const [subSummary, setSubSummary] = useState('');
  const [subLink, setSubLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const headers: Record<string, string> = studentUid ? { 'x-student-uid': studentUid } : {};

  const loadData = async () => {
    setLoading(true);
    try {
      const [evResp, regResp, certResp] = await Promise.all([
        fetch('/api/events'),
        fetch('/api/events/my/registrations', { headers }),
        fetch('/api/certificates/my', { headers }),
      ]);
      const evData = await evResp.json();
      const regData = await regResp.json();
      const certData = await certResp.json();
      setEvents(Array.isArray(evData.events) ? evData.events : []);
      setMyRegs(Array.isArray(regData.registrations) ? regData.registrations : []);
      setMyCerts(Array.isArray(certData.certificates) ? certData.certificates : []);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [studentUid]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      const resp = await fetch(`/api/events/${encodeURIComponent(selectedEvent.id)}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          displayName,
          certificateName: certName || displayName,
          gradeBand: defaultGradeBand,
          notes: regNotes,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Could not complete registration.');
        return;
      }
      setSelectedEvent(null);
      setRegNotes('');
      setFeedback('Registration confirmed! Your preferred certificate name has been saved.');
      await loadData();
    } catch {
      setError('Network error while registering.');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitEventId) return;
    setBusy(true);
    setError(null);
    try {
      const resp = await fetch(`/api/events/${encodeURIComponent(submitEventId)}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          title: subTitle,
          summary: subSummary,
          link: subLink || undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setError(data.error || 'Could not send submission.');
        return;
      }
      setSubmitEventId(null);
      setSubTitle('');
      setSubSummary('');
      setSubLink('');
      setFeedback('Submission received and queued for organizer review.');
      await loadData();
    } catch {
      setError('Network error while submitting.');
    } finally {
      setBusy(false);
    }
  };

  const registeredSet = new Set(myRegs.map((r) => r.eventId));

  return (
    <div className="max-w-[1100px] mx-auto space-y-8">
      <div className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24]">
            <CalendarDays className="w-4 h-4" />
            Study Sathi 2027 · Events &amp; Digital Certificates
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
            Confirmed Events, Challenges &amp; Certificates
          </h2>
          <p className="text-xs sm:text-sm text-[#4B5563] dark:text-slate-300">
            Only events officially approved and published by an authorized Study Sathi coordinator appear here. Certificates are issued only after verified participation.
          </p>
        </div>

        {onOpenVerify && (
          <button
            type="button"
            onClick={() => onOpenVerify()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white whitespace-nowrap cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4 text-[#059669] dark:text-[#10B981]" />
            Verify a Certificate
          </button>
        )}
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 px-4 py-2.5 text-xs font-medium text-[#059669] dark:text-[#10B981]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-500/30 px-4 py-2.5 text-xs font-medium text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Published Events */}
      <section className="space-y-4">
        <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">Published Events</h3>
        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#6B7280]">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading events...
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#131A33] p-10 text-center space-y-2">
            <CalendarDays className="w-7 h-7 text-[#9CA3AF] mx-auto" />
            <h4 className="font-display text-base font-bold text-[#111827] dark:text-white">
              No upcoming events have been announced.
            </h4>
            <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              Concept ideas for 2027 (such as Learning Week, Innovation Challenge, and Creative Exhibition) remain drafts in the Admin Control Centre until real dates, organizers, and rules are confirmed.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {events.map((ev) => {
              const isReg = registeredSet.has(ev.id);
              return (
                <div
                  key={ev.id}
                  className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#FBBF24]">
                        {ev.status.replace('_', ' ')}
                      </span>
                      <span className="text-[#6B7280] dark:text-slate-400">
                        Organizer: {ev.organizerName}
                      </span>
                    </div>
                    <h4 className="font-display text-xl font-bold text-[#111827] dark:text-white">{ev.title}</h4>
                    <p className="text-xs text-[#4B5563] dark:text-slate-300 leading-relaxed">{ev.description}</p>
                    {ev.eligibility && (
                      <p className="text-[11px] text-[#6B7280] dark:text-slate-400">
                        <strong>Eligibility:</strong> {ev.eligibility}
                      </p>
                    )}
                    {ev.startsAt && (
                      <p className="text-[11px] text-[#6B7280] dark:text-slate-400">
                        <strong>Dates:</strong> {ev.startsAt} {ev.endsAt ? `– ${ev.endsAt}` : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-white/10">
                    {isReg ? (
                      <>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] dark:text-[#10B981]">
                          <CheckCircle2 className="w-4 h-4" /> Registered
                        </span>
                        {['registration_open', 'registration_closed', 'ongoing'].includes(ev.status) && (
                          <button
                            type="button"
                            onClick={() => setSubmitEventId(ev.id)}
                            className="ml-auto px-3.5 py-2 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
                          >
                            Submit Project / Work
                          </button>
                        )}
                      </>
                    ) : ev.status === 'registration_open' ? (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedEvent(ev);
                          setError(null);
                        }}
                        className="px-4 py-2 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
                      >
                        Register Now
                      </button>
                    ) : (
                      <span className="text-xs text-[#6B7280] dark:text-slate-400 capitalize">
                        Status: {ev.status.replace('_', ' ')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* My Verified Certificates */}
      <section className="space-y-4">
        <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">My Verified Certificates</h3>
        {myCerts.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#131A33] p-8 text-center space-y-1">
            <Award className="w-6 h-6 text-[#9CA3AF] mx-auto" />
            <p className="text-sm font-semibold text-[#111827] dark:text-white">
              Your verified certificates will appear here.
            </p>
            <p className="text-xs text-[#6B7280] dark:text-slate-400">
              Certificates are issued only after real event registration and verified participation approval.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {myCerts.map((cert) => (
              <div
                key={cert.certId}
                className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 flex items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <span className="font-mono text-[11px] font-bold text-[#2563EB] dark:text-[#FBBF24]">
                    {cert.certId}
                  </span>
                  <h4 className="font-display text-base font-bold text-[#111827] dark:text-white">
                    {cert.eventTitle}
                  </h4>
                  <p className="text-xs text-[#4B5563] dark:text-slate-300">
                    {cert.recipientName} · <span className="capitalize">{cert.certificateType.replace('_', ' ')}</span>
                  </p>
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setPreviewCert(cert)}
                      className="text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
                    >
                      View / Print
                    </button>
                    {onOpenVerify && (
                      <button
                        type="button"
                        onClick={() => onOpenVerify(cert.certId)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] dark:text-slate-400 hover:underline cursor-pointer"
                      >
                        Verify <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                <CertificateQr url={cert.verificationUrl} />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Register Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleRegister(e)}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
                Register for {selectedEvent.title}
              </h3>
              <button type="button" onClick={() => setSelectedEvent(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Display Name</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Preferred Name for Certificate</label>
              <input
                type="text"
                required
                value={certName}
                onChange={(e) => setCertName(e.target.value)}
                placeholder="Exact spelling for certificate if earned"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-sm"
              />
            </div>
            <textarea
              rows={2}
              value={regNotes}
              onChange={(e) => setRegNotes(e.target.value)}
              placeholder="Optional note for organizers (do not include private contact details)"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {busy ? 'Registering...' : 'Confirm Registration'}
            </button>
          </form>
        </div>
      )}

      {/* Submission Modal */}
      {submitEventId && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSubmitProject(e)}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Submit Your Work</h3>
              <button type="button" onClick={() => setSubmitEventId(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              required
              value={subTitle}
              onChange={(e) => setSubTitle(e.target.value)}
              placeholder="Project or submission title"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-sm"
            />
            <textarea
              required
              rows={4}
              value={subSummary}
              onChange={(e) => setSubSummary(e.target.value)}
              placeholder="Explain what you built or learned..."
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-sm"
            />
            <input
              type="url"
              value={subLink}
              onChange={(e) => setSubLink(e.target.value)}
              placeholder="Optional safe project link (https://...)"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Send Submission
            </button>
          </form>
        </div>
      )}

      {/* Printable Certificate View */}
      {previewCert && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full rounded-3xl bg-white text-[#111827] border-4 border-[#2563EB]/20 p-8 space-y-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <BrandMark size="md" tone="light" />
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print / Save PDF
                </button>
                <button type="button" onClick={() => setPreviewCert(null)} className="p-1.5 cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="text-center space-y-2 py-4 border-y border-slate-200">
              <p className="text-xs font-bold uppercase tracking-widest text-[#2563EB]">
                Certificate of {previewCert.certificateType.replace('_', ' ')}
              </p>
              <p className="text-xs text-[#6B7280]">Presented with pride to</p>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#111827]">
                {previewCert.recipientName}
              </h2>
              <p className="text-sm text-[#374151] max-w-md mx-auto">
                for verified participation in <strong>{previewCert.eventTitle}</strong>.
              </p>
              {previewCert.achievementNote && (
                <p className="text-xs text-[#4B5563] italic">{previewCert.achievementNote}</p>
              )}
            </div>

            <div className="flex items-end justify-between gap-4">
              <div className="space-y-1 text-xs">
                <p className="font-bold">{previewCert.issuerName}</p>
                <p className="text-[#6B7280]">{previewCert.issuerTitle} · {previewCert.issuerOrg}</p>
                <p className="font-mono text-[11px] text-[#4B5563]">ID: {previewCert.certId}</p>
                <p className="text-[11px] text-[#6B7280]">
                  Issued {new Date(previewCert.issuedAt).toLocaleDateString()}
                </p>
              </div>
              <CertificateQr url={previewCert.verificationUrl} />
            </div>

            <p className="text-[10px] text-[#9CA3AF] leading-relaxed">
              This digital certificate recognizes verified participation within a Study Sathi activity and does not imply external government or academic accreditation unless explicitly stated. Verify anytime at {previewCert.verificationUrl}.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

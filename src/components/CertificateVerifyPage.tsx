import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Loader2, Search, ShieldAlert, XCircle, ArrowLeft } from 'lucide-react';
import { BrandMark } from './BrandMark';

interface VerifyResult {
  found: boolean;
  valid: boolean;
  status: 'valid' | 'revoked' | 'not_found';
  certId?: string;
  recipientName?: string;
  eventTitle?: string;
  certificateType?: string;
  achievementNote?: string;
  issuerName?: string;
  issuerTitle?: string;
  issuerOrg?: string;
  issuedAt?: string;
  revokedAt?: string;
  revokedReason?: string;
  accreditationNotice?: string;
  error?: string;
}

interface CertificateVerifyPageProps {
  initialCertId?: string;
  onNavigate: (path: string) => void;
}

export function CertificateVerifyPage({ initialCertId = '', onNavigate }: CertificateVerifyPageProps) {
  const [certId, setCertId] = useState(initialCertId);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);

  const verifyId = async (rawId: string) => {
    const clean = rawId.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setResult(null);
    try {
      const resp = await fetch(`/api/certificates/verify/${encodeURIComponent(clean)}`);
      const data = await resp.json();
      setResult(data as VerifyResult);
    } catch {
      setResult({
        found: false,
        valid: false,
        status: 'not_found',
        error: 'Could not reach the verification server right now.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCertId) {
      setCertId(initialCertId);
      void verifyId(initialCertId);
    }
  }, [initialCertId]);

  return (
    <div className="min-h-screen bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white flex flex-col">
      <header className="border-b border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#0B1021]/90 backdrop-blur px-4 sm:px-6 h-16 flex items-center justify-between">
        <button type="button" onClick={() => onNavigate('/')} className="cursor-pointer">
          <BrandMark size="md" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/events')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5563] dark:text-slate-300 hover:text-[#111827] dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Events
        </button>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#2563EB]/10 dark:bg-[#FBBF24]/15 text-[#2563EB] dark:text-[#FBBF24] mx-auto">
            <Award className="w-6 h-6" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
            Certificate Verification
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-slate-300 max-w-lg mx-auto">
            Enter a Study Sathi certificate ID (for example <span className="font-mono">SS-2027-XXXXXXXX</span>) to confirm whether it is valid, issued by an authorized coordinator, or revoked.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void verifyId(certId);
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={certId}
              onChange={(e) => setCertId(e.target.value)}
              placeholder="Enter certificate ID..."
              aria-label="Certificate ID"
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#FBBF24]"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !certId.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify'}
          </button>
        </form>

        {result && (
          <div
            className={`rounded-3xl border p-6 space-y-4 ${
              result.status === 'valid'
                ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-500/30'
                : result.status === 'revoked'
                  ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200 dark:border-amber-500/30'
                  : 'bg-white dark:bg-[#131A33] border-slate-200 dark:border-white/10'
            }`}
          >
            <div className="flex items-start gap-3">
              {result.status === 'valid' ? (
                <CheckCircle2 className="w-6 h-6 text-[#059669] dark:text-[#10B981] shrink-0 mt-0.5" />
              ) : result.status === 'revoked' ? (
                <ShieldAlert className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-6 h-6 text-red-500 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <h2 className="font-display text-xl font-bold">
                  {result.status === 'valid'
                    ? 'Verified Study Sathi Certificate'
                    : result.status === 'revoked'
                      ? 'Certificate Revoked'
                      : 'Certificate Not Found'}
                </h2>
                <p className="text-xs text-[#4B5563] dark:text-slate-300">
                  {result.status === 'valid'
                    ? 'This certificate ID matches a verified record issued by Study Sathi.'
                    : result.status === 'revoked'
                      ? `This certificate was revoked${result.revokedReason ? `: ${result.revokedReason}` : '.'}`
                      : result.error || 'Please double-check the certificate ID and try again.'}
                </p>
              </div>
            </div>

            {result.found && (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-black/5 dark:border-white/10 text-xs">
                <div>
                  <dt className="text-[#6B7280] dark:text-slate-400">Recipient</dt>
                  <dd className="font-bold text-sm mt-0.5">{result.recipientName}</dd>
                </div>
                <div>
                  <dt className="text-[#6B7280] dark:text-slate-400">Certificate ID</dt>
                  <dd className="font-mono font-bold mt-0.5">{result.certId}</dd>
                </div>
                <div>
                  <dt className="text-[#6B7280] dark:text-slate-400">Event / Activity</dt>
                  <dd className="font-semibold mt-0.5">{result.eventTitle}</dd>
                </div>
                <div>
                  <dt className="text-[#6B7280] dark:text-slate-400">Type</dt>
                  <dd className="font-semibold capitalize mt-0.5">{result.certificateType?.replace('_', ' ')}</dd>
                </div>
                <div>
                  <dt className="text-[#6B7280] dark:text-slate-400">Issued By</dt>
                  <dd className="font-semibold mt-0.5">
                    {result.issuerName} · {result.issuerTitle} ({result.issuerOrg})
                  </dd>
                </div>
                <div>
                  <dt className="text-[#6B7280] dark:text-slate-400">Issue Date</dt>
                  <dd className="font-semibold mt-0.5">
                    {result.issuedAt ? new Date(result.issuedAt).toLocaleDateString() : '—'}
                  </dd>
                </div>
              </dl>
            )}

            {result.accreditationNotice && (
              <p className="text-[11px] text-[#6B7280] dark:text-slate-400 pt-3 border-t border-black/5 dark:border-white/10 leading-relaxed">
                {result.accreditationNotice}
              </p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

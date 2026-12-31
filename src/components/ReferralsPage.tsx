import { useEffect, useState } from 'react';
import { Check, Copy, Gift, MousePointerClick, Share2, UserCheck, Users } from 'lucide-react';
import type { User } from 'firebase/auth';
import { trackEvent } from '../lib/analytics';
import {
  Button,
  EmptyState,
  LoadingBlock,
  NoticeBanner,
  PageHeader,
  SectionHeader,
  StatCard,
  SurfaceCard,
} from './ui/DesignSystem';

interface ReferralData {
  code: string;
  shareUrl: string;
  clicks: number;
  signups: number;
  verified: number;
  activated: number;
  rewardedCount: number;
  totalRewardDays: number;
  campaign: {
    active: boolean;
    rewardDays: number;
    rulesSummary: string;
  };
  history: {
    id: string;
    status: string;
    rewardDays: number;
    createdAt: string;
  }[];
}

interface ReferralsPageProps {
  cloudUser: User | null;
  onOpenAuth: () => void;
}

export function ReferralsPage({ cloudUser, onOpenAuth }: ReferralsPageProps) {
  const [data, setData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!cloudUser) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    setError(null);
    fetch(`/api/referrals/me?uid=${encodeURIComponent(cloudUser.uid)}&email=${encodeURIComponent(cloudUser.email || '')}`)
      .then(async (resp) => {
        const json = await resp.json();
        if (!resp.ok) throw new Error(json?.error || 'Could not load referral dashboard.');
        return json as ReferralData;
      })
      .then((json) => {
        if (alive) setData(json);
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : 'Could not load referral dashboard.');
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [cloudUser]);

  const handleCopy = async () => {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.shareUrl);
      setCopied(true);
      trackEvent('referral_share', 'copy', cloudUser?.uid);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (!cloudUser) {
    return (
      <div className="space-y-6">
        <PageHeader
          eyebrow="Referral Engine"
          title="Invite Friends, Earn Study Rewards"
          description="Share your personal Study Sathi link. Every verified student who activates earns transparent bonus study access."
        />
        <SurfaceCard>
          <EmptyState
            icon={Gift}
            title="Sign in to get your referral code"
            description="Your unique referral link and reward tracking require an account so referrals stay verified and abuse-free."
            action={<Button onClick={onOpenAuth}>Sign In / Create Free Account</Button>}
          />
        </SurfaceCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Growth & Rewards"
        title="Referral Dashboard"
        description="Track real clicks, verified signups, activated learners, and earned bonus days under transparent rules."
      />

      {loading ? (
        <LoadingBlock label="Loading your referral dashboard…" />
      ) : error ? (
        <NoticeBanner tone="danger">{error}</NoticeBanner>
      ) : data ? (
        <>
          <NoticeBanner tone={data.campaign.active ? 'info' : 'warning'} title={data.campaign.active ? `Active Campaign · +${data.campaign.rewardDays} Bonus Days` : 'Campaign Paused'}>
            {data.campaign.rulesSummary}
          </NoticeBanner>

          <SurfaceCard className="space-y-4">
            <SectionHeader title="Your Personal Referral Link" subtitle="Share this link with classmates via WhatsApp, Viber, or Messenger." />
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
              <div className="flex-1 px-3.5 py-2.5 rounded-[var(--ss-radius-control)] border border-[var(--ss-border)] bg-[var(--ss-surface-muted)] font-mono text-sm truncate">
                {data.shareUrl}
              </div>
              <Button variant="secondary" onClick={handleCopy}>
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied' : 'Copy Link'}
              </Button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Join me on Study Sathi for hint-first homework help & exam prep: ${data.shareUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => trackEvent('referral_share', 'whatsapp', cloudUser.uid)}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-[var(--ss-radius-control)] bg-[#059669] text-white text-sm font-semibold hover:opacity-95"
              >
                <Share2 className="w-4 h-4" /> WhatsApp
              </a>
            </div>
            <div className="text-xs text-[var(--ss-ink-muted)] font-mono">
              Referral Code: <span className="font-bold text-[var(--ss-ink)]">{data.code}</span>
            </div>
          </SurfaceCard>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Link Clicks" value={data.clicks} icon={MousePointerClick} />
            <StatCard label="Signups" value={data.signups} hint={`${data.verified} verified`} icon={Users} />
            <StatCard label="Activated" value={data.activated} icon={UserCheck} />
            <StatCard label="Reward Days Earned" value={data.totalRewardDays} hint={`${data.rewardedCount} rewarded`} icon={Gift} />
          </div>

          <SurfaceCard className="space-y-3">
            <SectionHeader title="Reward History" subtitle="Anti-abuse checks verify unique emails and study activity before granting rewards." />
            {data.history.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No referrals yet"
                description="Share your link with friends preparing for exams. Real signups and rewards will appear here automatically."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-left text-xs text-[var(--ss-ink-muted)] border-b border-[var(--ss-border)]">
                    <tr>
                      <th className="py-2 pr-4">Date</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2 text-right">Reward</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--ss-border)]">
                    {data.history.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2.5 pr-4 font-mono text-xs">{new Date(row.createdAt).toLocaleDateString()}</td>
                        <td className="py-2.5 pr-4 capitalize font-medium">{row.status}</td>
                        <td className="py-2.5 text-right font-mono">{row.rewardDays} days</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </SurfaceCard>
        </>
      ) : null}
    </div>
  );
}

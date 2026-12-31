import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  RefreshCw,
  School,
  Trophy,
} from 'lucide-react';
import { BS_EXAM_DATES } from '../data/phase2';
import { loadLeagueLeaderboard, submitLeagueScore } from '../lib/firebase';
import { ExamPlanResult, GradeBand } from '../types/study';

interface LeagueRow {
  id: string;
  ownerId: string;
  displayName: string;
  district: string;
  gradeBand: GradeBand;
  score: number;
  xp: number;
}

interface EcosystemHubProps {
  gradeBand: GradeBand;
  xp: number;
  bestQuizScore: number;
  cloudUser: User | null;
  leagueRegistered: boolean;
  onToggleLeagueRegister: () => void;
  onEarnXp: (amount: number, topic?: string) => void;
  onOpenTeacherPortal?: () => void;
  onOpenAuth?: () => void;
}

export function EcosystemHub({
  gradeBand,
  xp,
  bestQuizScore,
  cloudUser,
  leagueRegistered,
  onToggleLeagueRegister,
  onEarnXp,
  onOpenTeacherPortal,
  onOpenAuth,
}: EcosystemHubProps) {
  const [district, setDistrict] = useState('All Nepal');
  const [submitDistrict, setSubmitDistrict] = useState('Kathmandu');
  const [leaders, setLeaders] = useState<LeagueRow[]>([]);
  const [loadingLeaders, setLoadingLeaders] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [leagueError, setLeagueError] = useState<string | null>(null);
  const [leagueNotice, setLeagueNotice] = useState<string | null>(null);

  const [selectedExamId, setSelectedExamId] = useState(
    gradeBand === '6-8' ? 'ble' : gradeBand === '11-12' ? 'neb' : 'see',
  );
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [examPlan, setExamPlan] = useState<ExamPlanResult | null>(null);

  const [schoolTopic, setSchoolTopic] = useState('Class 10 Trigonometry Practice');
  const [copiedLink, setCopiedLink] = useState(false);

  const districts = ['All Nepal', 'Kathmandu', 'Nuwakot', 'Pokhara', 'Lalitpur', 'Chitwan'];

  const fetchLeaderboard = useCallback(async () => {
    if (!cloudUser) {
      setLeaders([]);
      return;
    }
    setLoadingLeaders(true);
    setLeagueError(null);
    try {
      const rows = await loadLeagueLeaderboard();
      setLeaders(rows);
    } catch {
      setLeagueError('Could not load leaderboard from Firestore right now.');
    } finally {
      setLoadingLeaders(false);
    }
  }, [cloudUser]);

  useEffect(() => {
    void fetchLeaderboard();
  }, [fetchLeaderboard]);

  const filteredLeaders =
    district === 'All Nepal'
      ? leaders
      : leaders.filter((l) => l.district === district);

  const activeExam = BS_EXAM_DATES.find((e) => e.id === selectedExamId) ?? BS_EXAM_DATES[2];
  const homeworkLink = `${typeof window !== 'undefined' ? window.location.origin : 'https://studysathi.np'}/?g=${gradeBand}&t=${encodeURIComponent(schoolTopic)}`;

  async function handleSubmitMyScore() {
    if (!cloudUser) {
      onOpenAuth?.();
      return;
    }
    if (!cloudUser.emailVerified) {
      setLeagueError('Please verify your email in Settings before posting to the public leaderboard.');
      return;
    }
    setSubmitting(true);
    setLeagueError(null);
    setLeagueNotice(null);
    try {
      await submitLeagueScore(cloudUser, submitDistrict, gradeBand, bestQuizScore, xp);
      setLeagueNotice('Your real score has been published to the Firestore leaderboard.');
      await fetchLeaderboard();
    } catch {
      setLeagueError('Could not publish score right now.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGeneratePlan() {
    setPlanLoading(true);
    setPlanError(null);
    try {
      const resp = await fetch('/api/study/exam-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          gradeBand,
          examName: `${activeExam.label} (${activeExam.bsDate})`,
          weakArea: 'Selected from student profile',
          dailyMinutes: activeExam.dailyGoalMins,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setPlanError(data.error || 'Could not generate your 30-day plan right now.');
        return;
      }
      setExamPlan(data as ExamPlanResult);
      onEarnXp(30, '30-Day BS Exam Plan');
    } catch {
      setPlanError('Network error while creating your exam plan.');
    } finally {
      setPlanLoading(false);
    }
  }

  const copyPartnerLink = async () => {
    try {
      await navigator.clipboard.writeText(homeworkLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Real Firestore Leaderboard */}
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] dark:text-[#FBBF24]">
                  <Trophy className="w-4 h-4" /> Real Firestore Leaderboard
                </div>
                <h2 className="font-display text-xl font-bold tracking-tight text-[#111827] dark:text-white mt-1">
                  Sunday Mock League
                </h2>
                <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
                  Live rankings read directly from Firestore. Zero demo or placeholder students.
                </p>
              </div>

              <div className="flex items-center gap-2">
                {cloudUser && (
                  <button
                    type="button"
                    onClick={() => void fetchLeaderboard()}
                    disabled={loadingLeaders}
                    aria-label="Refresh leaderboard"
                    className="p-2 rounded-lg border border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${loadingLeaders ? 'animate-spin' : ''}`} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onToggleLeagueRegister}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    leagueRegistered
                      ? 'bg-[#059669] text-white'
                      : 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]'
                  }`}
                >
                  {leagueRegistered ? 'Registered' : 'Register'}
                </button>
              </div>
            </div>

            {/* Publish My Real Score */}
            {cloudUser ? (
              <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200/80 dark:border-white/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-[#4B5563] dark:text-slate-300">
                  Your best score: <strong className="font-mono text-[#111827] dark:text-white">{bestQuizScore}%</strong> ·{' '}
                  <strong className="font-mono text-[#111827] dark:text-white">{xp} XP</strong>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={submitDistrict}
                    onChange={(e) => setSubmitDistrict(e.target.value)}
                    aria-label="Select district"
                    className="text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#111827] dark:text-white px-2.5 py-1.5"
                  >
                    {districts.slice(1).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSubmitMyScore()}
                    className="px-3 py-1.5 rounded-lg bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {submitting ? 'Publishing…' : 'Publish Score'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200/80 dark:border-white/10 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#4B5563] dark:text-slate-300">
                <span>Sign in to view live Firestore rankings and publish your verified quiz scores.</span>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="px-3.5 py-1.5 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Sign In
                </button>
              </div>
            )}

            {leagueError && (
              <div className="text-xs text-red-600 dark:text-red-300 flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{leagueError}</span>
              </div>
            )}
            {leagueNotice && (
              <div className="text-xs text-[#059669] dark:text-[#10B981] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{leagueNotice}</span>
              </div>
            )}

            {/* District filter */}
            <div className="flex flex-wrap gap-1.5">
              {districts.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDistrict(d)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                    district === d
                      ? 'bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] border-transparent'
                      : 'border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            {loadingLeaders ? (
              <div className="py-10 text-center text-xs text-[#6B7280] dark:text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading live rankings…
              </div>
            ) : filteredLeaders.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-white/15 py-10 px-4 text-center space-y-1">
                <div className="text-sm font-semibold text-[#111827] dark:text-white">
                  No rankings yet
                </div>
                <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-sm mx-auto">
                  {cloudUser
                    ? 'Complete a mock quiz and click Publish Score to appear on the real leaderboard.'
                    : 'Sign in with a verified account to read and join the real leaderboard.'}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-white/10 text-[#6B7280] dark:text-slate-400">
                      <th className="py-2 pr-3 font-medium">Rank</th>
                      <th className="py-2 px-3 font-medium">Student</th>
                      <th className="py-2 px-3 font-medium">District</th>
                      <th className="py-2 pl-3 font-medium text-right">Score / XP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {filteredLeaders.map((entry, idx) => (
                      <tr key={entry.id}>
                        <td className="py-2.5 pr-3 font-mono font-bold tabular-nums text-[#2563EB] dark:text-[#FBBF24]">
                          #{idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-semibold text-[#111827] dark:text-white">
                          {entry.displayName}{' '}
                          <span className="font-normal text-[#6B7280] dark:text-slate-400">· {entry.gradeBand}</span>
                        </td>
                        <td className="py-2.5 px-3 text-[#4B5563] dark:text-slate-300">
                          {entry.district}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-[#111827] dark:text-white">
                          {entry.score}% · {entry.xp.toLocaleString()} XP
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Bikram Sambat (BS) Exam Countdown + AI Study Plan */}
        <div className="lg:col-span-5 rounded-2xl bg-[#11141C] dark:bg-[#0D1328] text-white border border-white/10 p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FBBF24]">
                <CalendarDays className="w-4 h-4" /> Bikram Sambat (BS) Calendar
              </div>
              <h2 className="font-display text-xl font-bold mt-1">
                Board Exam Countdown
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {BS_EXAM_DATES.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => setSelectedExamId(ex.id)}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    ex.id === selectedExamId
                      ? 'bg-white/15 border-[#FBBF24] text-white'
                      : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  <div className="text-[11px] font-semibold truncate">{ex.label.split(' (')[0]}</div>
                  <div className="font-mono text-[10px] text-[#FBBF24] mt-0.5">{ex.bsDate}</div>
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-300">{activeExam.label}</div>
                <div className="font-mono text-xs text-slate-400 mt-0.5">
                  Daily Target: {activeExam.dailyGoalMins} mins / day
                </div>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="text-3xl font-bold text-[#FBBF24]">{activeExam.daysRemaining}</div>
                <div className="text-[10px] text-slate-400">days est.</div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              disabled={planLoading}
              onClick={() => void handleGeneratePlan()}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {planLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Building 30-day plan…
                </>
              ) : (
                'Generate 30-Day Study Plan'
              )}
            </button>

            {planError && (
              <div className="rounded-xl bg-red-500/15 border border-red-400/30 p-3 text-xs text-red-200 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{planError}</span>
              </div>
            )}

            {examPlan && (
              <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3.5 max-h-56 overflow-y-auto space-y-2.5 text-xs">
                <div className="font-semibold text-[#FBBF24]">{examPlan.examName}</div>
                <p className="text-slate-300 leading-relaxed">{examPlan.summary}</p>
                {examPlan.weeks.map((wk) => (
                  <div key={wk.week} className="pt-2 border-t border-white/10 space-y-1">
                    <div className="font-semibold text-white">
                      {wk.week} · {wk.focus} ({wk.dailyTargetMins}m/day)
                    </div>
                    <ul className="list-disc list-inside text-slate-300 space-y-0.5">
                      {wk.tasks.map((task, idx) => (
                        <li key={idx}>{task}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Teacher Homework Link Builder */}
      <div className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 max-w-md">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2563EB] dark:text-[#FBBF24]">
            <School className="w-4 h-4" /> Teacher Share Link
          </div>
          <p className="text-xs text-[#6B7280] dark:text-slate-400">
            Generate a direct homework topic link to share with your class.
          </p>
        </div>

        <div className="flex flex-1 flex-wrap items-center gap-2 max-w-xl">
          <input
            type="text"
            value={schoolTopic}
            onChange={(e) => setSchoolTopic(e.target.value)}
            placeholder="Assignment topic"
            className="flex-1 min-w-[200px] text-xs rounded-lg border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-[#111827] dark:text-white px-3 py-2"
          />
          <button
            type="button"
            onClick={() => void copyPartnerLink()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedLink ? 'Copied' : 'Copy Link'}
          </button>
          {onOpenTeacherPortal && (
            <button
              type="button"
              onClick={onOpenTeacherPortal}
              className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#111827] dark:text-white cursor-pointer whitespace-nowrap"
            >
              Teacher Console
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  School,
  Trophy,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { BS_EXAM_DATES } from '../data/phase2';
import { loadLeagueLeaderboard } from '../lib/firebase';
import { ExamPlanResult, GradeBand } from '../types/study';
import { Mascot } from './Mascot';

interface LeagueRow {
  id: string;
  displayName?: string;
  gradeBand?: string;
  district?: string;
  score?: number;
  xp?: number;
}

interface EcosystemHubProps {
  gradeBand: GradeBand;
  xp?: number;
  bestQuizScore?: number;
  cloudUser?: User | null;
  leagueRegistered: boolean;
  onToggleLeagueRegister: () => void;
  onEarnXp: (amount: number, topic?: string) => void;
  onOpenTeacherPortal?: () => void;
  onOpenAuth?: () => void;
}

export function EcosystemHub({
  gradeBand,
  cloudUser,
  leagueRegistered,
  onToggleLeagueRegister,
  onEarnXp,
  onOpenTeacherPortal,
  onOpenAuth,
}: EcosystemHubProps) {
  const [leaders, setLeaders] = useState<LeagueRow[]>([]);
  const [loadingLeaders, setLoadingLeaders] = useState(false);

  useEffect(() => {
    if (!cloudUser) {
      setLeaders([]);
      return;
    }
    let active = true;
    setLoadingLeaders(true);
    loadLeagueLeaderboard()
      .then((rows) => {
        if (active && Array.isArray(rows)) setLeaders(rows as LeagueRow[]);
      })
      .catch(() => {
        if (active) setLeaders([]);
      })
      .finally(() => {
        if (active) setLoadingLeaders(false);
      });
    return () => {
      active = false;
    };
  }, [cloudUser]);
  const [district, setDistrict] = useState('All Nepal');
  const [selectedExamId, setSelectedExamId] = useState(
    gradeBand === '6-8' ? 'ble' : gradeBand === '11-12' ? 'neb' : 'see',
  );
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [examPlan, setExamPlan] = useState<ExamPlanResult | null>(null);

  // School & Tuition Partner Portal interactive link maker
  const [schoolTopic, setSchoolTopic] = useState('Class 10 Trigonometry Sure-Shot (10 min)');
  const [copiedLink, setCopiedLink] = useState(false);

  const districts = ['All Regions', 'Kathmandu', 'Nuwakot', 'Pokhara', 'Lalitpur', 'Chitwan'];
  const filteredLeaders =
    district === 'All Regions' || district === 'All Nepal'
      ? leaders
      : leaders.filter((l) => l.district === district);

  const activeExam = BS_EXAM_DATES.find((e) => e.id === selectedExamId) ?? BS_EXAM_DATES[2];
  const homeworkLink = `https://studysathi.pages.dev/?grade=${gradeBand}&topic=${encodeURIComponent(schoolTopic)}`;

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
          weakArea: 'Factorization, Proofs & Numericals',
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
    <section
      id="league"
      className="py-14 sm:py-20 px-4 sm:px-6 border-t border-slate-200/80 dark:border-white/10"
    >
      <div className="max-w-[1200px] mx-auto space-y-10">
        {/* Top Row: Sunday Live Mock League + BS Exam Countdown */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* National Sunday Live Mock League */}
          <div className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24]">
                    <Trophy className="w-4 h-4" /> Every Sunday · 5:00 PM NST
                  </div>
                  <h3 className="font-display text-2xl font-bold tracking-tight text-[#111827] dark:text-white mt-1">
                    Sunday Live Mock League
                  </h3>
                  <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
                    Opt-in practice sprint for learners who enjoy friendly revision together. Only real signed-in participants appear here.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onToggleLeagueRegister}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    leagueRegistered
                      ? 'bg-[#059669] text-white'
                      : 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021]'
                  }`}
                >
                  {leagueRegistered ? 'Opted In' : 'Opt In to Sprint'}
                </button>
              </div>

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
                <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#6B7280] dark:text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Loading live opt-in entries...
                </div>
              ) : filteredLeaders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#111827] dark:text-white">
                    {cloudUser
                      ? 'No sprint participants yet.'
                      : 'Sign in to view live opt-in community sprints.'}
                  </p>
                  <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                    We never display fabricated rankings or placeholder students. Your progress matters at your own pace—join only if and when you want to.
                  </p>
                  {!cloudUser && onOpenAuth && (
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="mt-2 inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
                    >
                      Sign In with Google or Email
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 dark:border-white/10 text-[#6B7280] dark:text-slate-400">
                        <th className="py-2 pr-3 font-medium">Student</th>
                        <th className="py-2 px-3 font-medium">Region</th>
                        <th className="py-2 pl-3 font-medium text-right">Score / XP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                      {filteredLeaders.map((entry) => (
                        <tr key={entry.id}>
                          <td className="py-2.5 pr-3 font-semibold text-[#111827] dark:text-white">
                            {entry.displayName || 'Study Sathi Learner'}{' '}
                            <span className="font-normal text-[#6B7280] dark:text-slate-400">· {entry.gradeBand || gradeBand}</span>
                          </td>
                          <td className="py-2.5 px-3 text-[#4B5563] dark:text-slate-300">
                            {entry.district || 'Community'}
                          </td>
                          <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-[#111827] dark:text-white">
                            {Number(entry.score || 0)}% · {Number(entry.xp || 0).toLocaleString()} XP
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Bikram Sambat (BS) Exam Countdown + 30-Day AI Study Plan */}
          <div className="lg:col-span-5 rounded-3xl bg-[#11141C] dark:bg-[#0D1328] text-white border border-white/10 p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FBBF24]">
                    <CalendarDays className="w-4 h-4" /> Bikram Sambat (BS) Calendar
                  </div>
                  <h3 className="font-display text-2xl font-bold mt-1">
                    Board Exam Countdown
                  </h3>
                </div>
                <Mascot id="coach" size="xs" />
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

              <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-4 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-300">{activeExam.label}</div>
                  <div className="font-mono text-xs text-slate-400 mt-0.5">
                    Daily Target: {activeExam.dailyGoalMins} mins / day
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-3xl font-bold text-[#FBBF24]">{activeExam.daysRemaining}</div>
                  <div className="text-[10px] text-slate-400">days left</div>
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
                    Building 30-day BS roadmap...
                  </>
                ) : (
                  'Generate 30-Day Exam Plan'
                )}
              </button>

              {planError && (
                <div className="text-xs text-red-300 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  {planError}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Rendered 30-Day Plan Result */}
        {examPlan && (
          <div className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-5">
            <div>
              <div className="text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24]">
                Custom 30-Day Roadmap · {examPlan.examName}
              </div>
              <p className="text-sm text-[#4B5563] dark:text-slate-300 mt-1">{examPlan.summary}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {examPlan.weeks.map((wk) => (
                <div
                  key={wk.week}
                  className="rounded-2xl bg-[#F8F9FA] dark:bg-[#0B1021] border border-slate-200 dark:border-white/10 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#111827] dark:text-white">{wk.week}</span>
                    <span className="font-mono text-[#059669] dark:text-[#10B981] tabular-nums">{wk.dailyTargetMins}m/day</span>
                  </div>
                  <div className="text-xs font-medium text-[#2563EB] dark:text-[#FBBF24]">{wk.focus}</div>
                  <ul className="space-y-1.5 text-xs text-[#4B5563] dark:text-slate-300">
                    {wk.tasks.map((t, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#059669] dark:text-[#10B981]" />
                        <span>{t}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* School & Tuition Partner Portal Strip */}
        <div className="rounded-3xl bg-[#F5F7FA] dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#111827] dark:text-white">
              <School className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" />
              School &amp; Tuition Partner Portal
            </div>
            <h3 className="font-display text-xl font-bold text-[#111827] dark:text-white">
              Teachers share 10-minute homework links with zero setup
            </h3>
            <p className="text-xs text-[#4B5563] dark:text-slate-300 leading-relaxed">
              Private schools and tuition centers across Nepal assign daily quizzes and view class-wide weak chapters in one dashboard.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
            <input
              type="text"
              value={schoolTopic}
              onChange={(e) => setSchoolTopic(e.target.value)}
              aria-label="Assignment title for school link"
              className="flex-1 sm:w-64 px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0B1021] text-[#111827] dark:text-white"
            />
            <button
              type="button"
              onClick={() => void copyPartnerLink()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Link Copied' : 'Copy Homework Link'}
            </button>
            {onOpenTeacherPortal && (
              <button
                type="button"
                onClick={onOpenTeacherPortal}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-white/20 bg-white dark:bg-[#0B1021] text-[#111827] dark:text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
              >
                Open Portal
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

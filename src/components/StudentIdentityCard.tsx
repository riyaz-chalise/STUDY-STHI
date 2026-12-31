import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Globe, Lock, Users, Sparkles, Save, Loader2 } from 'lucide-react';

interface RealActivity {
  discussionsStarted: number;
  projectsShared: number;
  helpfulReplies: number;
  eventsRegistered: number;
  submissionsMade: number;
  certificatesEarned: number;
}

interface StudentIdentityCardProps {
  studentUid?: string | null;
  defaultDisplayName: string;
  completedQuizzes: number;
  notesCount: number;
}

export function StudentIdentityCard({
  studentUid,
  defaultDisplayName,
  completedQuizzes,
  notesCount,
}: StudentIdentityCardProps) {
  const [displayName, setDisplayName] = useState(defaultDisplayName);
  const [bio, setBio] = useState('');
  const [interestsRaw, setInterestsRaw] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'community' | 'private'>('community');
  const [activity, setActivity] = useState<RealActivity>({
    discussionsStarted: 0,
    projectsShared: 0,
    helpfulReplies: 0,
    eventsRegistered: 0,
    submissionsMade: 0,
    certificatesEarned: 0,
  });
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/profile/community', {
      headers: studentUid ? { 'x-student-uid': studentUid } : undefined,
    })
      .then((r) => r.json())
      .then((data) => {
        if (data?.profile) {
          if (data.profile.displayName) setDisplayName(data.profile.displayName);
          if (data.profile.bio) setBio(data.profile.bio);
          if (Array.isArray(data.profile.interests)) setInterestsRaw(data.profile.interests.join(', '));
          if (['public', 'community', 'private'].includes(data.profile.visibility)) {
            setVisibility(data.profile.visibility);
          }
        }
        if (data?.realActivity) setActivity(data.realActivity);
      })
      .catch(() => {});
  }, [studentUid]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const resp = await fetch('/api/profile/community', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(studentUid ? { 'x-student-uid': studentUid } : {}),
        },
        body: JSON.stringify({
          displayName,
          bio,
          visibility,
          interests: interestsRaw
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 8),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) setError(data.error || 'Could not update profile.');
      else setNotice('Profile & privacy settings saved.');
    } catch {
      setError('Network error while saving profile.');
    } finally {
      setSaving(false);
    }
  };

  // Positive recognition derived STRICTLY from real completed activity (zero fake badges!)
  const milestones = [
    {
      id: 'first-quiz',
      label: 'First Quiz Completed',
      desc: 'Completed your first practice quiz.',
      earned: completedQuizzes >= 1,
    },
    {
      id: 'first-note',
      label: 'First Study Note Created',
      desc: 'Saved your first study note in your workspace.',
      earned: notesCount >= 1,
    },
    {
      id: 'contributor',
      label: 'Community Contributor',
      desc: 'Started a discussion or shared a helpful reply.',
      earned: activity.discussionsStarted + activity.helpfulReplies >= 1,
    },
    {
      id: 'project-creator',
      label: 'Project Creator',
      desc: 'Shared a student project or made an event submission.',
      earned: activity.projectsShared + activity.submissionsMade >= 1,
    },
    {
      id: 'event-participant',
      label: 'Event Participant',
      desc: 'Registered for an approved Study Sathi event.',
      earned: activity.eventsRegistered >= 1,
    },
    {
      id: 'certificate-holder',
      label: 'Verified Certificate',
      desc: 'Earned a verified digital certificate from Study Sathi.',
      earned: activity.certificatesEarned >= 1,
    },
  ];

  const earnedList = milestones.filter((m) => m.earned);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24]">
            <Sparkles className="w-4 h-4" />
            Your Learning Journey &amp; Recognition
          </div>
          <h2 className="font-display text-2xl font-bold text-[#111827] dark:text-white mt-1">
            Personal Identity &amp; Real Milestones
          </h2>
          <p className="text-xs text-[#6B7280] dark:text-slate-400 mt-1">
            Every learner moves at their own pace. Recognition celebrates effort, curiosity, and participation—never marks or public comparison.
          </p>
        </div>

        {earnedList.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] p-6 text-center space-y-1">
            <Award className="w-6 h-6 text-[#9CA3AF] mx-auto mb-1" />
            <p className="text-sm font-semibold text-[#111827] dark:text-white">
              Your achievements will appear here as you complete activities.
            </p>
            <p className="text-xs text-[#6B7280] dark:text-slate-400">
              Try creating a study note, completing a practice quiz, or starting your first community question.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {earnedList.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-500/30 p-4 space-y-1"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#059669] dark:text-[#10B981]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  {m.label}
                </div>
                <p className="text-[11px] text-[#4B5563] dark:text-slate-300">{m.desc}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => void handleSave(e)}
        className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4"
      >
        <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
          Student Profile &amp; Privacy Controls
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#374151] dark:text-slate-200">Display Name</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={60}
              placeholder="How peers should greet you"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#374151] dark:text-slate-200">Learning Interests</label>
            <input
              type="text"
              value={interestsRaw}
              onChange={(e) => setInterestsRaw(e.target.value)}
              placeholder="e.g. Algebra, Space, Coding, Reading"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-sm"
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-[#374151] dark:text-slate-200">Short Bio (no email or phone)</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={240}
            rows={2}
            placeholder="Share what you enjoy learning..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-sm"
          />
        </div>

        <div className="space-y-2">
          <span className="text-xs font-semibold text-[#374151] dark:text-slate-200">Profile Visibility</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { id: 'private' as const, label: 'Private', desc: 'Only you see your profile', icon: Lock },
              { id: 'community' as const, label: 'Community Only', desc: 'Visible inside Study Sathi', icon: Users },
              { id: 'public' as const, label: 'Public Display Name', desc: 'Name & earned milestones only', icon: Globe },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setVisibility(opt.id)}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  visibility === opt.id
                    ? 'border-[#2563EB] dark:border-[#FBBF24] bg-[#2563EB]/5 dark:bg-[#FBBF24]/10'
                    : 'border-slate-200 dark:border-white/15'
                }`}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827] dark:text-white">
                  <opt.icon className="w-3.5 h-3.5" />
                  {opt.label}
                </div>
                <p className="text-[11px] text-[#6B7280] dark:text-slate-400 mt-0.5">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {notice && <p className="text-xs text-[#059669] dark:text-[#10B981] font-medium">{notice}</p>}
        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Save Profile
        </button>
      </form>
    </div>
  );
}

import { useEffect, useState } from 'react';
import {
  Flag,
  HelpCircle,
  Heart,
  Lightbulb,
  Loader2,
  Megaphone,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  X,
  Ban,
  BookOpen,
  FolderGit2,
  ExternalLink,
} from 'lucide-react';

type CommunityCategory = 'discussion' | 'ask' | 'tips' | 'resource' | 'group' | 'project';

interface CommunityComment {
  id: string;
  authorId: string;
  authorName: string;
  body: string;
  createdAt: string;
  isMine?: boolean;
}

interface CommunityPost {
  id: string;
  category: CommunityCategory;
  title: string;
  body: string;
  subjectTag: string;
  resourceUrl?: string;
  authorId: string;
  authorName: string;
  isMine?: boolean;
  createdAt: string;
  reactionCounts: Record<string, number>;
  myReactions: string[];
  comments: CommunityComment[];
}

interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  category: string;
  publishedBy: string;
  publishedAt: string;
}

interface CommunityHubProps {
  studentUid?: string | null;
  defaultDisplayName?: string;
  onNavigateEvents?: () => void;
}

const CATEGORIES: { id: 'all' | CommunityCategory; label: string; icon: typeof MessageSquare }[] = [
  { id: 'all', label: 'All', icon: MessageSquare },
  { id: 'discussion', label: 'Discussions', icon: MessageSquare },
  { id: 'ask', label: 'Ask Community', icon: HelpCircle },
  { id: 'tips', label: 'Study Tips', icon: Lightbulb },
  { id: 'resource', label: 'Resources', icon: BookOpen },
  { id: 'group', label: 'Study Groups', icon: Users },
  { id: 'project', label: 'Projects', icon: FolderGit2 },
];

export function CommunityHub({
  studentUid,
  defaultDisplayName = 'Student Learner',
  onNavigateEvents,
}: CommunityHubProps) {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [guidelines, setGuidelines] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<'all' | CommunityCategory>('all');
  const [search, setSearch] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [showGuidelines, setShowGuidelines] = useState(false);

  const [newCategory, setNewCategory] = useState<CommunityCategory>('ask');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newSubject, setNewSubject] = useState('General');
  const [newLink, setNewLink] = useState('');
  const [newAuthor, setNewAuthor] = useState(defaultDisplayName);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [reportTarget, setReportTarget] = useState<{ postId: string; title: string } | null>(null);
  const [reportReason, setReportReason] = useState('');

  const headers: Record<string, string> = studentUid ? { 'x-student-uid': studentUid } : {};

  const loadAll = async (cat = category, q = search) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (cat !== 'all') qs.set('category', cat);
      if (q.trim()) qs.set('q', q.trim());
      const [postsResp, annResp, guideResp] = await Promise.all([
        fetch(`/api/community/posts?${qs.toString()}`, { headers }),
        fetch('/api/announcements'),
        fetch('/api/community/guidelines'),
      ]);
      const pData = await postsResp.json();
      const aData = await annResp.json();
      const gData = await guideResp.json();
      setPosts(Array.isArray(pData.posts) ? pData.posts : []);
      setAnnouncements(Array.isArray(aData.announcements) ? aData.announcements : []);
      setGuidelines(Array.isArray(gData.guidelines) ? gData.guidelines : []);
    } catch {
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll(category, search);
  }, [category, studentUid]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFeedback(null);
    try {
      const resp = await fetch('/api/community/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          category: newCategory,
          title: newTitle,
          body: newBody,
          subjectTag: newSubject,
          resourceUrl: newLink || undefined,
          authorName: newAuthor || defaultDisplayName,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setFormError(data.error || 'Could not publish your post.');
        return;
      }
      setNewTitle('');
      setNewBody('');
      setNewLink('');
      setShowNewForm(false);
      setFeedback('Your post is live in the community.');
      await loadAll(category, search);
    } catch {
      setFormError('Network error while posting.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReact = async (postId: string, reaction: 'helpful' | 'support') => {
    try {
      const resp = await fetch(`/api/community/posts/${encodeURIComponent(postId)}/react`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ reaction }),
      });
      const data = await resp.json();
      if (resp.ok) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, reactionCounts: data.reactionCounts, myReactions: data.myReactions }
              : p,
          ),
        );
      }
    } catch {
      // Ignore
    }
  };

  const handleAddComment = async (postId: string) => {
    if (!commentDraft.trim()) return;
    setFormError(null);
    try {
      const resp = await fetch(`/api/community/posts/${encodeURIComponent(postId)}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          body: commentDraft,
          authorName: defaultDisplayName,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setFeedback(data.error || 'Could not post your reply.');
        return;
      }
      setCommentDraft('');
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, data.comment] } : p)),
      );
    } catch {
      setFeedback('Network error while replying.');
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      const resp = await fetch(`/api/community/posts/${encodeURIComponent(postId)}`, {
        method: 'DELETE',
        headers,
      });
      if (resp.ok) {
        setPosts((prev) => prev.filter((p) => p.id !== postId));
        setFeedback('Post removed.');
      }
    } catch {
      // Ignore
    }
  };

  const handleBlockAuthor = async (authorId: string) => {
    try {
      const resp = await fetch('/api/community/block', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({ authorId }),
      });
      if (resp.ok) {
        setPosts((prev) => prev.filter((p) => p.authorId !== authorId));
        setFeedback('Blocked this author from your community view.');
      }
    } catch {
      // Ignore
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    try {
      const resp = await fetch('/api/community/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify({
          targetType: 'post',
          postId: reportTarget.postId,
          reason: reportReason,
        }),
      });
      if (resp.ok) {
        setFeedback('Thank you. Our moderators will review your report.');
        setReportTarget(null);
        setReportReason('');
      }
    } catch {
      // Ignore
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto space-y-6">
      {/* Warm Welcome Header */}
      <div className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24]">
            <Users className="w-4 h-4" />
            Study Sathi Student Community
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#111827] dark:text-white">
            You belong here. Ask freely and learn together.
          </h2>
          <p className="text-sm text-[#4B5563] dark:text-slate-300 leading-relaxed">
            Everyone learns at a different pace. Asking questions is welcome, making mistakes is part of learning, and you do not need to be a topper to join in. No personal contact sharing or unrestricted private messages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowGuidelines(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#374151] dark:text-slate-200 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            Guidelines
          </button>
          <button
            type="button"
            onClick={() => setShowNewForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Post
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-500/30 px-4 py-2.5 text-xs font-medium text-[#059669] dark:text-[#10B981]">
          {feedback}
        </div>
      )}

      {/* Official Announcements Strip (real admin posts only) */}
      <div className="rounded-3xl bg-[#F8F9FA] dark:bg-[#0D1328] border border-slate-200 dark:border-white/10 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#111827] dark:text-white">
            <Megaphone className="w-4 h-4 text-[#2563EB] dark:text-[#FBBF24]" />
            Official Announcements
          </div>
          {onNavigateEvents && (
            <button
              type="button"
              onClick={onNavigateEvents}
              className="text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline cursor-pointer"
            >
              View 2027 Events →
            </button>
          )}
        </div>
        {announcements.length === 0 ? (
          <p className="text-xs text-[#6B7280] dark:text-slate-400">
            No official announcements have been published yet. Updates from authorized Study Sathi coordinators will appear here.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {announcements.slice(0, 4).map((a) => (
              <div
                key={a.id}
                className="rounded-2xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-4 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#111827] dark:text-white">{a.title}</span>
                  <span className="text-[10px] text-[#6B7280] dark:text-slate-400 shrink-0">
                    {new Date(a.publishedAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-[#4B5563] dark:text-slate-300 leading-relaxed">{a.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Post Form */}
      {showNewForm && (
        <form
          onSubmit={(e) => void handleCreatePost(e)}
          className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
              Start a discussion or share something helpful
            </h3>
            <button type="button" onClick={() => setShowNewForm(false)} className="text-[#6B7280] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as CommunityCategory)}
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-xs font-medium"
            >
              <option value="ask">Ask the Community</option>
              <option value="discussion">Student Discussion</option>
              <option value="tips">Share Study Tips</option>
              <option value="resource">Learning Resource</option>
              <option value="group">Study Group</option>
              <option value="project">Student Project</option>
            </select>
            <input
              type="text"
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value)}
              placeholder="Subject tag (e.g. Math)"
              maxLength={40}
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-xs"
            />
            <input
              type="text"
              value={newAuthor}
              onChange={(e) => setNewAuthor(e.target.value)}
              placeholder="Display name"
              maxLength={60}
              className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-xs"
            />
          </div>
          <input
            type="text"
            required
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Clear title (no email addresses or phone numbers)"
            maxLength={140}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-sm"
          />
          <textarea
            required
            rows={4}
            value={newBody}
            onChange={(e) => setNewBody(e.target.value)}
            placeholder="Write your question, study tip, or project summary..."
            maxLength={2500}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-sm"
          />
          <input
            type="url"
            value={newLink}
            onChange={(e) => setNewLink(e.target.value)}
            placeholder="Optional safe resource/project link (https://...)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-xs"
          />
          {formError && <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              Publish Post
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                category === c.id
                  ? 'bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] border-transparent'
                  : 'border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-[#4B5563] dark:text-slate-300'
              }`}
            >
              <c.icon className="w-3.5 h-3.5" />
              {c.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadAll(category, search);
          }}
          className="relative"
        >
          <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search discussions..."
            className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#131A33] text-xs w-full sm:w-52"
          />
        </form>
      </div>

      {/* Posts Feed or Honest Empty State */}
      {loading ? (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#6B7280] dark:text-slate-400">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading community...
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-white/15 bg-white dark:bg-[#131A33] p-10 text-center space-y-2">
          <MessageSquare className="w-7 h-7 text-[#9CA3AF] mx-auto" />
          <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">
            No discussions yet. Start the first one.
          </h3>
          <p className="text-xs text-[#6B7280] dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            Study Sathi never creates fake posts or pretend members. Be the first to ask a question, share a study tip, or post a project you are proud of.
          </p>
          <button
            type="button"
            onClick={() => setShowNewForm(true)}
            className="mt-3 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#2563EB] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Start First Discussion
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <article
              key={post.id}
              className="rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/10 p-5 sm:p-6 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#FBBF24]">
                      {post.category}
                    </span>
                    <span className="text-[#9CA3AF]">·</span>
                    <span className="text-[#4B5563] dark:text-slate-300 font-medium">{post.subjectTag}</span>
                    <span className="text-[#9CA3AF]">·</span>
                    <span className="text-[#6B7280] dark:text-slate-400">
                      {post.authorName} · {new Date(post.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">{post.title}</h3>
                </div>

                <div className="flex items-center gap-1.5">
                  {post.isMine ? (
                    <button
                      type="button"
                      onClick={() => void handleDeletePost(post.id)}
                      title="Delete my post"
                      className="p-1.5 rounded-lg text-[#6B7280] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setReportTarget({ postId: post.id, title: post.title })}
                        title="Report post"
                        className="p-1.5 rounded-lg text-[#6B7280] hover:text-amber-600 cursor-pointer"
                      >
                        <Flag className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleBlockAuthor(post.authorId)}
                        title="Block author"
                        className="p-1.5 rounded-lg text-[#6B7280] hover:text-red-600 cursor-pointer"
                      >
                        <Ban className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <p className="text-sm text-[#374151] dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {post.body}
              </p>

              {post.resourceUrl && (
                <a
                  href={post.resourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#FBBF24] hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open shared link
                </a>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => void handleReact(post.id, 'helpful')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    post.myReactions.includes('helpful')
                      ? 'bg-[#2563EB]/10 border-[#2563EB]/30 text-[#2563EB] dark:bg-[#FBBF24]/15 dark:border-[#FBBF24]/30 dark:text-[#FBBF24]'
                      : 'border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  Helpful ({post.reactionCounts.helpful || 0})
                </button>
                <button
                  type="button"
                  onClick={() => void handleReact(post.id, 'support')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                    post.myReactions.includes('support')
                      ? 'bg-emerald-50 border-emerald-300 text-[#059669] dark:bg-emerald-950/40 dark:text-[#10B981]'
                      : 'border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300'
                  }`}
                >
                  <Heart className="w-3.5 h-3.5" />
                  Support ({post.reactionCounts.support || 0})
                </button>
                <button
                  type="button"
                  onClick={() => setOpenCommentsPostId(openCommentsPostId === post.id ? null : post.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-white/15 text-[#4B5563] dark:text-slate-300 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Replies ({post.comments.length})
                </button>
              </div>

              {openCommentsPostId === post.id && (
                <div className="pt-3 space-y-3 border-t border-slate-100 dark:border-white/10">
                  {post.comments.length === 0 ? (
                    <p className="text-xs text-[#6B7280] dark:text-slate-400">No replies yet. Be kind and share your thoughts.</p>
                  ) : (
                    post.comments.map((c) => (
                      <div key={c.id} className="rounded-2xl bg-[#F8F9FA] dark:bg-[#0B1021] p-3 text-xs space-y-1">
                        <div className="font-semibold text-[#111827] dark:text-white">
                          {c.authorName}{' '}
                          <span className="font-normal text-[#9CA3AF]">
                            · {new Date(c.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-[#374151] dark:text-slate-300 whitespace-pre-wrap">{c.body}</p>
                      </div>
                    ))
                  )}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commentDraft}
                      onChange={(e) => setCommentDraft(e.target.value)}
                      placeholder="Write a supportive reply..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => void handleAddComment(post.id)}
                      className="px-3.5 py-2 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
                    >
                      Reply
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Community Guidelines Modal */}
      {showGuidelines && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="max-w-lg w-full rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">Community Guidelines</h3>
              <button type="button" onClick={() => setShowGuidelines(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <ul className="space-y-2 text-xs text-[#374151] dark:text-slate-300 leading-relaxed list-disc pl-5">
              {guidelines.map((g, i) => (
                <li key={i}>{g}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setShowGuidelines(false)}
              className="w-full py-2.5 rounded-xl bg-[#111827] dark:bg-[#FBBF24] text-white dark:text-[#0B1021] text-xs font-semibold cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <form
            onSubmit={(e) => void handleSubmitReport(e)}
            className="max-w-md w-full rounded-3xl bg-white dark:bg-[#131A33] border border-slate-200 dark:border-white/15 p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-[#111827] dark:text-white">Report Content</h3>
            <p className="text-xs text-[#6B7280] dark:text-slate-400">Reporting: “{reportTarget.title}”</p>
            <textarea
              required
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Briefly tell moderators why this feels unsafe or against community rules..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 bg-[#F8F9FA] dark:bg-[#0B1021] text-xs"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setReportTarget(null)} className="px-4 py-2 rounded-xl border text-xs font-semibold cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold cursor-pointer">
                Send Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

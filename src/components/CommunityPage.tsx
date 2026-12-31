import { useEffect, useState } from 'react';
import {
  Flag,
  Lock,
  Plus,
  Share2,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { GradeBand } from '../types/study';
import {
  createStudyGroup,
  deleteGroupSharedItem,
  deleteStudyGroup,
  loadGroupSharedItems,
  loadStudyGroups,
  SharedGroupItemRecord,
  shareItemToGroup,
  StudyGroupRecord,
  submitContentReport,
} from '../lib/firebase';
import { trackEvent } from '../lib/analytics';
import {
  Button,
  EmptyState,
  FieldLabel,
  Input,
  LoadingBlock,
  NoticeBanner,
  PageHeader,
  SectionHeader,
  Select,
  SurfaceCard,
  Textarea,
} from './ui/DesignSystem';

interface CommunityPageProps {
  gradeBand: GradeBand;
  cloudUser: User | null;
  accountRole?: 'student' | 'parent' | 'teacher' | null;
}

const BLOCKED_KEY = 'study_sathi_blocked_authors_v1';

function loadBlockedIds(): string[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(BLOCKED_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CommunityPage({ gradeBand, cloudUser, accountRole }: CommunityPageProps) {
  const [groups, setGroups] = useState<StudyGroupRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [items, setItems] = useState<SharedGroupItemRecord[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [blockedIds, setBlockedIds] = useState<string[]>(() => loadBlockedIds());

  // Create group form
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [subject, setSubject] = useState('Mathematics');
  const [description, setDescription] = useState('');
  const [visibility, setVisibility] = useState<'invite-only' | 'public'>('invite-only');

  // Share item form
  const [itemKind, setItemKind] = useState<SharedGroupItemRecord['kind']>('note');
  const [itemTitle, setItemTitle] = useState('');
  const [itemBody, setItemBody] = useState('');

  // Report modal state
  const [reportTarget, setReportTarget] = useState<{ type: 'group' | 'item'; id: string; label: string } | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isVerified = Boolean(cloudUser?.emailVerified);
  const activeGroup = groups.find((g) => g.id === selectedGroupId) || null;

  useEffect(() => {
    let alive = true;
    if (!cloudUser?.emailVerified) {
      setGroups([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    loadStudyGroups(cloudUser.uid)
      .then((rows) => {
        if (!alive) return;
        setGroups(rows);
        if (rows[0] && !selectedGroupId) setSelectedGroupId(rows[0].id);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [cloudUser]);

  useEffect(() => {
    let alive = true;
    if (!selectedGroupId || !isVerified) {
      setItems([]);
      return;
    }
    setLoadingItems(true);
    loadGroupSharedItems(selectedGroupId)
      .then((rows) => {
        if (alive) setItems(rows);
      })
      .finally(() => {
        if (alive) setLoadingItems(false);
      });
    return () => {
      alive = false;
    };
  }, [selectedGroupId, isVerified]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudUser || !isVerified) return;
    setError(null);
    if (name.trim().length < 3) {
      setError('Enter a group name (at least 3 characters).');
      return;
    }
    try {
      const created = await createStudyGroup(cloudUser, {
        name: name.trim(),
        subject: subject.trim(),
        gradeBand,
        description: description.trim(),
        visibility,
        ownerRole: accountRole === 'teacher' ? 'teacher' : 'student',
      });
      setGroups((prev) => [created, ...prev]);
      setSelectedGroupId(created.id);
      setName('');
      setDescription('');
      setShowCreate(false);
      setMessage(`Created "${created.name}". Join code: ${created.joinCode}`);
      trackEvent('group_created', visibility, cloudUser.uid);
    } catch {
      setError('Could not create study group. Please check your connection and verification status.');
    }
  };

  const handleShareItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudUser || !isVerified || !activeGroup) return;
    setError(null);
    if (itemTitle.trim().length < 2 || itemBody.trim().length < 5) {
      setError('Add a title and content before sharing.');
      return;
    }
    try {
      const created = await shareItemToGroup(cloudUser, activeGroup.id, {
        kind: itemKind,
        title: itemTitle.trim(),
        body: itemBody.trim(),
      });
      setItems((prev) => [created, ...prev]);
      setItemTitle('');
      setItemBody('');
      setMessage('Shared with your study group.');
      trackEvent('resource_shared', itemKind, cloudUser.uid);
    } catch {
      setError('Could not share item right now.');
    }
  };

  const handleBlockAuthor = (authorId: string) => {
    const next = Array.from(new Set([...blockedIds, authorId]));
    setBlockedIds(next);
    try {
      window.localStorage.setItem(BLOCKED_KEY, JSON.stringify(next));
    } catch {
      // Ignore
    }
    setMessage('Posts from this learner are now hidden on your device.');
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cloudUser || !reportTarget || reportReason.trim().length < 5) {
      setError('Please describe the issue (at least 5 characters).');
      return;
    }
    try {
      await submitContentReport(cloudUser.uid, reportTarget.type, reportTarget.id, reportReason.trim());
      setReportTarget(null);
      setReportReason('');
      setMessage('Thank you. Your moderation report has been submitted privately.');
    } catch {
      setError('Could not submit report right now.');
    }
  };

  const visibleItems = items.filter((item) => !blockedIds.includes(item.authorId));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Social Learning · Privacy First"
        title="Study Groups & Community"
        description="Collaborate through shared notes, flashcards, quizzes, and weekly study challenges—with invite-only defaults and private reporting."
        actions={
          isVerified && (
            <Button size="sm" onClick={() => setShowCreate((prev) => !prev)}>
              <Plus className="w-4 h-4" />
              {showCreate ? 'Close' : 'New Group'}
            </Button>
          )
        }
      />

      {!isVerified && (
        <NoticeBanner tone="warning" title="Email Verification Required">
          To keep students safe, Study Groups and shared resources require a verified account. Verify your email from Settings to create groups or participate.
        </NoticeBanner>
      )}

      {message && <NoticeBanner tone="success">{message}</NoticeBanner>}
      {error && <NoticeBanner tone="danger">{error}</NoticeBanner>}

      {showCreate && isVerified && (
        <SurfaceCard>
          <form onSubmit={handleCreateGroup} className="space-y-4">
            <SectionHeader title="Create Study Group" subtitle="Groups default to invite-only for age-appropriate privacy." />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <FieldLabel htmlFor="grp-name">Group Name</FieldLabel>
                <Input id="grp-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. SEE Math Sprint" />
              </div>
              <div>
                <FieldLabel htmlFor="grp-subject">Subject</FieldLabel>
                <Input id="grp-subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Mathematics" />
              </div>
              <div>
                <FieldLabel htmlFor="grp-vis">Privacy</FieldLabel>
                <Select id="grp-vis" value={visibility} onChange={(e) => setVisibility(e.target.value as 'invite-only' | 'public')}>
                  <option value="invite-only">Invite-only (Recommended)</option>
                  <option value="public">Public (Verified learners)</option>
                </Select>
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="grp-desc">Short Description</FieldLabel>
              <Input id="grp-desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Focus goals, exam target, or revision rules" />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" type="button" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button type="submit">Create Group</Button>
            </div>
          </form>
        </SurfaceCard>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <SurfaceCard className="lg:col-span-4 space-y-3">
          <SectionHeader title="Groups" subtitle="Teacher & student study circles" />
          {loading ? (
            <LoadingBlock label="Loading groups…" />
          ) : groups.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No study groups yet"
              description={isVerified ? 'Create your first private or public study group to share notes and quizzes.' : 'Sign in with a verified email to browse or create groups.'}
            />
          ) : (
            <div className="space-y-2">
              {groups.map((g) => {
                const selected = g.id === selectedGroupId;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGroupId(g.id)}
                    className={`w-full text-left p-3 rounded-[var(--ss-radius-control)] border transition-colors cursor-pointer ${
                      selected
                        ? 'border-[var(--ss-accent)] bg-[var(--ss-accent-soft)]'
                        : 'border-[var(--ss-border)] hover:bg-[var(--ss-surface-muted)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold truncate">{g.name}</span>
                      {g.visibility === 'invite-only' && <Lock className="w-3.5 h-3.5 text-[var(--ss-ink-muted)] shrink-0" />}
                    </div>
                    <div className="text-[11px] text-[var(--ss-ink-muted)] mt-0.5">
                      {g.subject} · Class {g.gradeBand} · {g.ownerRole === 'teacher' ? 'Teacher Group' : 'Student Group'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </SurfaceCard>

        <div className="lg:col-span-8 space-y-4">
          {!activeGroup ? (
            <SurfaceCard>
              <EmptyState
                icon={ShieldCheck}
                title="Select or create a group"
                description="Choose a study group on the left to view shared notes, flashcards, quizzes, and weekly challenges."
              />
            </SurfaceCard>
          ) : (
            <>
              <SurfaceCard className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[var(--ss-accent)]">
                      {activeGroup.subject} · Class {activeGroup.gradeBand} · {activeGroup.visibility}
                    </div>
                    <h2 className="text-xl font-bold tracking-tight mt-0.5">{activeGroup.name}</h2>
                    {activeGroup.description && (
                      <p className="text-xs text-[var(--ss-ink-secondary)] mt-1">{activeGroup.description}</p>
                    )}
                    <div className="text-xs font-mono text-[var(--ss-ink-muted)] mt-2">
                      Join Code: <span className="font-bold text-[var(--ss-ink)]">{activeGroup.joinCode}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="tertiary"
                      size="sm"
                      onClick={() => setReportTarget({ type: 'group', id: activeGroup.id, label: activeGroup.name })}
                    >
                      <Flag className="w-3.5 h-3.5" /> Report
                    </Button>
                    {cloudUser?.uid === activeGroup.ownerId && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={async () => {
                          await deleteStudyGroup(activeGroup.id);
                          setGroups((prev) => prev.filter((g) => g.id !== activeGroup.id));
                          setSelectedGroupId(null);
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </Button>
                    )}
                  </div>
                </div>
              </SurfaceCard>

              {isVerified && (
                <SurfaceCard>
                  <form onSubmit={handleShareItem} className="space-y-3">
                    <SectionHeader title="Share Resource" subtitle="Post a helpful note, flashcard tip, quiz link, or weekly challenge." />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <Select value={itemKind} onChange={(e) => setItemKind(e.target.value as SharedGroupItemRecord['kind'])}>
                        <option value="note">Shared Note</option>
                        <option value="flashcard">Flashcard Tip</option>
                        <option value="quiz">Quiz Question</option>
                        <option value="challenge">Weekly Challenge</option>
                      </Select>
                      <Input
                        value={itemTitle}
                        onChange={(e) => setItemTitle(e.target.value)}
                        placeholder="Short title"
                        className="sm:col-span-2"
                      />
                    </div>
                    <Textarea
                      rows={3}
                      value={itemBody}
                      onChange={(e) => setItemBody(e.target.value)}
                      placeholder="Write the formula, explanation, challenge goal, or quiz question…"
                    />
                    <Button size="sm" type="submit">
                      <Share2 className="w-3.5 h-3.5" /> Share to Group
                    </Button>
                  </form>
                </SurfaceCard>
              )}

              <SurfaceCard className="space-y-3">
                <SectionHeader title="Shared Board" subtitle={`${visibleItems.length} resource(s)`} />
                {loadingItems ? (
                  <LoadingBlock label="Loading shared resources…" />
                ) : visibleItems.length === 0 ? (
                  <EmptyState
                    icon={Share2}
                    title="Nothing shared yet"
                    description="Post the first study note, flashcard summary, or weekly revision challenge above."
                  />
                ) : (
                  <div className="divide-y divide-[var(--ss-border)]">
                    {visibleItems.map((item) => (
                      <div key={item.id} className="py-3.5 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-[var(--ss-accent)]">
                              {item.kind}
                            </span>
                            <h3 className="text-sm font-bold">{item.title}</h3>
                          </div>
                          <div className="flex items-center gap-1">
                            {cloudUser?.uid !== item.authorId && (
                              <>
                                <Button
                                  variant="tertiary"
                                  size="sm"
                                  onClick={() => handleBlockAuthor(item.authorId)}
                                >
                                  Hide author
                                </Button>
                                <Button
                                  variant="tertiary"
                                  size="sm"
                                  onClick={() => setReportTarget({ type: 'item', id: item.id, label: item.title })}
                                >
                                  <Flag className="w-3.5 h-3.5" />
                                </Button>
                              </>
                            )}
                            {(cloudUser?.uid === item.authorId || cloudUser?.uid === activeGroup.ownerId) && (
                              <Button
                                variant="tertiary"
                                size="sm"
                                onClick={async () => {
                                  await deleteGroupSharedItem(activeGroup.id, item.id);
                                  setItems((prev) => prev.filter((x) => x.id !== item.id));
                                }}
                              >
                                <Trash2 className="w-3.5 h-3.5 text-[var(--ss-danger)]" />
                              </Button>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-[var(--ss-ink-secondary)] whitespace-pre-line">{item.body}</p>
                        <div className="text-[11px] text-[var(--ss-ink-muted)]">Shared by {item.authorName}</div>
                      </div>
                    ))}
                  </div>
                )}
              </SurfaceCard>
            </>
          )}
        </div>
      </div>

      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <SurfaceCard className="w-full max-w-md space-y-4">
            <SectionHeader title={`Report "${reportTarget.label}"`} subtitle="Reports are stored privately for moderation review." />
            <form onSubmit={handleSubmitReport} className="space-y-3">
              <Textarea
                rows={3}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Describe why this content should be reviewed…"
              />
              <div className="flex justify-end gap-2">
                <Button variant="secondary" type="button" onClick={() => setReportTarget(null)}>Cancel</Button>
                <Button variant="danger" type="submit">Submit Report</Button>
              </div>
            </form>
          </SurfaceCard>
        </div>
      )}
    </div>
  );
}

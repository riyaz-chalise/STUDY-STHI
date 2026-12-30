export type GradeBand = '1-5' | '6-8' | '9-10' | '11-12';

export type VibeMode = 'student' | 'parent';

export type ThemeMode = 'day' | 'night';

export type MascotId = 'math' | 'science' | 'nepali' | 'english' | 'coach';

export type LanguagePref = 'both' | 'en' | 'ne';

export interface MascotInfo {
  id: MascotId;
  name: string;
  subject: string;
  tagline: string;
  image: string;
  accentDay: string;
  accentNight: string;
  samplePrompt: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sureShotTag: string;
}

export interface HomeworkHintResult {
  topicTitle: string;
  difficulty: string;
  firstHint: string;
  conceptKey: string;
  guidedSteps: string[];
  finalCheckAnswer: string;
  nepaliSummary: string;
  selfCheckQuestion: string;
  examTip: string;
}

export interface RubricRow {
  criterion: string;
  earned: number;
  outOf: number;
  note: string;
}

export interface GradedSheetResult {
  detectedQuestion: string;
  awardedMarks: number;
  maxMarks: number;
  verdict: string;
  rubric: RubricRow[];
  strengths: string[];
  improvements: string[];
  boardModelTip: string;
  parentSummary: string;
}

export interface FocusSchedule {
  enabled: boolean;
  startTime: string;
  endTime: string;
  pinCode: string;
  blockedApps: {
    youtube: boolean;
    tiktok: boolean;
    instagram: boolean;
    games: boolean;
  };
}

export interface ChildReportProfile {
  id: string;
  name: string;
  gradeLabel: string;
  gradeBand: GradeBand;
  school: string;
  parentName: string;
  activeSubject: string;
  activeMinutes: number;
  weeklyHours: number;
  goalHours: number;
  monthlyHours: number;
  doubtsSolvedMonth: number;
  chaptersCompleted: number;
  totalChapters: number;
  avgScore: number;
  scoreDelta: number;
  weakSubject: string;
  weakChapter: string;
  weakScore: number;
  strongestSubject: string;
  streakDays: number;
  xp: number;
  dailyMinutes: { day: string; mins: number }[];
  recentChapters: { title: string; subject: string; status: 'Done' | 'In Progress'; score?: number }[];
}

export interface MistakeItem {
  id: string;
  question: string;
  correctAnswer: string;
  explanation: string;
  subject: string;
  nextReviewLabel: string;
  mastered: boolean;
  addedAt: number;
}

export interface FlashcardItem {
  id: string;
  subject: string;
  gradeBand: GradeBand;
  frontTitle: string;
  formulaOrTerm: string;
  backExplanation: string;
  nepaliTip: string;
  boardTrap: string;
}

export interface PodcastLine {
  speaker: 'Aarav Dai' | 'Prakriti Didi';
  text: string;
}

export interface PodcastEpisode {
  id: string;
  title: string;
  subject: string;
  durationLabel: string;
  summary: string;
  lines: PodcastLine[];
  audioDataUrl?: string;
}

export interface HeatmapChapter {
  id: string;
  subject: 'Math' | 'Science' | 'English' | 'Nepali' | 'Social';
  chapter: string;
  status: 'mastered' | 'review' | 'not-started';
  score?: number;
}

export interface ExamPlanWeek {
  week: string;
  focus: string;
  dailyTargetMins: number;
  tasks: string[];
}

export interface ExamPlanResult {
  examName: string;
  summary: string;
  weeks: ExamPlanWeek[];
}

export interface FamilyRewardGoal {
  title: string;
  targetStreakDays: number;
  targetXp: number;
}

export interface PricingPlan {
  id: string;
  name: string;
  badge?: string;
  priceMonthly: number;
  tagline: string;
  bestFor: string;
  features: string[];
  highlight?: boolean;
  isFree?: boolean;
}

export interface ProgressState {
  xp: number;
  streakDays: number;
  coins: number;
  completedQuizzes: number;
  doubtsSolved: number;
  chaptersPracticed: string[];
  masteredFlashcards: string[];
  mistakeVault: MistakeItem[];
  focusLock: FocusSchedule;
  rewardGoal: FamilyRewardGoal;
  offlineEnabled: boolean;
  leagueRegistered: boolean;
  selectedPlanId: string;
}

export interface BentoSkillCard {
  id: string;
  title: string;
  subtitle: string;
  kicker: string;
  targetSection: 'tutor' | 'checker' | 'mocks' | 'parent' | 'packs' | 'explorers';
  mascot: MascotId;
  previewType: 'hint' | 'rubric' | 'mock' | 'whatsapp';
  surfaceTone: 'dark' | 'blue' | 'warm' | 'emerald';
}

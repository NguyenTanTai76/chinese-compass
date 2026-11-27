import { INTRO_LESSONS } from "@/lib/content/intro-lessons";
import { GRAMMAR_LESSONS } from "@/lib/content/grammar-lessons";
import { READING_PASSAGES } from "@/lib/content/reading";
import { PHRASES } from "@/lib/content/phrases";
import { VOCAB } from "@/lib/content/vocab";
import { DICTATION_ITEMS } from "@/lib/content/dictation";
import { PERIODIC_EXAM_ID, SECOND_PERIODIC_EXAM_ID, taskHref, type StudyContentKind, type StudyPlan, type StudyPlanTask } from "@/lib/study-plan";
import type { StudyState } from "@/lib/progress-model";
import type { OnboardingInput, Skill, TaskType, Consistency, LearningStyle, Goal, Level } from "./types";

const vietnamDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
export const WEEKDAY_LABELS = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ Nhật"];

export function studyDate(now = new Date()) {
  return vietnamDate.format(now);
}

export function addDays(date: string, days: number) {
  const day = new Date(date + "T00:00:00Z");
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

export function weekStart(date = studyDate()) {
  const weekday = new Date(date + "T00:00:00Z").getUTCDay();
  return addDays(date, -((weekday + 6) % 7));
}

type Lesson = Pick<StudyPlanTask, "content" | "title" | "href">;

export function lesson(kind: StudyContentKind, id: string, title: string, route: string = kind): Lesson {
  return { content: { kind, id }, title, href: `/${route}?lesson=${encodeURIComponent(id)}` };
}

export const LEVEL_NUM: Record<Level, number> = {
  beginner: 0, hsk1: 1, hsk2: 2, hsk3: 3, hsk4: 4, hsk5: 5, hsk6: 6, "hsk7-9": 7,
};

export const GOAL_WEIGHTS: Record<Goal, Record<Skill, number>> = {
  travel: { listening: 30, speaking: 30, vocab: 20, reading: 10, writing: 5, grammar: 5, pinyin: 0, dictation: 0, reflex: 0 },
  exam:   { reading: 30, grammar: 25, listening: 20, speaking: 10, vocab: 10, writing: 5, pinyin: 0, dictation: 0, reflex: 0 },
  daily:  { vocab: 25, speaking: 25, listening: 20, reading: 15, grammar: 10, writing: 5, pinyin: 0, dictation: 0, reflex: 0 },
  hsk:    { vocab: 30, grammar: 25, reading: 20, listening: 15, speaking: 5, writing: 5, pinyin: 0, dictation: 0, reflex: 0 },
  work:   { reading: 30, speaking: 25, writing: 20, listening: 15, grammar: 5, vocab: 5, pinyin: 0, dictation: 0, reflex: 0 },
};

export const STYLE_BOOST: Record<LearningStyle, Record<Skill, number>> = {
  visual:   { reading: +10, writing: +10, listening: -5, speaking: -5, vocab: 0, grammar: 0, pinyin: 0, dictation: 0, reflex: 0 },
  auditory: { listening: +10, speaking: +10, reading: -5, writing: -5, vocab: 0, grammar: 0, pinyin: 0, dictation: 0, reflex: 0 },
  balanced: { listening: 0, speaking: 0, reading: 0, writing: 0, vocab: 0, grammar: 0, pinyin: 0, dictation: 0, reflex: 0 },
};

export function hskForLevel(level: Level): number {
  switch (level) {
    case "beginner": return 1;
    case "hsk1": return 1;
    case "hsk2": return 2;
    case "hsk3": return 3;
    case "hsk4": return 4;
    case "hsk5": return 5;
    case "hsk6": return 6;
    case "hsk7-9": return 7;
    default: return 1;
  }
}

export function xpFor(minutes: number, difficulty: number): number {
  return Math.round(minutes * 1.5 * (1 + difficulty * 0.2));
}

export function taskMinutes(remaining: number, index: number, count: number): number {
  const base = Math.floor(remaining / count);
  const extra = index < (remaining % count) ? 1 : 0;
  return Math.max(5, base + extra);
}

export function weightedSkills(input: OnboardingInput): Skill[] {
  const base = GOAL_WEIGHTS[input.goal];
  const boost = STYLE_BOOST[input.learningStyle] ?? STYLE_BOOST.balanced;
  const scored = Object.entries(base).map(([skill, w]) => ({
    skill: skill as Skill,
    weight: Math.max(1, w + boost[skill as Skill]),
  }));
  return scored
    .sort((a, b) => b.weight - a.weight)
    .map(s => s.skill)
    .filter(skill => input.skills.includes(skill));
}

export function daysPerWeek(consistency: Consistency, preferredDays: number[]): number {
  if (!consistency) return preferredDays.length || 7;
  if (consistency === "daily") return 7;
  if (consistency === "regular") return Math.max(4, preferredDays.length);
  return Math.max(2, Math.min(3, preferredDays.length));
}

export function poolsFor(level: Level, hsk: number): Record<Skill, Lesson[]> {
  return {
    listening: DICTATION_ITEMS.filter(d => d.level === hsk).map(d => lesson("dictation", d.id, `Nghe chép · ${d.id.toUpperCase()}`, "dictation")),
    speaking: PHRASES.filter(p => p.difficulty === hsk).map(p => lesson("reflex", p.id, p.vietnamese, "reflex")),
    reading: READING_PASSAGES.filter(p => p.level === hsk).map(p => lesson("reading", p.id, p.title, "reading")),
    grammar: [
      ...(level === "beginner" ? INTRO_LESSONS.map(l => lesson("intro", l.id, l.title, "intro")) : []),
      ...GRAMMAR_LESSONS.filter(l => {
        const n = Number(l.level);
        return n === 0 || n <= hsk + 1;
      }).map(l => lesson("grammar", l.id, l.title, "grammar")),
    ],
    vocab: VOCAB.filter(v => v.hskLevel === hsk).map(v => lesson("vocab", v.hanzi.normalize("NFC"), v.hanzi, "vocab")),
    writing: VOCAB.filter(v => v.hskLevel === hsk && [...v.hanzi].length === 1).map(v => lesson("writing", v.hanzi.normalize("NFC"), `Viết chữ ${v.hanzi}`, "writing")),
    pinyin: VOCAB.filter(v => v.hskLevel === hsk).slice(0, 20).map(v => lesson("vocab", v.hanzi.normalize("NFC"), `Phát âm ${v.hanzi}`, "pinyin")),
    dictation: DICTATION_ITEMS.filter(d => d.level === hsk).map(d => lesson("dictation", d.id, `Nghe chép · ${d.id.toUpperCase()}`, "dictation")),
    reflex: PHRASES.filter(p => p.difficulty === hsk).map(p => lesson("reflex", p.id, p.vietnamese, "reflex")),
  };
}

export function generatePersonalizedWeekPlan(
  input: OnboardingInput,
  start: string,
  existing?: StudyPlan | null,
  results: StudyState["results"] = [],
): StudyPlan {
  const hsk = hskForLevel(input.level);
  const completed = existing?.tasks.filter(task => task.completedAt !== undefined) ?? [];
  const used = new Set(completed.map(task => `${task.content.kind}:${task.content.id}`));
  const available = poolsFor(input.level, hsk);
  const ranked = weightedSkills(input);
  const conversation = ranked.filter(skill => skill === "listening" || skill === "speaking");
  const skills: Skill[] = input.minutesPerDay <= 10 && conversation.length === 2 ? conversation : ranked.length ? ranked : ["vocab"];
  const weekDays = daysPerWeek(input.consistency, input.preferredDays);
  const scheduledDays = WEEKDAY_LABELS.map((_, i) => (i + 1) % 7).filter(day => input.preferredDays.includes(day)).slice(0, weekDays);
  const examGoal = input.goal === "exam" || input.goal === "hsk";
  const lastExam = results.find(result => result.examKind === "periodic");
  const nextExamDate = lastExam ? addDays(studyDate(new Date(lastExam.at)), 14) : undefined;
  const nextExamId = lastExam?.examId === PERIODIC_EXAM_ID ? SECOND_PERIODIC_EXAM_ID : PERIODIC_EXAM_ID;

  const tasks: StudyPlanTask[] = [...completed];
  let skillCursor = 0;

  for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
    const weekday = (new Date(start + "T00:00:00Z").getUTCDay() + dayOffset) % 7;
    if (!scheduledDays.includes(weekday)) continue;

    const date = addDays(start, dayOffset);
    const kept = completed.filter(task => task.date === date);
    const usedToday = kept.reduce((sum, t) => sum + t.minutes, 0);
    const budget = input.minutesPerDay - usedToday;
    if (budget < 10) continue;

    const isReviewDay = dayOffset % 3 === 2;
    const isTestDay = examGoal && weekday === scheduledDays.at(-1) && budget >= 20 && (!nextExamDate || date >= nextExamDate);
    const examMinutes = isTestDay ? 10 : 0;
    const lessonBudget = budget - examMinutes;
    const count = Math.min(3, Math.max(1, Math.floor(lessonBudget / 10)));

    for (let i = 0; i < count; i++) {
      const skill = examGoal && skillCursor % 3 !== 2 ? skills[0] : skills[skillCursor % skills.length];
      skillCursor++;

      const options = [...available[skill], ...available.vocab].filter(
        candidate => !used.has(`${candidate.content.kind}:${candidate.content.id}`),
      );
      const item = options[0];
      if (!item) continue;

      used.add(`${item.content.kind}:${item.content.id}`);

      const minutes = taskMinutes(lessonBudget, i, count);
      const difficulty = Math.min(5, Math.max(1, hsk));
      const type: TaskType = isReviewDay && i === count - 1 ? "review" : "learn";

      tasks.push({
        ...item,
        date,
        id: `${date}:${item.content.kind}:${item.content.id}:${i}`,
        minutes,
        type,
        difficulty,
        xpReward: xpFor(minutes, difficulty),
      });
    }

    if (isTestDay) {
      const minutes = examMinutes;
      tasks.push({
        content: { kind: "test", id: nextExamId },
        title: `Kiểm tra định kỳ HSK ${hsk} · ${nextExamId}`,
        href: `/progress-test?lesson=${encodeURIComponent(nextExamId)}`,
        date,
        id: `${date}:test:${nextExamId}`,
        minutes,
        type: "test",
        difficulty: hsk,
        xpReward: xpFor(minutes, hsk),
      });
    }
  }

  return { version: 1, tasks: tasks.sort((a, b) => a.date.localeCompare(b.date)) };
}

export function generatePersonalized90DayPlan(input: OnboardingInput, start: string): StudyPlan {
  const allTasks: StudyPlanTask[] = [];
  let cursorStart = start;
  const baseLevel = LEVEL_NUM[input.level];
  const targetLevel = LEVEL_NUM[input.targetLevel];

  for (let week = 0; week < 13; week++) {
    const weekStartDate = weekStart(cursorStart);
    const weekPlan = generatePersonalizedWeekPlan(input, weekStartDate, undefined, []);
    const progress = week / 12;

    for (const task of weekPlan.tasks) {
      const dynamicLevel = Math.min(targetLevel, baseLevel + Math.floor(progress * 3));
      const adjusted = { ...task };
      adjusted.difficulty = Math.min(5, Math.max(1, dynamicLevel));
      adjusted.xpReward = xpFor(task.minutes, adjusted.difficulty);
      allTasks.push(adjusted);
    }

    cursorStart = addDays(weekStartDate, 7);
  }

  return { version: 1, tasks: allTasks.sort((a, b) => a.date.localeCompare(b.date)) };
}

export function getNextTask(plan: StudyPlan, today = studyDate()) {
  const pending = plan.tasks.filter(task => task.completedAt === undefined);
  return pending.find(task => task.date >= today) ?? pending[0];
}

export function generateWeekPlan(
  input: OnboardingInput,
  start: string,
  existing?: StudyPlan | null,
  results: StudyState["results"] = [],
): StudyPlan {
  return generatePersonalizedWeekPlan(input, start, existing, results);
}

export function generate90DayPlan(input: OnboardingInput, start: string): StudyPlan {
  return generatePersonalized90DayPlan(input, start);
}

function getOnboardingInputFromProfile(profile: Record<string, unknown>): OnboardingInput {
  return {
    level: (profile.level as Level) ?? "beginner",
    goal: (profile.goal as Goal) ?? "daily",
    minutesPerDay: typeof profile.minutesPerDay === "number" ? profile.minutesPerDay : 20,
    preferredDays: Array.isArray(profile.preferredDays) ? profile.preferredDays : [0, 1, 2, 3, 4, 5, 6],
    skills: Array.isArray(profile.skills) ? profile.skills as Skill[] : ["vocab", "speaking", "grammar", "reading", "writing", "pinyin", "dictation", "reflex"],
    consistency: (profile.consistency as Consistency) ?? "regular",
    learningStyle: (profile.learningStyle as LearningStyle) ?? "balanced",
    targetLevel: (profile.targetLevel as Level) ?? "hsk4",
    startedAt: typeof profile.startedAt === "number" ? profile.startedAt : Date.now(),
  };
}

function getOrCreatePlan(profile: Record<string, unknown>, today: string): StudyPlan {
  if (profile.plan && typeof profile.plan === "object" && "tasks" in profile.plan) {
    return profile.plan as StudyPlan;
  }
  const input = getOnboardingInputFromProfile(profile);
  return generatePersonalizedWeekPlan(input, weekStart(today), undefined, []);
}

export function getDayPlan(userId: string, state: StudyState | undefined, profile?: Record<string, unknown>): { tasks: Array<{ skill: string; title: string; description: string; estimatedMinutes: number; xpReward: number; completed: boolean; href: string }>; totalXpEarned: number } {
  const today = studyDate();
  const completedToday = state?.results.filter(r => {
    const date = studyDate(new Date(r.at));
    return date === today;
  }) ?? [];

  const input = profile ? getOnboardingInputFromProfile(profile) : null;
  const weekStartDate = weekStart(today);
  let plan: StudyPlan | null = null;
  
  if (profile) {
    plan = getOrCreatePlan(profile, today);
  }

  const sessionTypeToSkill: Record<string, Skill> = {
    reflex: "reflex",
    dictation: "dictation",
    grammar: "grammar",
    reading: "reading",
    shadowing: "speaking",
    test: "vocab",
    speaking: "speaking",
  };

  const todayCompletedSkills = new Set(
    completedToday
      .map(r => sessionTypeToSkill[r.type])
      .filter((s): s is Skill => !!s)
  );

  let tasks: Array<{ skill: string; title: string; description: string; estimatedMinutes: number; xpReward: number; completed: boolean; href: string }> = [];

  if (plan && input) {
    const todayTasks = plan.tasks.filter(t => t.date === today);
    
    if (todayTasks.length > 0) {
      tasks = todayTasks.map(task => ({
        skill: task.content.kind as Skill,
        title: task.title,
        description: `Luyện tập ${task.minutes} phút - ${task.type === "review" ? "Ôn tập" : task.type === "test" ? "Kiểm tra" : "Học mới"}`,
        estimatedMinutes: task.minutes,
        xpReward: task.xpReward,
        completed: task.completedAt !== undefined,
        href: taskHref(task),
      }));
    } else {
      const allTasks = plan.tasks.filter(t => !t.completedAt && t.date >= today);
      if (allTasks.length > 0) {
        const nextTask = allTasks[0];
        tasks = [{
          skill: nextTask.content.kind as Skill,
          title: nextTask.title,
          description: `Tiếp theo: ${nextTask.minutes} phút - ${nextTask.type === "review" ? "Ôn tập" : "Học mới"}`,
          estimatedMinutes: nextTask.minutes,
          xpReward: nextTask.xpReward,
          completed: false,
          href: taskHref(nextTask),
        }];
      }
    }
  }

  if (tasks.length === 0) {
    const skills: Array<{ skill: Skill; label: string; href: string }> = [
      { skill: "vocab", label: "Từ vựng", href: "/vocab?mode=review" },
      { skill: "speaking", label: "Nói & Shadowing", href: "/speaking" },
      { skill: "grammar", label: "Ngữ pháp", href: "/grammar" },
      { skill: "reading", label: "Đọc hiểu", href: "/reading" },
      { skill: "writing", label: "Viết chữ", href: "/writing" },
      { skill: "pinyin", label: "Phát âm", href: "/pinyin" },
      { skill: "dictation", label: "Nghe chép", href: "/dictation" },
      { skill: "reflex", label: "Phản xạ Việt→Trung", href: "/reflex" },
    ];

    tasks = skills.map(s => ({
      skill: s.skill,
      title: s.label,
      description: `Luyện tập ${s.label.toLowerCase()} hôm nay`,
      estimatedMinutes: 10,
      xpReward: 15,
      completed: todayCompletedSkills.has(s.skill),
      href: s.href,
    }));
  }

  const totalXpEarned = state?.todayXp ?? 0;
  
  return { tasks, totalXpEarned };
}

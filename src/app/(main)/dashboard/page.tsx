import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  ArrowUpRight,
  BookOpenCheck,
  Brain,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  ClipboardPenLine,
  Clock3,
  FileQuestion,
  NotebookPen,
  ScrollText,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  UserRound,
  XCircle,
} from 'lucide-react';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import {
  getChinaDateKey,
  getContinuousDays,
  getNextExamCountdown,
  getRecentDateKeys,
  getTodayRange,
} from '@/lib/stats';
import { loadKnowledgeTree, rollupStats, getTopicAnswerStats } from '@/lib/knowledge-stats';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { TodayPlanDiagnosisButton } from '@/components/today-plan-diagnosis-button';
import {
  CASE_PASS_RATIO,
  RECENT_ANSWERS_COUNT,
  RECENT_TREND_DAYS_DASHBOARD,
  WEAK_TOPICS_LIMIT,
} from '@/lib/constants';

function formatChinaDate(date: Date) {
  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  }).format(date);
}

function formatShortTime(date: Date) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function getCountdownToDate(date: Date) {
  const todayKey = getChinaDateKey(new Date());
  const targetKey = getChinaDateKey(date);
  const todayMs = new Date(`${todayKey}T00:00:00+08:00`).getTime();
  const targetMs = new Date(`${targetKey}T00:00:00+08:00`).getTime();
  return Math.max(0, Math.round((targetMs - todayMs) / 86_400_000));
}

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const userId = session.user.id;

  const todayRange = getTodayRange();
  const defaultExam = getNextExamCountdown();
  const trendKeys = getRecentDateKeys(RECENT_TREND_DAYS_DASHBOARD);
  const trendStart = new Date(`${trendKeys[0]}T00:00:00+08:00`);

  const [
    user,
    choiceCount,
    choiceCorrect,
    caseAnswerBuckets,
    todayChoiceAnswers,
    todayCaseAnswers,
    unmasteredWrong,
    recentAnswers,
    roots,
    recentExam,
    activePlan,
    aiQuestionCount,
    trendAnswers,
    streakDates,
    topicStats,
    tree,
  ] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { targetExamDate: true } }),
    prisma.userAnswer.count({ where: { userId } }),
    prisma.userAnswer.count({ where: { userId, isCorrect: true } }),
    prisma.userCaseAnswer.findMany({
      where: { userId },
      select: { score: true, createdAt: true, caseSubQuestion: { select: { score: true } } },
    }),
    prisma.userAnswer.count({
      where: { userId, createdAt: { gte: todayRange.start, lte: todayRange.end } },
    }),
    prisma.userCaseAnswer.count({
      where: { userId, createdAt: { gte: todayRange.start, lte: todayRange.end } },
    }),
    prisma.wrongNote.count({ where: { userId, markedMastered: false } }),
    prisma.userAnswer.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: RECENT_ANSWERS_COUNT,
      select: {
        id: true,
        isCorrect: true,
        createdAt: true,
        question: {
          select: {
            knowledgePoint: { select: { name: true, parent: { select: { name: true } } } },
          },
        },
      },
    }),
    prisma.knowledgePoint.findMany({
      where: { parentId: null },
      orderBy: { sortOrder: 'asc' },
      select: { id: true, name: true },
    }),
    prisma.examAttempt.findFirst({
      where: { userId, status: 'COMPLETED' },
      orderBy: { finishedAt: 'desc' },
      include: { exam: { select: { title: true, totalScore: true } } },
    }),
    prisma.studyPlan.findFirst({
      where: { userId, status: 'ACTIVE' },
      orderBy: { createdAt: 'desc' },
      include: { days: { orderBy: { dayNumber: 'asc' } } },
    }),
    prisma.question.count({ where: { isAIGenerated: true } }),
    prisma.userAnswer.findMany({
      where: { userId, createdAt: { gte: trendStart } },
      select: { isCorrect: true, createdAt: true },
    }),
    prisma.userAnswer.findMany({
      where: { userId },
      select: { createdAt: true },
      orderBy: { createdAt: 'desc' },
      take: 365,
    }),
    getTopicAnswerStats(userId),
    loadKnowledgeTree(),
  ]);
  const exam = user?.targetExamDate
    ? { date: user.targetExamDate, days: getCountdownToDate(user.targetExamDate), custom: true }
    : { ...defaultExam, custom: false };

  const caseTotal = caseAnswerBuckets.length;
  const caseCorrect = caseAnswerBuckets.filter(
    (row) => (row.score ?? 0) >= row.caseSubQuestion.score * CASE_PASS_RATIO
  ).length;
  const totalAnswers = choiceCount + caseTotal;
  const correctAnswers = choiceCorrect + caseCorrect;
  const accuracy = totalAnswers === 0 ? 0 : Math.round((correctAnswers / totalAnswers) * 100);
  const streakSource = [
    ...streakDates.map((row) => row.createdAt),
    ...caseAnswerBuckets.map((row) => row.createdAt),
  ];
  const streakDays = getContinuousDays(streakSource);

  const trendBuckets = new Map<string, { count: number; correct: number }>();
  for (const row of trendAnswers) {
    const key = getChinaDateKey(row.createdAt);
    const bucket = trendBuckets.get(key) ?? { count: 0, correct: 0 };
    bucket.count += 1;
    if (row.isCorrect) bucket.correct += 1;
    trendBuckets.set(key, bucket);
  }
  const trend = trendKeys.map((date) => {
    const bucket = trendBuckets.get(date) ?? { count: 0, correct: 0 };
    return {
      date: date.slice(5),
      count: bucket.count,
      accuracy: bucket.count ? Math.round((bucket.correct / bucket.count) * 100) : 0,
    };
  });
  const maxTrendCount = Math.max(1, ...trend.map((item) => item.count));

  const weakTopics = roots
    .map((root) => {
      const stat = rollupStats(tree.descendantsOf, topicStats, root.id);
      return {
        id: root.id,
        name: root.name,
        total: stat.total,
        accuracy: stat.total ? stat.accuracy : 100,
      };
    })
    .filter((item) => item.total > 0)
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, WEAK_TOPICS_LIMIT);

  const stats = [
    {
      eyebrow: 'TOTAL ANSWERED',
      label: '做题总数',
      value: totalAnswers,
      unit: '题',
      icon: FileQuestion,
    },
    {
      eyebrow: 'ACCURACY',
      label: '综合正确率',
      value: accuracy,
      unit: '%',
      icon: Target,
    },
    {
      eyebrow: 'STREAK',
      label: '连续学习',
      value: streakDays,
      unit: '天',
      icon: TrendingUp,
    },
    {
      eyebrow: aiQuestionCount ? 'AI QUESTIONS' : 'TODAY',
      label: aiQuestionCount ? 'AI 出题' : '今日做题',
      value: aiQuestionCount || todayChoiceAnswers + todayCaseAnswers,
      unit: '题',
      icon: aiQuestionCount ? Sparkles : CalendarCheck,
    },
  ];

  const todayKey = getChinaDateKey(new Date());
  const todayPlanDay =
    activePlan?.days.find((day) => getChinaDateKey(day.date) === todayKey) ??
    activePlan?.days.find((day) => !day.completed) ??
    activePlan?.days[0] ??
    null;
  const todayTasks = (
    Array.isArray(todayPlanDay?.tasks) ? (todayPlanDay.tasks as string[]) : []
  ).slice(0, 4);

  const shortcuts = [
    {
      href: '/practice/ai-generate',
      icon: Sparkles,
      eyebrow: 'AI STUDIO',
      title: 'AI 出题',
      description: '按薄弱知识点定制选择题与案例题。',
    },
    {
      href: '/practice',
      icon: BookOpenCheck,
      eyebrow: 'PRACTICE',
      title: '开始练习',
      description: '按知识点模块刷题，定位薄弱环节。',
    },
    {
      href: '/wrong-notes',
      icon: ClipboardCheck,
      eyebrow: 'REVIEW',
      title: '查看错题',
      description: `当前未掌握错题 ${unmasteredWrong} 道。`,
    },
    {
      href: '/analysis',
      icon: Brain,
      eyebrow: 'DIAGNOSIS',
      title: '学情诊断',
      description: '分析薄弱知识点与预计通过概率。',
    },
    {
      href: '/plan',
      icon: CalendarCheck,
      eyebrow: 'SCHEDULE',
      title: '学习计划',
      description: '按倒计时生成每日备考任务。',
    },
    {
      href: '/exam',
      icon: ScrollText,
      eyebrow: 'MOCK EXAM',
      title: '模拟考试',
      description: '限时完成整套全真模拟卷。',
    },
    {
      href: '/practice/case',
      icon: ClipboardPenLine,
      eyebrow: 'CASE STUDY',
      title: '案例分析',
      description: '训练系统分析师下午题。',
    },
    {
      href: '/profile',
      icon: UserRound,
      eyebrow: 'SETTINGS',
      title: '个人中心',
      description: '查看学习热力图与 AI 模型配置。',
    },
  ];

  return (
    <main className="space-y-6">
      <section className="grid gap-4 lg:grid-cols-[1.5fr_0.5fr]">
        <Card className="p-6 sm:p-8">
          <p className="geist-eyebrow">DASHBOARD · SYSTEM ANALYST</p>
          <h1 className="geist-heading-lg mt-3">欢迎回来，{session.user.name || '学习伙伴'}</h1>
          <p className="geist-body-md mt-2">
            {formatChinaDate(new Date())} · {exam.custom ? '目标考试时间' : '最近一次软考约在'}{' '}
            {formatChinaDate(exam.date)}
            ，剩余 <span className="font-mono font-medium text-ink">{exam.days}</span> 天
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button asChild className="w-full sm:w-auto">
              <Link href="/practice">
                <BookOpenCheck className="h-4 w-4" />
                开始练习
              </Link>
            </Button>
            <Button asChild variant="secondary" className="w-full sm:w-auto">
              <Link href="/wrong-notes">
                <NotebookPen className="h-4 w-4" />
                错题本（{unmasteredWrong}）
              </Link>
            </Button>
            <Button asChild variant="secondary" className="w-full sm:w-auto">
              <Link href="/profile">
                <UserRound className="h-4 w-4" />
                个人中心
              </Link>
            </Button>
          </div>
        </Card>

        <Card className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between">
              <p className="geist-eyebrow">COUNTDOWN</p>
              <Clock3 className="h-4 w-4 text-mute" />
            </div>
            <p className="mt-4 font-mono text-4xl font-semibold tracking-[-0.04em] text-ink">
              {exam.days}
              <span className="ml-1.5 font-sans text-sm font-normal text-mute">天</span>
            </p>
            <p className="geist-body-sm mt-1">距离目标考试日期</p>
          </div>
          <div className="mt-6 border-t border-hairline pt-4">
            <p className="geist-body-sm">保持每日 20 题，错题复盘比盲目刷题更有效。</p>
          </div>
        </Card>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.label} className="p-5">
              <div className="flex items-center justify-between">
                <p className="geist-eyebrow">{stat.eyebrow}</p>
                <Icon className="h-4 w-4 text-mute" />
              </div>
              <p className="mt-4 font-mono text-3xl font-semibold tracking-[-0.04em] text-ink">
                {stat.value}
                <span className="ml-1 font-sans text-sm font-normal text-mute">{stat.unit}</span>
              </p>
              <p className="geist-body-sm mt-1">{stat.label}</p>
            </Card>
          );
        })}
      </section>

      {activePlan ? (
        <Card className="p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <p className="geist-eyebrow">TODAY&apos;S PLAN</p>
              <h2 className="geist-heading-md mt-2">今日任务</h2>
              <p className="geist-body-sm mt-1">来自学习计划：{activePlan.title}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm">
                <Link href={`/plan/${activePlan.id}`}>查看计划</Link>
              </Button>
              {todayPlanDay ? (
                <TodayPlanDiagnosisButton
                  planId={activePlan.id}
                  planTitle={activePlan.title}
                  dayNumber={todayPlanDay.dayNumber}
                  date={getChinaDateKey(todayPlanDay.date)}
                />
              ) : null}
            </div>
          </div>
          <ul className="mt-4 space-y-2 border-t border-hairline pt-4 text-sm text-ink">
            {todayTasks.map((task, index) => (
              <li key={index} className="flex items-start gap-2.5">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ink" />
                <span>{task}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col justify-between p-6">
          <div>
            <p className="geist-eyebrow">MASTERY</p>
            <h2 className="geist-heading-md mt-2">综合掌握度</h2>
            <p className="mt-3 font-mono text-4xl font-semibold tracking-[-0.04em] text-ink">
              {accuracy}%
            </p>
          </div>
          <div className="mt-5">
            <Button asChild variant="secondary" size="sm">
              <Link href="/analysis">
                <Brain className="h-4 w-4" />
                进入学情诊断
              </Link>
            </Button>
          </div>
        </Card>

        {recentExam ? (
          <Card className="flex flex-col justify-between p-6">
            <div>
              <p className="geist-eyebrow">LATEST MOCK EXAM</p>
              <h2 className="geist-heading-md mt-2">最近考试成绩</h2>
              <p className="geist-body-sm mt-1">{recentExam.exam.title}</p>
              <p className="mt-3 font-mono text-4xl font-semibold tracking-[-0.04em] text-ink">
                {recentExam.totalScore}
                <span className="text-lg font-normal text-mute">/{recentExam.exam.totalScore}</span>
              </p>
            </div>
            <div className="mt-5">
              <Button asChild variant="secondary" size="sm">
                <Link href={`/exam/${recentExam.id}/result`}>查看成绩报告</Link>
              </Button>
            </div>
          </Card>
        ) : (
          <Card className="flex flex-col justify-between p-6">
            <div>
              <p className="geist-eyebrow">MOCK EXAM</p>
              <h2 className="geist-heading-md mt-2">模拟考试</h2>
              <p className="geist-body-md mt-2">
                还没有已完成的模拟考试，按真实考场计时检验阶段复习成果。
              </p>
            </div>
            <div className="mt-5">
              <Button asChild variant="secondary" size="sm">
                <Link href="/exam">
                  <ScrollText className="h-4 w-4" />
                  前往模拟考试
                </Link>
              </Button>
            </div>
          </Card>
        )}
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="p-6">
          <p className="geist-eyebrow">RECENT ACTIVITY</p>
          <h2 className="geist-heading-md mb-4 mt-1.5">最近做题记录</h2>
          {recentAnswers.length ? (
            <div className="divide-y divide-hairline">
              {recentAnswers.map((answer) => (
                <div
                  key={answer.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">
                      {answer.question.knowledgePoint.parent?.name ??
                        answer.question.knowledgePoint.name}{' '}
                      · {answer.question.knowledgePoint.name}
                    </p>
                    <p className="geist-body-sm mt-0.5 font-mono">
                      {formatShortTime(answer.createdAt)}
                    </p>
                  </div>
                  {answer.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-link" aria-label="答对" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-error" aria-label="答错" />
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="geist-body-md">还没有做题记录，先开始第一组练习。</p>
          )}
        </Card>

        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="geist-eyebrow">WEAK TOPICS</p>
            <TrendingDown className="h-4 w-4 text-mute" />
          </div>
          <h2 className="geist-heading-md mb-4 mt-1.5">薄弱知识点 Top 5</h2>
          {weakTopics.length ? (
            <div className="space-y-4">
              {weakTopics.map((topic) => (
                <div key={topic.id}>
                  <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium text-ink">
                      {topic.name}{' '}
                      <span className="font-mono text-xs font-normal text-mute">
                        {topic.total} 题
                      </span>
                    </span>
                    <span className="font-mono text-xs font-medium text-ink">
                      {topic.accuracy}%
                    </span>
                  </div>
                  <div
                    className="h-1.5 overflow-hidden rounded-full bg-hairline-soft"
                    role="progressbar"
                    aria-valuenow={topic.accuracy}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${topic.name} 正确率 ${topic.accuracy}%`}
                  >
                    <div
                      className="h-full rounded-full bg-ink"
                      style={{ width: `${topic.accuracy}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="geist-body-md">完成一些练习后会显示薄弱知识点。</p>
          )}
        </Card>

        <Card className="p-6">
          <p className="geist-eyebrow">7-DAY TREND</p>
          <h2 className="geist-heading-md mb-4 mt-1.5">7 天学习趋势</h2>
          <div className="flex h-40 items-end gap-2.5 pt-2">
            {trend.map((item) => (
              <div key={item.date} className="flex flex-1 flex-col items-center gap-2">
                <div
                  className="flex w-full items-end justify-center rounded-t-[4px] bg-hairline-soft"
                  style={{ height: `${Math.max(8, (item.count / maxTrendCount) * 120)}px` }}
                >
                  <div
                    className="w-full rounded-t-[4px] bg-ink"
                    style={{ height: `${item.accuracy || 10}%` }}
                  />
                </div>
                <span className="font-mono text-[11px] text-mute">{item.date}</span>
              </div>
            ))}
          </div>
          <p className="geist-body-sm mt-4">柱高表示做题量，深色高度表示正确率。</p>
        </Card>
      </section>

      <section>
        <div className="mb-4">
          <p className="geist-eyebrow">QUICK ACCESS</p>
          <h2 className="geist-heading-md mt-1">工作台入口</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="ose-card-interactive group flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="geist-eyebrow">{item.eyebrow}</span>
                    <ArrowUpRight className="h-4 w-4 text-faint transition-colors group-hover:text-ink" />
                  </div>
                  <div className="mt-4 flex items-center gap-2.5">
                    <Icon className="h-4 w-4 text-ink" />
                    <h3 className="text-base font-semibold tracking-[-0.02em] text-ink">
                      {item.title}
                    </h3>
                  </div>
                  <p className="geist-body-sm mt-2">{item.description}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}

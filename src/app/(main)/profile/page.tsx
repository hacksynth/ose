import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getChoiceAnswerEvents } from '@/lib/knowledge-stats';
import {
  getChinaDateKey,
  getContinuousDays,
  getLongestStreak,
  getRecentDateKeys,
} from '@/lib/stats';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { ProfileForms } from '@/components/profile-forms';
import { AISettingsCard } from '@/components/ai-settings-card';

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
}

function heatClass(count: number) {
  if (count === 0) return 'bg-hairline-soft border border-hairline';
  if (count <= 5) return 'bg-ink/25';
  if (count <= 15) return 'bg-ink/60';
  return 'bg-ink';
}

function daysUntil(date: Date) {
  const todayKey = getChinaDateKey(new Date());
  const targetKey = getChinaDateKey(date);
  const todayMs = new Date(`${todayKey}T00:00:00+08:00`).getTime();
  const targetMs = new Date(`${targetKey}T00:00:00+08:00`).getTime();
  return Math.max(0, Math.round((targetMs - todayMs) / 86_400_000));
}

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');

  const [user, answers, roots] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.user.id },
      select: { name: true, email: true, targetExamDate: true, createdAt: true },
    }),
    getChoiceAnswerEvents(session.user.id),
    prisma.knowledgePoint.findMany({
      where: { parentId: null },
      orderBy: { sortOrder: 'asc' },
      include: { children: { select: { id: true } } },
    }),
  ]);
  if (!user) redirect('/login');

  const total = answers.length;
  const correct = answers.filter((answer) => answer.isCorrect).length;
  const dates = answers.map((answer) => answer.createdAt);
  const studiedDays = new Set(dates.map(getChinaDateKey)).size;
  const longestStreak = getLongestStreak(dates);
  const continuousDays = getContinuousDays(dates);
  const dateKeys = getRecentDateKeys(90);
  const heatMap = new Map(dateKeys.map((key) => [key, 0]));
  answers.forEach((answer) => {
    const key = getChinaDateKey(answer.createdAt);
    if (heatMap.has(key)) heatMap.set(key, (heatMap.get(key) ?? 0) + 1);
  });
  const knowledgeStats = roots.map((root) => {
    const childIds = root.children.map((child) => child.id);
    const rows = answers.filter(
      (answer) =>
        answer.knowledgePointId === root.id ||
        answer.parentId === root.id ||
        childIds.includes(answer.knowledgePointId)
    );
    const right = rows.filter((answer) => answer.isCorrect).length;
    return {
      id: root.id,
      name: root.name,
      total: rows.length,
      accuracy: rows.length ? Math.round((right / rows.length) * 100) : 0,
    };
  });

  return (
    <main className="space-y-6">
      <section className="border-b border-hairline pb-6">
        <p className="geist-eyebrow">ACCOUNT & SETTINGS</p>
        <h1 className="geist-heading-lg mt-2">个人中心</h1>
        <p className="geist-body-md mt-2">管理个人信息、目标考试日期与 AI 模型配置。</p>
      </section>

      <section className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
        <Card className="h-fit p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <Avatar className="h-16 w-16 shrink-0">
              <AvatarFallback className="text-xl">
                {user.name.slice(0, 1).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="geist-eyebrow">PROFILE</p>
              <h2 className="geist-heading-md mt-1 truncate">{user.name}</h2>
              <p className="geist-body-sm mt-0.5 break-all">{user.email}</p>
              <p className="geist-body-sm mt-1">注册于 {formatDate(user.createdAt)}</p>
            </div>
          </div>

          <div className="mt-6 rounded-[10px] border border-hairline bg-canvas p-4">
            <p className="geist-eyebrow">TARGET EXAM</p>
            {user.targetExamDate ? (
              <>
                <p className="mt-2 font-mono text-xl font-semibold text-ink">
                  {user.targetExamDate.toISOString().slice(0, 10)}
                </p>
                <p className="geist-body-sm mt-1">
                  距离目标还有{' '}
                  <span className="font-mono font-medium text-ink">
                    {daysUntil(user.targetExamDate)}
                  </span>{' '}
                  天
                </p>
              </>
            ) : (
              <p className="geist-body-sm mt-2">还未设置，可在右侧配置目标考试时间。</p>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 divide-x divide-hairline rounded-[10px] border border-hairline bg-canvas text-center">
            <div className="p-3">
              <p className="geist-body-sm">连续</p>
              <p className="mt-1 font-mono text-lg font-semibold text-ink">{continuousDays}天</p>
            </div>
            <div className="p-3">
              <p className="geist-body-sm">学习</p>
              <p className="mt-1 font-mono text-lg font-semibold text-ink">{studiedDays}天</p>
            </div>
            <div className="p-3">
              <p className="geist-body-sm">最长</p>
              <p className="mt-1 font-mono text-lg font-semibold text-ink">{longestStreak}天</p>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <ProfileForms
            initialName={user.name}
            initialTargetExamDate={user.targetExamDate?.toISOString().slice(0, 10) ?? null}
          />
          <AISettingsCard />
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="geist-eyebrow">TOTAL ANSWERED</p>
          <p className="mt-3 font-mono text-3xl font-semibold text-ink">{total}</p>
          <p className="geist-body-sm mt-1">累计做题</p>
        </Card>
        <Card className="p-5">
          <p className="geist-eyebrow">ACCURACY</p>
          <p className="mt-3 font-mono text-3xl font-semibold text-ink">
            {total ? Math.round((correct / total) * 100) : 0}%
          </p>
          <p className="geist-body-sm mt-1">累计正确率</p>
        </Card>
        <Card className="p-5">
          <p className="geist-eyebrow">STUDIED DAYS</p>
          <p className="mt-3 font-mono text-3xl font-semibold text-ink">{studiedDays}</p>
          <p className="geist-body-sm mt-1">累计学习天数</p>
        </Card>
        <Card className="p-5">
          <p className="geist-eyebrow">LONGEST STREAK</p>
          <p className="mt-3 font-mono text-3xl font-semibold text-ink">{longestStreak}天</p>
          <p className="geist-body-sm mt-1">最长连续学习</p>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <p className="geist-eyebrow">MASTERY BREAKDOWN</p>
          <h2 className="geist-heading-md mt-1.5">知识点掌握</h2>
          <div className="mt-5 space-y-4">
            {knowledgeStats.map((item) => (
              <div key={item.id}>
                <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                  <span className="truncate font-medium text-ink">
                    {item.name}{' '}
                    <span className="font-mono text-xs font-normal text-mute">{item.total} 题</span>
                  </span>
                  <span className="font-mono text-xs font-medium text-ink">{item.accuracy}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-hairline-soft">
                  <div
                    className="h-full rounded-full bg-ink"
                    style={{ width: `${item.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-6">
          <p className="geist-eyebrow">90-DAY HEATMAP</p>
          <h2 className="geist-heading-md mt-1.5">最近 90 天学习热力图</h2>
          <div className="mt-5 grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto pb-2">
            {dateKeys.map((date) => {
              const count = heatMap.get(date) ?? 0;
              return (
                <div
                  key={date}
                  title={`${date}：${count} 题`}
                  className={`h-3.5 w-3.5 rounded-[3px] ${heatClass(count)}`}
                />
              );
            })}
          </div>
          <p className="geist-body-sm mt-4">颜色越深，表示当天做题量越多。</p>
        </Card>
      </section>
    </main>
  );
}

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { HISTORY_PAGE_SIZE } from '@/lib/constants';

export default async function ExamHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const params = await searchParams;
  const page = Math.max(1, Math.min(10_000, Number(params?.page) || 1));

  const [attempts, total, trendPool] = await Promise.all([
    prisma.examAttempt.findMany({
      where: { userId: session.user.id },
      orderBy: { startedAt: 'desc' },
      skip: (page - 1) * HISTORY_PAGE_SIZE,
      take: HISTORY_PAGE_SIZE,
      select: {
        id: true,
        status: true,
        startedAt: true,
        totalScore: true,
        exam: { select: { title: true, totalScore: true } },
      },
    }),
    prisma.examAttempt.count({ where: { userId: session.user.id } }),
    prisma.examAttempt.findMany({
      where: { userId: session.user.id, status: 'COMPLETED' },
      orderBy: { startedAt: 'asc' },
      take: 30,
      select: { id: true, totalScore: true },
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / HISTORY_PAGE_SIZE));
  const maxScore = Math.max(1, ...trendPool.map((a) => a.totalScore ?? 0));

  return (
    <main className="space-y-6">
      <section className="border-b border-hairline pb-6">
        <p className="geist-eyebrow">EXAM HISTORY</p>
        <h1 className="geist-heading-lg mt-2">考试历史</h1>
        <p className="geist-body-md mt-2">复盘每一次模拟考试，观察成绩变化趋势。</p>
      </section>
      <Card className="p-6">
        <p className="geist-eyebrow">SCORE TREND</p>
        <h2 className="geist-heading-md mb-5 mt-1.5">成绩趋势</h2>
        {trendPool.length ? (
          <div className="flex h-40 items-end gap-2.5">
            {trendPool.map((attempt) => (
              <div key={attempt.id} className="flex flex-1 flex-col items-center gap-2">
                <div
                  className="w-full rounded-t-[4px] bg-ink"
                  style={{
                    height: `${Math.max(8, ((attempt.totalScore ?? 0) / maxScore) * 124)}px`,
                  }}
                />
                <span className="font-mono text-xs text-mute">{attempt.totalScore}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="geist-body-md">暂无已完成的模拟考试记录。</p>
        )}
      </Card>
      <div className="space-y-3">
        {attempts.map((attempt) => (
          <Link
            key={attempt.id}
            href={`/exam/${attempt.id}/result`}
            className="ose-card-interactive flex flex-col justify-between gap-3 p-5 md:flex-row md:items-center"
          >
            <div>
              <h2 className="text-base font-semibold text-ink">{attempt.exam.title}</h2>
              <p className="geist-body-sm mt-1 font-mono">
                {new Intl.DateTimeFormat('zh-CN', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }).format(attempt.startedAt)}
              </p>
            </div>
            <span className="w-fit rounded-full border border-hairline bg-canvas px-3 py-1 font-mono text-sm font-medium text-ink">
              {attempt.status === 'COMPLETED'
                ? `${attempt.totalScore}/${attempt.exam.totalScore}`
                : '未完成'}
            </span>
          </Link>
        ))}
      </div>
      {totalPages > 1 ? (
        <nav className="flex items-center justify-center gap-2" aria-label="分页">
          {page > 1 ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/exam/history?page=${page - 1}`}>上一页</Link>
            </Button>
          ) : null}
          <span className="rounded-[6px] border border-hairline bg-canvas-elevated px-3 py-1.5 font-mono text-xs text-mute">
            {page}/{totalPages}
          </span>
          {page < totalPages ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/exam/history?page=${page + 1}`}>下一页</Link>
            </Button>
          ) : null}
        </nav>
      ) : null}
    </main>
  );
}

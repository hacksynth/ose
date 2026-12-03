import Link from 'next/link';
import { Clock3, FileText, History } from 'lucide-react';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ExamActions, GenerateExamButton } from '@/components/exam-actions';

export default async function ExamPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const [exams, inProgress] = await Promise.all([
    prisma.exam.findMany({
      where: userId
        ? { OR: [{ createdByUserId: null }, { createdByUserId: userId }] }
        : { createdByUserId: null },
      orderBy: { createdAt: 'asc' },
      include: {
        _count: { select: { questions: true } },
        attempts: {
          where: { userId: userId ?? '' },
          orderBy: { startedAt: 'desc' },
          select: { id: true, status: true, totalScore: true, startedAt: true },
        },
      },
    }),
    userId
      ? prisma.examAttempt.findFirst({
          where: { userId, status: 'IN_PROGRESS' },
          orderBy: { startedAt: 'desc' },
          include: { exam: { select: { title: true } } },
        })
      : null,
  ]);
  return (
    <main className="space-y-6">
      <section className="flex flex-col justify-between gap-4 border-b border-hairline pb-6 md:flex-row md:items-end">
        <div>
          <p className="geist-eyebrow">MOCK EXAM</p>
          <h1 className="geist-heading-lg mt-2">模拟考试</h1>
          <p className="geist-body-md mt-2">按真实考试节奏完成整套训练，交卷后统一判分。</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <GenerateExamButton />
          <Button asChild variant="secondary">
            <Link href="/exam/history">
              <History className="h-4 w-4" />
              考试历史
            </Link>
          </Button>
        </div>
      </section>

      {inProgress ? (
        <Card className="flex flex-col justify-between gap-4 border-warning/40 bg-warning-soft/40 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="geist-eyebrow text-warning-deep">IN PROGRESS</p>
            <p className="mt-1 text-base font-semibold text-ink">
              有一场未完成的考试：{inProgress.exam.title}
            </p>
          </div>
          <Button asChild>
            <Link href={`/exam/${inProgress.id}`}>继续考试</Link>
          </Button>
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {exams.map((exam) => {
          const completed = exam.attempts.filter((a) => a.status === 'COMPLETED');
          const bestScore = completed.reduce((max, a) => Math.max(max, a.totalScore ?? 0), 0);
          const last = exam.attempts[0];
          return (
            <Card key={exam.id} className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="rounded-full border border-hairline bg-canvas px-2.5 py-0.5 font-mono text-xs font-medium text-ink">
                      {exam.session === 'AM'
                        ? '上午卷'
                        : exam.session === 'PM'
                          ? '下午卷'
                          : '全真卷'}
                    </span>
                    <span className="rounded-full border border-hairline bg-canvas px-2.5 py-0.5 font-mono text-xs text-body">
                      {exam._count.questions} 题
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-hairline bg-canvas px-2.5 py-0.5 font-mono text-xs text-mute">
                      <Clock3 className="h-3 w-3" />
                      {exam.timeLimit} 分钟
                    </span>
                  </div>
                  <FileText className="h-4 w-4 shrink-0 text-mute" />
                </div>
                <h2 className="geist-heading-md mt-4">{exam.title}</h2>
                <p className="geist-body-sm mt-2">
                  历史最高分：
                  <span className="font-mono font-medium text-ink">
                    {bestScore ? `${bestScore}/${exam.totalScore}` : '暂无'}
                  </span>
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2 border-t border-hairline pt-4">
                <ExamActions
                  exam={{
                    id: exam.id,
                    title: exam.title,
                    session: exam.session,
                    timeLimit: exam.timeLimit,
                    totalScore: exam.totalScore,
                    questionCount: exam._count.questions,
                    bestScore,
                    lastAttempt: last ?? null,
                  }}
                />
                {last?.status === 'COMPLETED' ? (
                  <Button asChild variant="secondary">
                    <Link href={`/exam/${last.id}/result`}>查看成绩</Link>
                  </Button>
                ) : null}
              </div>
            </Card>
          );
        })}
      </div>
    </main>
  );
}

import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getNextExamCountdown } from '@/lib/stats';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlanGenerateForm } from '@/components/plan-generate-form';
import { PlanDeleteButton } from '@/components/plan-delete-button';
import { PAGE_SIZE_DEFAULT } from '@/lib/constants';

const PAGE_SIZE = PAGE_SIZE_DEFAULT;

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const params = await searchParams;
  const page = Math.max(1, Math.min(10_000, Number(params?.page) || 1));
  const [plans, total, user] = await Promise.all([
    prisma.studyPlan.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        title: true,
        status: true,
        targetExamDate: true,
        totalDays: true,
        createdAt: true,
        days: { select: { completed: true } },
      },
    }),
    prisma.studyPlan.count({ where: { userId: session.user.id } }),
    prisma.user.findUnique({ where: { id: session.user.id }, select: { targetExamDate: true } }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const exam = getNextExamCountdown();
  const defaultTargetDate = user?.targetExamDate ?? exam.date;

  return (
    <main className="space-y-6">
      <section className="border-b border-hairline pb-6">
        <p className="geist-eyebrow">STUDY PLAN</p>
        <h1 className="geist-heading-lg mt-2">智能学习计划</h1>
        <p className="geist-body-md mt-2">根据薄弱点和考试日期生成可执行的每日任务。</p>
      </section>

      <Card className="p-6">
        <p className="geist-eyebrow">NEW PLAN</p>
        <h2 className="geist-heading-md mb-5 mt-1.5">生成新计划</h2>
        <PlanGenerateForm defaultDate={defaultTargetDate.toISOString().slice(0, 10)} />
      </Card>

      <section className="grid gap-4 md:grid-cols-2">
        {plans.map((plan) => {
          const completed = plan.days.filter((day) => day.completed).length;
          const ratio = plan.days.length ? (completed / plan.days.length) * 100 : 0;
          return (
            <article key={plan.id} className="ose-card-interactive relative p-6">
              <div className="flex items-start justify-between gap-3">
                <Link href={`/plan/${plan.id}`} className="min-w-0 flex-1">
                  <span className="inline-flex rounded-full border border-hairline bg-canvas px-2.5 py-0.5 font-mono text-[11px] font-medium uppercase text-ink">
                    {plan.status}
                  </span>
                  <h2 className="geist-heading-md mt-3">{plan.title}</h2>
                  <p className="geist-body-sm mt-1.5 font-mono">
                    目标日期 {plan.targetExamDate.toISOString().slice(0, 10)} · {completed}/
                    {plan.days.length} 天已完成
                  </p>
                </Link>
                <PlanDeleteButton planId={plan.id} className="shrink-0" />
              </div>
              <Link href={`/plan/${plan.id}`} aria-label={`查看${plan.title}`}>
                <div
                  className="mt-4 h-1.5 overflow-hidden rounded-full bg-hairline-soft"
                  role="progressbar"
                  aria-valuenow={Math.round(ratio)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="h-full rounded-full bg-ink" style={{ width: `${ratio}%` }} />
                </div>
              </Link>
            </article>
          );
        })}
      </section>

      {totalPages > 1 ? (
        <nav className="flex items-center justify-center gap-2" aria-label="分页">
          {page > 1 ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/plan?page=${page - 1}`}>上一页</Link>
            </Button>
          ) : null}
          <span className="rounded-[6px] border border-hairline bg-canvas-elevated px-3 py-1.5 font-mono text-xs text-mute">
            {page}/{totalPages}
          </span>
          {page < totalPages ? (
            <Button asChild variant="secondary" size="sm">
              <Link href={`/plan?page=${page + 1}`}>下一页</Link>
            </Button>
          ) : null}
        </nav>
      ) : null}
    </main>
  );
}

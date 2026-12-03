import { notFound, redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card } from '@/components/ui/card';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import { PlanDayToggle } from '@/components/plan-day-toggle';
import { PlanDeleteButton } from '@/components/plan-delete-button';

export default async function PlanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const { id } = await params;
  const plan = await prisma.studyPlan.findFirst({
    where: { id, userId: session.user.id },
    include: { days: { orderBy: { dayNumber: 'asc' } } },
  });
  if (!plan) notFound();
  const completed = plan.days.filter((day) => day.completed).length;
  const today = new Date().toISOString().slice(0, 10);
  const pct = Math.round((completed / Math.max(1, plan.days.length)) * 100);

  return (
    <main className="space-y-6">
      <Card className="p-6 sm:p-8">
        <p className="geist-eyebrow">PLAN DETAIL</p>
        <h1 className="geist-heading-lg mt-2">{plan.title}</h1>
        <p className="geist-body-sm mt-2 font-mono">
          目标 {plan.targetExamDate.toISOString().slice(0, 10)} · 共 {plan.totalDays} 天 · 完成{' '}
          {pct}%
        </p>
        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-hairline-soft">
          <div className="h-full rounded-full bg-ink" style={{ width: `${pct}%` }} />
        </div>
      </Card>

      <Card className="p-6">
        <MarkdownRenderer content={plan.content} />
      </Card>

      <section className="grid gap-4 md:grid-cols-2">
        {plan.days.map((day) => {
          const dateKey = day.date.toISOString().slice(0, 10);
          const tasks = Array.isArray(day.tasks) ? (day.tasks as string[]) : [];
          const isToday = dateKey === today;
          return (
            <Card key={day.id} className={`p-5 ${isToday ? 'border-ink' : ''}`}>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h2 className="font-mono text-sm font-semibold text-ink">
                    第 {day.dayNumber} 天 · {dateKey}
                  </h2>
                  {isToday ? (
                    <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[10px] font-medium uppercase text-on-primary">
                      TODAY
                    </span>
                  ) : null}
                </div>
                <PlanDayToggle
                  planId={plan.id}
                  dayNumber={day.dayNumber}
                  initialCompleted={day.completed}
                />
              </div>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-body">
                {tasks.map((task, index) => (
                  <li key={index}>{task}</li>
                ))}
              </ul>
            </Card>
          );
        })}
      </section>

      <section className="flex justify-end border-t border-hairline pt-4">
        <PlanDeleteButton planId={plan.id} afterDelete="redirect" />
      </section>
    </main>
  );
}

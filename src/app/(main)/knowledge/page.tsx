import Link from 'next/link';
import { ChevronRight, Layers3 } from 'lucide-react';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { getTopicAnswerStats, loadKnowledgeTree, rollupStats } from '@/lib/knowledge-stats';

type Status = '未学习' | '学习中' | '已掌握';
function statusClass(status: Status) {
  if (status === '已掌握') return 'border-link/25 bg-link-soft/50 text-link-deep';
  if (status === '学习中') return 'border-ink/20 bg-hairline-soft text-ink';
  return 'border-hairline bg-canvas text-mute';
}
function deriveStatus(done: number, accuracy: number): Status {
  if (done === 0) return '未学习';
  return accuracy > 80 ? '已掌握' : '学习中';
}

export default async function KnowledgePage() {
  const session = await auth();
  const userId = session?.user?.id;
  const [roots, topicStats, tree] = await Promise.all([
    prisma.knowledgePoint.findMany({
      where: { parentId: null },
      orderBy: { sortOrder: 'asc' },
      include: {
        children: {
          orderBy: { sortOrder: 'asc' },
          include: { _count: { select: { questions: true } } },
        },
        _count: { select: { questions: true } },
      },
    }),
    userId ? getTopicAnswerStats(userId) : Promise.resolve(new Map()),
    loadKnowledgeTree(),
  ]);

  return (
    <main className="space-y-6">
      <section className="border-b border-hairline pb-6">
        <p className="geist-eyebrow">KNOWLEDGE MAP</p>
        <h1 className="geist-heading-lg mt-2">知识点体系</h1>
        <p className="geist-body-md mt-2">展开一级知识点，查看题量、正确率和掌握状态。</p>
      </section>
      <div className="space-y-4">
        {roots.map((root) => {
          const rootStat = rollupStats(tree.descendantsOf, topicStats, root.id);
          const rootStatus = deriveStatus(rootStat.total, rootStat.accuracy);
          const count =
            root._count.questions +
            root.children.reduce((sum, child) => sum + child._count.questions, 0);
          return (
            <details key={root.id} className="ose-card group p-5" open>
              <summary className="flex cursor-pointer list-none flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-hairline bg-canvas text-ink">
                    <Layers3 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="geist-heading-md">{root.name}</h2>
                    <p className="geist-body-sm mt-0.5 font-mono">
                      {count} 道题 · 已做 {rootStat.total} · 正确率 {rootStat.accuracy}%
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium sm:shrink-0 ${statusClass(rootStatus)}`}
                >
                  {rootStatus}
                </span>
              </summary>
              <div className="mt-5 grid gap-3 border-t border-hairline pt-5 md:grid-cols-2">
                {root.children.map((child) => {
                  const childStat = rollupStats(tree.descendantsOf, topicStats, child.id);
                  const childStatus = deriveStatus(childStat.total, childStat.accuracy);
                  return (
                    <Link
                      key={child.id}
                      href={`/knowledge/${child.id}`}
                      className="rounded-[10px] border border-hairline bg-canvas p-4 transition-colors hover:border-[#d4d4d4] hover:bg-canvas-elevated"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-semibold text-ink">{child.name}</h3>
                          <p className="geist-body-sm mt-1 font-mono">
                            {child._count.questions} 道题 · 已做 {childStat.total}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-mute" />
                      </div>
                      <div
                        className="mt-3 h-1.5 overflow-hidden rounded-full bg-hairline"
                        role="progressbar"
                        aria-valuenow={childStat.accuracy}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${child.name} 正确率 ${childStat.accuracy}%`}
                      >
                        <div
                          className="h-full rounded-full bg-ink"
                          style={{ width: `${childStat.accuracy}%` }}
                        />
                      </div>
                      <span
                        className={`mt-3 inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${statusClass(childStatus)}`}
                      >
                        {childStatus}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </details>
          );
        })}
      </div>
    </main>
  );
}

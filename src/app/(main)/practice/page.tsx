import Link from 'next/link';
import { ArrowUpRight, BookOpenCheck, ClipboardPenLine, Sparkles } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PracticeFilterCards } from '@/components/practice-filter-cards';
import { getTopicAnswerStats, loadKnowledgeTree, rollupStats } from '@/lib/knowledge-stats';

export default async function PracticePage() {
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
      },
    }),
    userId ? getTopicAnswerStats(userId) : Promise.resolve(new Map()),
    loadKnowledgeTree(),
  ]);

  return (
    <main className="space-y-8">
      <section className="border-b border-hairline pb-6">
        <p className="geist-eyebrow">PRACTICE CENTER</p>
        <h1 className="geist-heading-lg mt-2">练习中心</h1>
        <p className="geist-body-md mt-2 max-w-2xl">
          按知识点查漏补缺，或使用随机练习、顺序练习与案例分析保持备考手感。
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="geist-eyebrow">AI STUDIO</span>
              <Sparkles className="h-4 w-4 text-ink" />
            </div>
            <h2 className="geist-heading-md mt-4">AI 智能出题</h2>
            <p className="geist-body-md mt-2">根据薄弱知识点定向生成选择题或案例分析题。</p>
          </div>
          <div className="mt-6">
            <Button asChild className="w-full sm:w-auto">
              <Link href="/practice/ai-generate">进入 AI 出题</Link>
            </Button>
          </div>
        </Card>

        <PracticeFilterCards />

        <Card className="flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center justify-between">
              <span className="geist-eyebrow">CASE STUDY</span>
              <ClipboardPenLine className="h-4 w-4 text-ink" />
            </div>
            <h2 className="geist-heading-md mt-4">案例分析练习</h2>
            <p className="geist-body-md mt-2">
              系统训练下午场案例分析题：需求分析、架构设计、数据库与 UML。
            </p>
          </div>
          <div className="mt-6">
            <Button asChild variant="secondary" className="w-full sm:w-auto">
              <Link href="/practice/case">进入案例题</Link>
            </Button>
          </div>
        </Card>
      </section>

      <section>
        <div className="mb-4">
          <p className="geist-eyebrow">BY KNOWLEDGE MODULE</p>
          <h2 className="geist-heading-md mt-1">按知识点练习</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {roots.map((root) => {
            const stat = rollupStats(tree.descendantsOf, topicStats, root.id);
            const count = root.children.reduce((sum, child) => sum + child._count.questions, 0);
            return (
              <Link
                href={`/practice/topic/${root.id}`}
                key={root.id}
                className="ose-card-interactive group flex flex-col justify-between p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <BookOpenCheck className="h-4 w-4 text-mute transition-colors group-hover:text-ink" />
                    <ArrowUpRight className="h-4 w-4 text-faint transition-colors group-hover:text-ink" />
                  </div>
                  <h3 className="geist-heading-md mt-4">{root.name}</h3>
                  <p className="geist-body-sm mt-1.5 line-clamp-2">
                    {root.children
                      .map((child) => child.name)
                      .slice(0, 4)
                      .join(' · ')}
                  </p>
                </div>
                <div className="mt-6 grid grid-cols-3 divide-x divide-hairline rounded-[8px] border border-hairline bg-canvas text-center">
                  <div className="px-2 py-2.5">
                    <span className="block font-mono text-base font-semibold text-ink">
                      {count}
                    </span>
                    <span className="geist-body-sm">题目</span>
                  </div>
                  <div className="px-2 py-2.5">
                    <span className="block font-mono text-base font-semibold text-ink">
                      {stat.total}
                    </span>
                    <span className="geist-body-sm">已做</span>
                  </div>
                  <div className="px-2 py-2.5">
                    <span className="block font-mono text-base font-semibold text-ink">
                      {stat.accuracy}%
                    </span>
                    <span className="geist-body-sm">正确率</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </main>
  );
}

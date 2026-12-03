import Link from 'next/link';
import { ArrowUpRight, ClipboardPenLine } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';

export default async function CasePracticePage() {
  const session = await auth();
  const userId = session?.user?.id;
  const [cases, answeredSubIds] = await Promise.all([
    prisma.question.findMany({
      where: { type: 'CASE_ANALYSIS' },
      orderBy: { questionNumber: 'asc' },
      select: {
        id: true,
        content: true,
        questionNumber: true,
        difficulty: true,
        knowledgePoint: { select: { name: true, parent: { select: { name: true } } } },
        caseScenario: { select: { subQuestions: { select: { id: true } } } },
      },
    }),
    userId
      ? prisma.userCaseAnswer.findMany({ where: { userId }, select: { caseSubQuestionId: true } })
      : Promise.resolve([] as Array<{ caseSubQuestionId: string }>),
  ]);
  const answered = new Set(answeredSubIds.map((row) => row.caseSubQuestionId));

  return (
    <main className="space-y-6">
      <section className="border-b border-hairline pb-6">
        <p className="geist-eyebrow">CASE ANALYSIS</p>
        <h1 className="geist-heading-lg mt-2">案例分析练习</h1>
        <p className="geist-body-md mt-2">
          覆盖下午场常见的系统分析、数据库设计、UML 建模、架构与算法案例题。
        </p>
      </section>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cases.map((item) => {
          const isAnswered =
            item.caseScenario?.subQuestions.some((sub) => answered.has(sub.id)) ?? false;
          return (
            <Link
              key={item.id}
              href={`/practice/case/${item.id}`}
              className="ose-card-interactive group flex flex-col justify-between p-6"
            >
              <div>
                <div className="flex items-center justify-between">
                  <ClipboardPenLine className="h-4 w-4 text-mute transition-colors group-hover:text-ink" />
                  <ArrowUpRight className="h-4 w-4 text-faint transition-colors group-hover:text-ink" />
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  <span className="rounded-full border border-hairline bg-canvas px-2.5 py-0.5 font-mono text-xs font-medium text-ink">
                    第 {item.questionNumber} 题
                  </span>
                  <span className="rounded-full border border-hairline bg-canvas px-2.5 py-0.5 text-xs font-medium text-body">
                    {item.knowledgePoint.name}
                  </span>
                  <span className="rounded-full border border-hairline bg-canvas px-2.5 py-0.5 font-mono text-xs text-mute">
                    难度 {item.difficulty}
                  </span>
                </div>
                <h2 className="geist-heading-md mt-4 line-clamp-3">{item.content}</h2>
              </div>
              <p
                className={`mt-5 border-t border-hairline pt-3 text-xs font-medium ${
                  isAnswered ? 'text-link' : 'text-mute'
                }`}
              >
                {isAnswered ? '已作答 · 可查看解析或重做' : '未作答'}
              </p>
            </Link>
          );
        })}
      </div>
    </main>
  );
}

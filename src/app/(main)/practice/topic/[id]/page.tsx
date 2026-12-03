import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, FileQuestion } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { getDescendantTopicIds } from '@/lib/knowledge-stats';
import { getQuestionHistory, type QuestionHistoryEntry } from '@/lib/question-history';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StartPracticeButton } from '@/components/start-practice-button';

export default async function TopicPracticePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [session, topic] = await Promise.all([
    auth(),
    prisma.knowledgePoint.findUnique({
      where: { id },
      include: { children: { orderBy: { sortOrder: 'asc' } } },
    }),
  ]);
  if (!topic) notFound();

  const userId = session?.user?.id;
  const topicIds = await getDescendantTopicIds(id);
  const questions = await prisma.question.findMany({
    where: { knowledgePointId: { in: topicIds } },
    orderBy: [{ year: 'desc' }, { questionNumber: 'asc' }],
    select: {
      id: true,
      content: true,
      questionNumber: true,
      knowledgePoint: { select: { name: true, parent: { select: { name: true } } } },
    },
  });

  const history: Map<string, QuestionHistoryEntry> = userId
    ? await getQuestionHistory(
        userId,
        questions.map((q) => q.id)
      )
    : new Map();

  return (
    <main className="mx-auto max-w-5xl space-y-6">
      <div>
        <Button asChild variant="secondary" size="sm">
          <Link href="/practice">
            <ArrowLeft className="h-4 w-4" />
            返回练习中心
          </Link>
        </Button>
      </div>
      <Card className="p-6 sm:p-8">
        <p className="geist-eyebrow">TOPIC PRACTICE</p>
        <h1 className="geist-heading-lg mt-2">{topic.name}</h1>
        <p className="geist-body-md mt-2">
          共 <span className="font-mono font-medium text-ink">{questions.length}</span> 道题，覆盖{' '}
          <span className="font-mono font-medium text-ink">{topic.children.length || 1}</span>{' '}
          个子知识点。
        </p>
        <div className="mt-6">
          <StartPracticeButton
            payload={{ mode: 'topic', topicId: id, limit: questions.length || 20 }}
          >
            开始本知识点练习
          </StartPracticeButton>
        </div>
      </Card>
      <div className="space-y-3">
        {questions.map((question) => {
          const h = history.get(question.id);
          return (
            <Card key={question.id} className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <p className="font-mono text-xs text-mute">
                      第 {question.questionNumber} 题 ·{' '}
                      {question.knowledgePoint.parent?.name ?? question.knowledgePoint.name} /{' '}
                      {question.knowledgePoint.name}
                    </p>
                    {h ? (
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                          h.lastIsCorrect
                            ? 'border-link/25 bg-link-soft/50 text-link-deep'
                            : 'border-error/25 bg-error-soft text-error'
                        }`}
                      >
                        做过 {h.attempts} 次 · 上次 {h.lastIsCorrect ? '正确' : '错误'}
                      </span>
                    ) : (
                      <span className="rounded-full border border-hairline bg-canvas px-2 py-0.5 text-xs text-mute">
                        未做过
                      </span>
                    )}
                  </div>
                  <h2 className="text-base font-medium leading-relaxed text-ink">
                    {question.content}
                  </h2>
                </div>
                <FileQuestion className="h-4 w-4 shrink-0 text-mute" />
              </div>
            </Card>
          );
        })}
      </div>
    </main>
  );
}

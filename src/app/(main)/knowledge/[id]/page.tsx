import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpenCheck, ClipboardPenLine } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { getChoiceAnswerEvents, getDescendantTopicIds } from '@/lib/knowledge-stats';
import { auth } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StartPracticeButton } from '@/components/start-practice-button';

export default async function KnowledgeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  const userId = session?.user?.id;
  const topic = await prisma.knowledgePoint.findUnique({
    where: { id },
    include: { parent: true, children: true },
  });
  if (!topic) notFound();
  const ids = await getDescendantTopicIds(id);
  const [questions, answerEvents, wrongCount] = await Promise.all([
    prisma.question.findMany({
      where: { knowledgePointId: { in: ids } },
      orderBy: [{ type: 'asc' }, { questionNumber: 'asc' }],
      select: { id: true, type: true, content: true, questionNumber: true },
    }),
    userId ? getChoiceAnswerEvents(userId) : Promise.resolve([]),
    userId
      ? prisma.wrongNote.count({ where: { userId, question: { knowledgePointId: { in: ids } } } })
      : 0,
  ]);
  const topicAnswerEvents = answerEvents.filter((answer) => ids.includes(answer.knowledgePointId));
  const answerTotal = topicAnswerEvents.length;
  const answerCorrect = topicAnswerEvents.filter((answer) => answer.isCorrect).length;
  const choices = questions.filter((q) => q.type === 'CHOICE');
  const cases = questions.filter((q) => q.type === 'CASE_ANALYSIS');
  const accuracy = answerTotal ? Math.round((answerCorrect / answerTotal) * 100) : 0;

  return (
    <main className="space-y-6">
      <div>
        <Button asChild variant="secondary" size="sm">
          <Link href="/knowledge">
            <ArrowLeft className="h-4 w-4" />
            返回知识点
          </Link>
        </Button>
      </div>
      <Card className="p-6 sm:p-8">
        <p className="geist-eyebrow">{topic.parent?.name ?? '一级知识点'}</p>
        <h1 className="geist-heading-lg mt-2">{topic.name}</h1>
        <p className="geist-body-md mt-2">{topic.description ?? '软考系统分析师核心考点'}</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <div className="rounded-[12px] border border-hairline bg-canvas p-5">
            <p className="geist-eyebrow">ANSWERED</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-ink">{answerTotal}</p>
            <p className="geist-body-sm mt-1">做题数</p>
          </div>
          <div className="rounded-[12px] border border-hairline bg-canvas p-5">
            <p className="geist-eyebrow">ACCURACY</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-ink">{accuracy}%</p>
            <p className="geist-body-sm mt-1">正确率</p>
          </div>
          <div className="rounded-[12px] border border-hairline bg-canvas p-5">
            <p className="geist-eyebrow">WRONG NOTES</p>
            <p className="mt-2 font-mono text-3xl font-semibold text-ink">{wrongCount}</p>
            <p className="geist-body-sm mt-1">错题数</p>
          </div>
        </div>
        <div className="mt-6">
          <StartPracticeButton
            payload={{ mode: 'topic', topicId: id, limit: choices.length || 20 }}
            className="w-full sm:w-auto"
          >
            练习本知识点
          </StartPracticeButton>
        </div>
      </Card>
      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="geist-heading-md mb-4 flex items-center gap-2">
            <BookOpenCheck className="h-4 w-4 text-mute" />
            选择题
          </h2>
          <div className="space-y-2.5">
            {choices.map((q) => (
              <Link
                key={q.id}
                href={`/practice/topic/${id}`}
                className="block rounded-[8px] border border-hairline bg-canvas p-3.5 text-sm text-ink transition-colors hover:border-[#d4d4d4] hover:bg-canvas-elevated"
              >
                <span className="mr-2 font-mono text-xs text-mute">#{q.questionNumber}</span>
                {q.content}
              </Link>
            ))}
            {!choices.length ? <p className="geist-body-md">暂无选择题</p> : null}
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="geist-heading-md mb-4 flex items-center gap-2">
            <ClipboardPenLine className="h-4 w-4 text-mute" />
            案例分析题
          </h2>
          <div className="space-y-2.5">
            {cases.map((q) => (
              <Link
                key={q.id}
                href={`/practice/case/${q.id}`}
                className="block rounded-[8px] border border-hairline bg-canvas p-3.5 text-sm text-ink transition-colors hover:border-[#d4d4d4] hover:bg-canvas-elevated"
              >
                <span className="mr-2 font-mono text-xs text-mute">#{q.questionNumber}</span>
                {q.content}
              </Link>
            ))}
            {!cases.length ? <p className="geist-body-md">暂无案例题</p> : null}
          </div>
        </Card>
      </section>
    </main>
  );
}

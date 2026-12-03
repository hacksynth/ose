import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { CheckCircle2, XCircle } from 'lucide-react';
import { auth } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CaseFigures } from '@/components/case-figures';

export default async function ExamResultPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const { attemptId } = await params;
  const attempt = await prisma.examAttempt.findFirst({
    where: { id: attemptId, userId: session.user.id },
    include: {
      exam: {
        include: {
          questions: {
            orderBy: { orderNumber: 'asc' },
            include: {
              question: {
                include: {
                  options: { orderBy: { label: 'asc' } },
                  knowledgePoint: { include: { parent: true } },
                  caseScenario: { include: { subQuestions: { orderBy: { subNumber: 'asc' } } } },
                },
              },
            },
          },
        },
      },
      answers: true,
    },
  });
  if (!attempt) notFound();
  const previous = await prisma.examAttempt.findFirst({
    where: {
      userId: session.user.id,
      examId: attempt.examId,
      status: 'COMPLETED',
      startedAt: { lt: attempt.startedAt },
    },
    orderBy: { startedAt: 'desc' },
  });
  const passScore = Math.ceil(attempt.exam.totalScore * 0.6);
  const pass = (attempt.totalScore ?? 0) >= passScore;
  const diff =
    previous?.totalScore != null && attempt.totalScore != null
      ? attempt.totalScore - previous.totalScore
      : null;
  const subIds = attempt.exam.questions.flatMap(
    (examQuestion) => examQuestion.question.caseScenario?.subQuestions.map((sub) => sub.id) ?? []
  );
  const caseAnswers = subIds.length
    ? await prisma.userCaseAnswer.findMany({
        where: { userId: session.user.id, caseSubQuestionId: { in: subIds } },
      })
    : [];
  const caseGradeBySubId = new Map(
    caseAnswers.map((item) => [
      item.caseSubQuestionId,
      { score: item.score ?? 0, feedback: item.feedback ?? '' },
    ])
  );
  return (
    <main className="space-y-6">
      <Card className="p-6 sm:p-8">
        <p className="geist-eyebrow">EXAM REPORT</p>
        <h1 className="geist-heading-lg mt-2">{attempt.exam.title}</h1>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-[12px] border border-hairline bg-canvas p-5">
            <p className="geist-eyebrow">TOTAL SCORE</p>
            <p className="mt-3 font-mono text-3xl font-semibold text-ink">
              {attempt.totalScore ?? 0}
              <span className="text-base font-normal text-mute">/{attempt.exam.totalScore}</span>
            </p>
            <p className="geist-body-sm mt-1">总分</p>
          </div>
          <div
            className={`rounded-[12px] border p-5 ${
              pass ? 'border-link/25 bg-link-soft/35' : 'border-error/25 bg-error-soft'
            }`}
          >
            <p className="geist-eyebrow">STATUS</p>
            <p className={`mt-3 text-2xl font-semibold ${pass ? 'text-link-deep' : 'text-error'}`}>
              {pass ? '通过' : '未通过'}
            </p>
            <p className="geist-body-sm mt-1 font-mono">及格线 {passScore} 分</p>
          </div>
          <div className="rounded-[12px] border border-hairline bg-canvas p-5">
            <p className="geist-eyebrow">CHOICE</p>
            <p className="mt-3 font-mono text-3xl font-semibold text-ink">
              {attempt.choiceScore ?? 0}
            </p>
            <p className="geist-body-sm mt-1">选择题得分</p>
          </div>
          <div className="rounded-[12px] border border-hairline bg-canvas p-5">
            <p className="geist-eyebrow">CASE STUDY</p>
            <p className="mt-3 font-mono text-3xl font-semibold text-ink">
              {attempt.caseScore ?? 0}
            </p>
            <p className="geist-body-sm mt-1">案例题得分</p>
          </div>
        </div>
        {diff !== null ? (
          <p className="mt-5 text-sm font-medium text-ink">
            较上次{diff >= 0 ? '提高' : '降低'}了{' '}
            <span className="font-mono text-link">{Math.abs(diff)}</span> 分
          </p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Button asChild className="w-full sm:w-auto">
            <Link href="/wrong-notes">查看错题</Link>
          </Button>
          <Button asChild variant="secondary" className="w-full sm:w-auto">
            <Link href="/exam">返回考试列表</Link>
          </Button>
        </div>
      </Card>

      <div className="space-y-3">
        {attempt.exam.questions.map((examQuestion) => {
          const answer = attempt.answers.find(
            (item) => item.questionId === examQuestion.questionId
          );
          const q = examQuestion.question;
          const correctOption = q.options.find((o) => o.isCorrect);
          return (
            <details key={examQuestion.id} className="ose-card p-5">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-3">
                <h2 className="text-base font-medium leading-relaxed text-ink">
                  <span className="mr-2 font-mono text-xs text-mute">
                    #{examQuestion.orderNumber}
                  </span>
                  {q.content}
                </h2>
                {q.type === 'CHOICE' ? (
                  answer?.isCorrect ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-link" />
                  ) : (
                    <XCircle className="h-5 w-5 shrink-0 text-error" />
                  )
                ) : (
                  <span className="shrink-0 rounded-full border border-hairline bg-canvas px-2.5 py-0.5 font-mono text-xs font-medium text-ink">
                    {answer?.score ?? 0} 分
                  </span>
                )}
              </summary>
              {q.type === 'CHOICE' ? (
                <div className="mt-4 space-y-2 border-t border-hairline pt-4 text-sm">
                  <p className="text-body">
                    你的答案：
                    <span className="font-mono font-medium text-ink">
                      {q.options.find((o) => o.id === answer?.selectedOptionId)?.label ?? '未答'}
                    </span>
                  </p>
                  <p className="font-medium text-link-deep">
                    正确答案：{correctOption?.label}. {correctOption?.content}
                  </p>
                  <p className="leading-relaxed text-body">解析：{q.explanation}</p>
                </div>
              ) : (
                <div className="mt-4 space-y-4 border-t border-hairline pt-4">
                  <CaseFigures figures={q.caseScenario?.figures} />
                  {q.caseScenario?.subQuestions.map((sub) => {
                    const caseMap = (answer?.caseAnswers ?? {}) as Record<string, string>;
                    const grade = caseGradeBySubId.get(sub.id);
                    const subScore = grade?.score ?? 0;
                    return (
                      <div
                        key={sub.id}
                        className="rounded-[12px] border border-hairline bg-canvas p-4 text-sm"
                      >
                        <p className="font-medium text-ink">
                          （{sub.subNumber}）{sub.content}{' '}
                          <span className="font-mono text-xs text-mute">
                            · {subScore}/{sub.score}分
                          </span>
                        </p>
                        <p className="mt-2 text-body">你的答案：{caseMap[sub.id] || '未答'}</p>
                        <p className="mt-2 font-medium text-link-deep">
                          参考答案：{sub.referenceAnswer}
                        </p>
                        {grade?.feedback ? (
                          <p className="mt-2 text-body">批改：{grade.feedback}</p>
                        ) : null}
                        <p className="mt-2 text-mute">解析：{sub.explanation}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </details>
          );
        })}
      </div>
    </main>
  );
}

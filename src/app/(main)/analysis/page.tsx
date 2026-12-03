import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { getUserAnalysis } from '@/lib/analysis';
import { prisma } from '@/lib/prisma';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AIDiagnosisButton } from '@/components/ai-diagnosis-button';

function heat(status: string) {
  if (status === '危险') return 'border-error/30 bg-error-soft text-error-deep';
  if (status === '薄弱') return 'border-warning/35 bg-warning-soft/60 text-warning-deep';
  if (status === '一般') return 'border-hairline bg-hairline-soft/80 text-ink';
  if (status === '良好') return 'border-link/25 bg-link-soft/45 text-link-deep';
  return 'border-hairline bg-canvas text-mute';
}

export default async function AnalysisPage() {
  const session = await auth();
  if (!session?.user?.id) redirect('/login');
  const userId = session.user.id;
  const pageUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { targetExamDate: true },
  });
  const data = await getUserAnalysis(userId, pageUser?.targetExamDate);
  const maxCount = Math.max(1, ...data.trend.map((day) => day.count));
  return (
    <main className="space-y-6">
      <section className="border-b border-hairline pb-6">
        <p className="geist-eyebrow">LEARNING ANALYSIS</p>
        <h1 className="geist-heading-lg mt-2">学情诊断</h1>
        <p className="geist-body-md mt-2">用做题数据定位薄弱环节，生成更精准的复习策略。</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <p className="geist-eyebrow">OVERALL MASTERY</p>
          <p className="mt-3 font-mono text-3xl font-semibold tracking-[-0.04em] text-ink">
            {data.overview.overallMastery}%
          </p>
          <p className="geist-body-sm mt-1">综合掌握度</p>
        </Card>
        <Card className="p-5">
          <p className="geist-eyebrow">PREDICTED SCORE</p>
          <p className="mt-3 font-mono text-3xl font-semibold tracking-[-0.04em] text-ink">
            {data.overview.predictedAMScore}
            <span className="text-base font-normal text-mute">/75</span>
          </p>
          <p className="geist-body-sm mt-1">预测上午分</p>
        </Card>
        <Card className="p-5">
          <p className="geist-eyebrow">TOPICS COVERED</p>
          <p className="mt-3 font-mono text-3xl font-semibold tracking-[-0.04em] text-ink">
            {data.overview.studiedKnowledgePoints}
            <span className="text-base font-normal text-mute">
              /{data.overview.totalKnowledgePoints}
            </span>
          </p>
          <p className="geist-body-sm mt-1">已学习知识点</p>
        </Card>
        <Card className="p-5">
          <p className="geist-eyebrow">PASS PROBABILITY</p>
          <p className="mt-3 font-mono text-3xl font-semibold tracking-[-0.04em] text-link">
            {data.overview.passProbability}
          </p>
          <p className="geist-body-sm mt-1">通过概率</p>
        </Card>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <p className="geist-eyebrow">HEATMAP</p>
          <h2 className="geist-heading-md mt-1.5">知识点掌握热力图</h2>
          <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
            {data.knowledgePoints.map((kp) => (
              <details key={kp.id} className={`rounded-[10px] border p-3.5 ${heat(kp.status)}`}>
                <summary className="cursor-pointer text-sm font-medium">
                  {kp.name} · <span className="font-mono">{kp.mastery}%</span>
                </summary>
                <div className="mt-3 space-y-1.5">
                  {kp.children?.map((child) => (
                    <div
                      key={child.id}
                      className="rounded-[6px] border border-hairline bg-canvas-elevated/90 px-3 py-2 text-xs text-ink"
                    >
                      {child.name}：<span className="font-mono">{child.mastery}%</span> ·{' '}
                      <span className="text-mute">{child.status}</span>
                    </div>
                  ))}
                </div>
              </details>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <p className="geist-eyebrow">PRIORITY FOCUS</p>
          <h2 className="geist-heading-md mt-1.5">薄弱环节 Top 5</h2>
          <div className="mt-5 space-y-2.5">
            {data.weakPoints.map((kp) => (
              <div
                key={kp.id}
                className="flex flex-col gap-3 rounded-[10px] border border-hairline bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">{kp.name}</p>
                  <p className="geist-body-sm mt-0.5 font-mono">
                    掌握度 {kp.mastery}% · 做题 {kp.count} · 正确率 {kp.accuracy}% · 错题{' '}
                    {kp.wrongCount}
                  </p>
                </div>
                <Button asChild variant="secondary" size="sm" className="w-full sm:w-auto">
                  <Link href={`/knowledge/${kp.id}`}>去练习</Link>
                </Button>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <Card className="p-6">
        <p className="geist-eyebrow">30-DAY ACTIVITY</p>
        <h2 className="geist-heading-md mt-1.5">最近 30 天趋势</h2>
        <div className="mt-6 flex h-44 items-end gap-1.5 overflow-x-auto pb-2">
          {data.trend.map((day) => (
            <div key={day.date} className="flex min-w-6 flex-col items-center gap-1.5">
              <div
                title={`${day.date}: ${day.count}题, ${day.accuracy}%`}
                className="w-5 rounded-t-[3px] bg-ink"
                style={{
                  height: `${Math.max(4, (day.count / maxCount) * 130)}px`,
                  opacity: day.accuracy ? Math.max(0.2, day.accuracy / 100) : 0.12,
                }}
              />
              <span className="font-mono text-[10px] text-mute">{day.date.slice(8)}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <p className="geist-eyebrow">AI DIAGNOSIS</p>
        <h2 className="geist-heading-md mb-4 mt-1.5">AI 诊断分析</h2>
        <AIDiagnosisButton />
      </Card>
    </main>
  );
}

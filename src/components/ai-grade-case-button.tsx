'use client';

import { useEffect, useRef, useState } from 'react';
import { Bot, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CaseMethodologyButton } from '@/components/case-methodology-button';
import { ContinueAIChatButton } from '@/components/continue-ai-chat-button';
import { useAIStatus } from '@/components/ai-status-context';

type Grade = {
  subNumber: number;
  score: number;
  maxScore: number;
  feedback: string;
  correctParts: string;
  missingParts: string;
};
type Result = {
  subQuestions: Grade[];
  totalScore: number;
  totalMaxScore: number;
  overallFeedback: string;
};

function formatGradeResult(result: Result) {
  return [
    `AI 批改结果：${result.totalScore}/${result.totalMaxScore} 分`,
    '',
    ...result.subQuestions.flatMap((item) => [
      `## 子题 ${item.subNumber}：${item.score}/${item.maxScore} 分`,
      item.feedback,
      `做对的部分：${item.correctParts}`,
      `遗漏或问题：${item.missingParts}`,
      '',
    ]),
    `总体反馈：${result.overallFeedback}`,
  ].join('\n');
}

export function AIGradeCaseButton({
  caseScenarioId,
  userAnswers,
}: {
  caseScenarioId: string;
  userAnswers: Record<string, string>;
}) {
  const status = useAIStatus();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState('');
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  async function grade() {
    setLoading(true);
    setError('');
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    try {
      const response = await fetch('/api/ai/grade-case', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseScenarioId, userAnswers }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.message || 'AI 服务暂时不可用，请稍后再试');
        return;
      }
      setResult(data);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError('网络异常，请稍后再试');
    } finally {
      if (controllerRef.current === controller) controllerRef.current = null;
      setLoading(false);
    }
  }

  return (
    <div className="mt-5">
      <Button
        type="button"
        onClick={grade}
        disabled={!status.configured || loading}
        title={
          !status.configured ? '请在环境变量中配置 AI 供应商的 API Key 以启用 AI 功能' : undefined
        }
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bot className="h-4 w-4" />}
        {loading ? 'AI 阅卷老师正在批改...' : 'AI 智能批改'}
      </Button>
      {error ? (
        <p className="mt-3 rounded-[6px] border border-error/25 bg-error-soft px-3.5 py-2.5 text-sm text-error">
          {error}
        </p>
      ) : null}
      {result ? (
        <Card className="mt-5 p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="geist-eyebrow">AI GRADING</p>
              <h3 className="geist-heading-md mt-1">
                AI 批改结果：
                <span className="font-mono">
                  {result.totalScore}/{result.totalMaxScore}
                </span>{' '}
                分
              </h3>
            </div>
            <ContinueAIChatButton
              title="AI 智能批改"
              messages={[
                {
                  role: 'user',
                  content: `请批改我的案例分析作答。案例 ID：${caseScenarioId}\n\n我的作答：\n${Object.entries(
                    userAnswers
                  )
                    .map(([key, value]) => `${key}. ${value}`)
                    .join('\n')}`,
                },
                { role: 'assistant', content: formatGradeResult(result) },
              ]}
            />
          </div>
          <div className="mt-4 space-y-3">
            {result.subQuestions.map((item) => (
              <div
                key={item.subNumber}
                className="rounded-[10px] border border-hairline bg-canvas p-4 text-sm"
              >
                <p className="font-semibold text-ink">
                  子题 {item.subNumber}：
                  <span className="font-mono">
                    {item.score}/{item.maxScore}
                  </span>{' '}
                  分
                </p>
                <p className="mt-2 leading-relaxed text-body">{item.feedback}</p>
                <p className="mt-2 rounded-[6px] border border-link/25 bg-link-soft/35 p-3 text-link-deep">
                  做对的部分：{item.correctParts}
                </p>
                <p className="mt-2 rounded-[6px] border border-warning/35 bg-warning-soft/60 p-3 text-warning-deep">
                  遗漏或问题：{item.missingParts}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-4 rounded-[10px] border border-hairline bg-hairline-soft/60 p-4 text-sm font-medium text-ink">
            {result.overallFeedback}
          </p>
          <CaseMethodologyButton caseScenarioId={caseScenarioId} />
        </Card>
      ) : null}
    </div>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock3, Home, Loader2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { AIExplainButton } from '@/components/ai-explain-button';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import { showToast } from '@/lib/toast-client';

type Option = { id: string; label: string; content: string };
type Question = {
  id: string;
  content: string;
  difficulty: number;
  questionNumber: number;
  explanation: string;
  knowledgePoint: { id: string; name: string; parent?: { id: string; name: string } | null };
  options: Option[];
};
type Result = {
  isCorrect: boolean;
  explanation: string;
  correctOptionId: string;
  options: Array<Option & { isCorrect: boolean }>;
};
type Summary = {
  mode?: string;
  total: number;
  answered: number;
  correct: number;
  accuracy: number;
  timeSpent: number;
  weakTopics: Array<{ name: string; wrong: number }>;
};
type QuestionHistoryEntry = {
  attempts: number;
  correctCount: number;
  lastIsCorrect: boolean;
  lastSelectedOptionLabel: string;
};

function QuestionHistoryChip({
  entry,
  showOption,
}: {
  entry: QuestionHistoryEntry | undefined;
  showOption: boolean;
}) {
  if (!entry) {
    return (
      <span className="rounded-full border border-hairline bg-canvas px-2.5 py-0.5 text-xs text-mute">
        未做过
      </span>
    );
  }
  return (
    <span
      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
        entry.lastIsCorrect
          ? 'border-link/25 bg-link-soft/50 text-link-deep'
          : 'border-warning/35 bg-warning-soft text-warning-deep'
      }`}
    >
      做过 {entry.attempts} 次 · 上次{entry.lastIsCorrect ? '答对' : '答错'}
      {showOption ? ` · 上次选 ${entry.lastSelectedOptionLabel}` : ''}
    </span>
  );
}

function formatSeconds(seconds: number) {
  const minutes = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const rest = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0');
  return `${minutes}:${rest}`;
}

export function PracticeSession() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('sessionId') || '';
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState('');
  const [results, setResults] = useState<Record<string, Result>>({});
  const [startedAt, setStartedAt] = useState(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [mode, setMode] = useState('');
  const [history, setHistory] = useState<Record<string, QuestionHistoryEntry>>({});

  useEffect(() => {
    if (!sessionId) {
      router.replace('/practice');
      return;
    }
    let cancelled = false;

    async function loadHistory() {
      try {
        const res = await fetch(`/api/practice/history?sessionId=${sessionId}`);
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;
        if (res.ok) {
          setMode(data.mode ?? '');
          setHistory(data.history ?? {});
        }
      } catch {
        // history is non-critical; silently ignore
      }
    }

    const raw = sessionStorage.getItem(`ose-practice-${sessionId}`);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) {
          setQuestions(parsed);
          setStartedAt(Date.now());
          loadHistory();
          return;
        }
      } catch {
        sessionStorage.removeItem(`ose-practice-${sessionId}`);
      }
    }
    (async () => {
      try {
        const response = await fetch(`/api/practice/session/${sessionId}`);
        const data = await response.json().catch(() => ({}));
        if (cancelled) return;
        if (!response.ok || !Array.isArray(data.questions) || data.questions.length === 0) {
          router.replace('/practice');
          return;
        }
        sessionStorage.setItem(`ose-practice-${sessionId}`, JSON.stringify(data.questions));
        setQuestions(data.questions);
        setStartedAt(Date.now());
        if (data.results && typeof data.results === 'object') setResults(data.results);
        loadHistory();
      } catch {
        if (!cancelled) router.replace('/practice');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router, sessionId]);

  useEffect(() => {
    const timer = window.setInterval(
      () => setElapsed(Math.floor((Date.now() - startedAt) / 1000)),
      1000
    );
    return () => window.clearInterval(timer);
  }, [startedAt]);

  const question = questions[index];
  const result = question ? results[question.id] : undefined;
  const progress = questions.length ? Math.round(((index + 1) / questions.length) * 100) : 0;
  const correctCount = useMemo(
    () => Object.values(results).filter((item) => item.isCorrect).length,
    [results]
  );

  async function submitAnswer() {
    if (!question || !selectedOptionId || result || submitting) return;
    setSubmitting(true);
    try {
      const response = await fetch('/api/practice/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          questionId: question.id,
          selectedOptionId,
          timeSpent: Math.max(1, Math.floor((Date.now() - startedAt) / 1000)),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({ title: '提交失败', description: data.message || '请稍后重试' });
        return;
      }
      setResults((prev) => ({ ...prev, [question.id]: data }));
    } catch {
      showToast({ title: '网络异常', description: '请稍后重试' });
    } finally {
      setSubmitting(false);
    }
  }

  async function nextQuestion() {
    if (index < questions.length - 1) {
      setIndex((value) => value + 1);
      setSelectedOptionId('');
      setStartedAt(Date.now());
      return;
    }
    try {
      const response = await fetch(`/api/practice/summary?sessionId=${sessionId}`);
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) {
        showToast({ title: '加载总结失败', description: '请稍后重试' });
        return;
      }
      setSummary(data);
    } catch {
      showToast({ title: '网络异常', description: '请稍后重试' });
    }
  }

  function previousQuestion() {
    if (index === 0) return;
    const nextIndex = index - 1;
    setIndex(nextIndex);
    setSelectedOptionId('');
    setStartedAt(Date.now());
  }

  if (!question && !summary) {
    return (
      <Card className="mx-auto max-w-3xl p-8 text-center text-sm text-mute">
        <Loader2 className="mx-auto mb-3 h-5 w-5 animate-spin text-ink" />
        正在载入练习...
      </Card>
    );
  }

  if (summary) {
    return (
      <main className="mx-auto max-w-4xl">
        <Card className="p-6 sm:p-8">
          <p className="geist-eyebrow">
            {summary.mode === 'wrong-note-retry' ? 'WRONG NOTE RETRY' : 'SESSION SUMMARY'}
          </p>
          <h1 className="geist-heading-lg mt-2">
            {summary.mode === 'wrong-note-retry' ? '掌握改进统计' : '本次练习总结'}
          </h1>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[12px] border border-hairline bg-canvas p-5">
              <p className="geist-eyebrow">TOTAL</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-ink">{summary.total}</p>
              <p className="geist-body-sm mt-1">总题数</p>
            </div>
            <div className="rounded-[12px] border border-hairline bg-canvas p-5">
              <p className="geist-eyebrow">CORRECT</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-link">{summary.correct}</p>
              <p className="geist-body-sm mt-1">正确数</p>
            </div>
            <div className="rounded-[12px] border border-hairline bg-canvas p-5">
              <p className="geist-eyebrow">ACCURACY</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-ink">{summary.accuracy}%</p>
              <p className="geist-body-sm mt-1">正确率</p>
            </div>
            <div className="rounded-[12px] border border-hairline bg-canvas p-5">
              <p className="geist-eyebrow">DURATION</p>
              <p className="mt-2 font-mono text-3xl font-semibold text-ink">
                {formatSeconds(summary.timeSpent)}
              </p>
              <p className="geist-body-sm mt-1">总用时</p>
            </div>
          </div>
          <div className="mt-6 rounded-[12px] border border-hairline bg-canvas p-5">
            <h2 className="geist-heading-md">薄弱知识点</h2>
            {summary.weakTopics.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {summary.weakTopics.map((topic) => (
                  <span
                    key={topic.name}
                    className="rounded-full border border-error/25 bg-error-soft px-3 py-1 text-xs font-medium text-error"
                  >
                    {topic.name} · 错 {topic.wrong} 题
                  </span>
                ))}
              </div>
            ) : (
              <p className="geist-body-md mt-2">本次没有错题，保持状态。</p>
            )}
          </div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <Button asChild className="w-full sm:w-auto">
              <Link href="/practice">
                <Home className="h-4 w-4" />
                返回练习
              </Link>
            </Button>
            <Button asChild variant="secondary" className="w-full sm:w-auto">
              <Link href="/dashboard">回到概览</Link>
            </Button>
          </div>
        </Card>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl space-y-4">
      <Card className="p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-sm font-medium text-ink">
            第 {index + 1} / {questions.length} 题
            {correctCount > 0 ? (
              <span className="ml-2 text-xs text-mute">已对 {correctCount}</span>
            ) : null}
          </span>
          <span className="rounded-full border border-hairline bg-canvas px-3 py-1 text-xs font-medium text-body">
            {question.knowledgePoint.parent?.name ?? question.knowledgePoint.name} ·{' '}
            {question.knowledgePoint.name}
          </span>
          <span className="flex items-center gap-1.5 font-mono text-sm text-mute">
            <Clock3 className="h-4 w-4" />
            {formatSeconds(elapsed)}
          </span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-hairline-soft">
          <div
            className="h-full rounded-full bg-ink transition-all duration-200"
            style={{ width: `${progress}%` }}
          />
        </div>
      </Card>

      <Card className="p-6 sm:p-8">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <p className="font-mono text-xs text-mute">
            第 {question.questionNumber} 题 · 难度 {question.difficulty}
          </p>
          {mode !== 'exam' && mode !== 'mock' ? (
            <QuestionHistoryChip entry={history[question.id]} showOption={Boolean(result)} />
          ) : null}
        </div>
        <MarkdownRenderer
          content={question.content}
          className="text-lg font-medium leading-relaxed text-ink sm:text-xl [&_img]:my-3 [&_img]:rounded-[8px]"
        />
        <div className="mt-6 grid gap-2.5">
          {question.options.map((option) => {
            const submittedOption = result?.options.find((item) => item.id === option.id);
            const isSelected = selectedOptionId === option.id;
            const isCorrect = submittedOption?.isCorrect;
            const isWrongSelected = result && isSelected && !isCorrect;
            return (
              <button
                key={option.id}
                type="button"
                disabled={Boolean(result)}
                onClick={() => setSelectedOptionId(option.id)}
                className={cn(
                  'flex w-full cursor-pointer items-start gap-3 rounded-[10px] border border-hairline bg-canvas-elevated p-4 text-left transition-colors hover:border-[#d4d4d4] disabled:cursor-default',
                  isSelected && !result && 'border-ink bg-hairline-soft/70',
                  isCorrect && result && 'border-link bg-link-soft/35',
                  isWrongSelected && 'border-error bg-error-soft'
                )}
              >
                <span
                  className={cn(
                    'flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-hairline bg-canvas font-mono text-xs font-semibold text-ink',
                    isSelected && !result && 'border-ink bg-ink text-on-primary',
                    isCorrect && result && 'border-link bg-link text-on-primary',
                    isWrongSelected && 'border-error bg-error text-on-primary'
                  )}
                >
                  {option.label}
                </span>
                <MarkdownRenderer
                  content={option.content}
                  className="min-w-0 flex-1 pt-0.5 text-sm font-normal leading-relaxed text-ink prose-p:my-0 prose-img:my-2 prose-img:max-h-80 prose-img:rounded-[8px]"
                />
              </button>
            );
          })}
        </div>

        {result ? (
          <div className="mt-6 rounded-[12px] border border-hairline bg-canvas p-5">
            <div className="mb-2 flex items-center gap-2 text-base font-semibold text-ink">
              {result.isCorrect ? (
                <CheckCircle2 className="h-5 w-5 text-link" />
              ) : (
                <XCircle className="h-5 w-5 text-error" />
              )}
              {result.isCorrect ? '回答正确' : '回答错误'}
            </div>
            <p className="text-sm leading-7 text-body">{result.explanation}</p>
            <AIExplainButton questionId={question.id} userAnswerOptionId={selectedOptionId} />
          </div>
        ) : null}

        <div className="mt-6 flex flex-col justify-between gap-2.5 border-t border-hairline pt-5 sm:flex-row sm:items-center">
          <Button
            variant="secondary"
            onClick={previousQuestion}
            disabled={index === 0}
            className="w-full sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4" />
            上一题
          </Button>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            {!result ? (
              <Button
                onClick={submitAnswer}
                disabled={!selectedOptionId || submitting}
                className="w-full sm:w-auto"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                确认作答
              </Button>
            ) : null}
            <Button
              onClick={nextQuestion}
              variant={result ? 'default' : 'secondary'}
              disabled={submitting}
              className="w-full sm:w-auto"
            >
              {index === questions.length - 1 ? '查看总结' : '下一题'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>
    </main>
  );
}

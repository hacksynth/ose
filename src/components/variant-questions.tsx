'use client';

import { useState } from 'react';
import { CheckCircle2, Loader2, Sparkles, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ContinueAIChatButton } from '@/components/continue-ai-chat-button';
import { cn } from '@/lib/utils';

type Variant = {
  content: string;
  explanation: string;
  options: Array<{ label: string; content: string; isCorrect: boolean }>;
};

function formatVariants(variants: Variant[]) {
  return variants
    .map((variant, index) => {
      const options = variant.options
        .map((option) => `${option.label}. ${option.content}${option.isCorrect ? '（正确）' : ''}`)
        .join('\n');
      return `## 变体题 ${index + 1}\n${variant.content}\n\n${options}\n\n解析：${variant.explanation}`;
    })
    .join('\n\n');
}

export function VariantQuestions({ questionId }: { questionId: string }) {
  const [loading, setLoading] = useState(false);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [selected, setSelected] = useState<Record<number, string>>({});
  const [error, setError] = useState('');

  async function load() {
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/ai/variant-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.message || '生成变体题失败');
        return;
      }
      setVariants(data.variants ?? []);
    } catch {
      setError('网络异常，请稍后再试');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 border-t border-hairline pt-4">
      <Button type="button" variant="secondary" size="sm" onClick={load} disabled={loading}>
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Sparkles className="h-3.5 w-3.5" />
        )}
        {loading ? '正在生成变体题...' : '举一反三'}
      </Button>
      {error ? (
        <p className="mt-3 rounded-[6px] border border-error/25 bg-error-soft px-3.5 py-2.5 text-xs text-error">
          {error}
        </p>
      ) : null}
      {variants.length ? (
        <div className="mt-4 space-y-3">
          <div className="flex justify-end">
            <ContinueAIChatButton
              title="AI 举一反三"
              messages={[
                { role: 'user', content: `请基于原题生成变体题。原题 ID：${questionId}` },
                { role: 'assistant', content: formatVariants(variants) },
              ]}
            />
          </div>
          {variants.map((variant, index) => {
            const answer = selected[index];
            const correct = variant.options.find((option) => option.isCorrect);
            return (
              <Card key={index} className="bg-canvas p-4">
                <p className="geist-eyebrow">VARIANT #{index + 1}</p>
                <h3 className="mt-1.5 text-sm font-medium leading-6 text-ink">{variant.content}</h3>
                <div className="mt-3 grid gap-2">
                  {variant.options.map((option) => {
                    const picked = answer === option.label;
                    const show = Boolean(answer);
                    return (
                      <button
                        key={option.label}
                        type="button"
                        disabled={show}
                        onClick={() => setSelected((prev) => ({ ...prev, [index]: option.label }))}
                        className={cn(
                          'rounded-[8px] border border-hairline bg-canvas-elevated p-3 text-left text-sm text-ink transition-colors hover:border-[#d4d4d4]',
                          picked && !show && 'border-ink',
                          show &&
                            option.isCorrect &&
                            'border-link/40 bg-link-soft/40 text-link-deep',
                          show &&
                            picked &&
                            !option.isCorrect &&
                            'border-error/40 bg-error-soft text-error-deep'
                        )}
                      >
                        <span className="mr-2 font-mono font-semibold">{option.label}.</span>
                        {option.content}
                      </button>
                    );
                  })}
                </div>
                {answer ? (
                  <div className="mt-3 rounded-[8px] border border-hairline bg-canvas-elevated p-3.5 text-sm text-body">
                    <p className="mb-1.5 flex items-center gap-1.5 font-semibold text-ink">
                      {answer === correct?.label ? (
                        <CheckCircle2 className="h-4 w-4 text-link" />
                      ) : (
                        <XCircle className="h-4 w-4 text-error" />
                      )}
                      {answer === correct?.label ? '回答正确' : `正确答案：${correct?.label}`}
                    </p>
                    {variant.explanation}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

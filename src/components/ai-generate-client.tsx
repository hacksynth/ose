'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bot, Loader2, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { OSESelect } from '@/components/ose-select';
import { cn } from '@/lib/utils';
import { useAIStatus } from '@/components/ai-status-context';

type KnowledgePoint = { id: string; name: string; children: Array<{ id: string; name: string }> };
type HistoryItem = {
  id: string;
  type: string;
  knowledgePointNames: string;
  difficulty: number;
  count: number;
  caseType?: string | null;
  createdAt: string;
  questionIds: unknown;
};

const caseTypes = ['随机', '数据流图', '数据库设计', 'UML', '算法', '面向对象设计'];
const counts = [5, 10, 15, 20];

function stars(value: number, onChange: (value: number) => void) {
  return (
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onChange(item)}
          className={cn(
            'flex h-8 w-8 items-center justify-center rounded-[6px] border font-mono text-sm transition-colors',
            item <= value
              ? 'border-ink bg-ink text-on-primary'
              : 'border-hairline bg-canvas text-mute hover:border-[#d4d4d4] hover:text-ink'
          )}
        >
          {item}
        </button>
      ))}
    </div>
  );
}

export function AIGenerateClient({
  knowledgeTree,
  history,
  weakIds,
}: {
  knowledgeTree: KnowledgePoint[];
  history: HistoryItem[];
  weakIds: string[];
}) {
  const router = useRouter();
  const aiStatus = useAIStatus();
  const [tab, setTab] = useState<'choice' | 'case'>('choice');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState(3);
  const [count, setCount] = useState(5);
  const [caseType, setCaseType] = useState('随机');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const flatKnowledge = useMemo(
    () => knowledgeTree.flatMap((root) => [root, ...root.children]),
    [knowledgeTree]
  );

  function toggleId(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function useWeakMode() {
    setTab('choice');
    setSelectedIds(weakIds.slice(0, 3));
    setDifficulty(3);
  }

  async function start(questionIds: string[]) {
    const response = await fetch('/api/practice/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'ai', questionIds }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || '无法开始练习');
    sessionStorage.setItem(`ose-practice-${data.sessionId}`, JSON.stringify(data.questions));
    router.push(`/practice/session?sessionId=${data.sessionId}`);
  }

  async function generate() {
    if (loading) return;
    if (!aiStatus.configured) {
      setError('AI 未配置，请先在个人中心填入 API Key');
      return;
    }
    setLoading(true);
    setError('');
    try {
      if (tab === 'choice') {
        const response = await fetch('/api/ai/generate-questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ knowledgePointIds: selectedIds, difficulty, count }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || 'AI 出题失败');
        await start(data.questionIds);
      } else {
        const response = await fetch('/api/ai/generate-case', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ caseType, difficulty }),
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || 'AI 出题失败');
        router.push(`/practice/case/${data.questionId}`);
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'AI 出题失败');
      setLoading(false);
    }
  }

  function rerun(item: HistoryItem) {
    setTab(item.type === 'CASE_ANALYSIS' ? 'case' : 'choice');
    setDifficulty(item.difficulty);
    setCount(Math.min(20, Math.max(5, item.count)));
    if (item.caseType) setCaseType(item.caseType);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <main className="space-y-6">
      <section className="border-b border-hairline pb-6">
        <p className="geist-eyebrow">AI QUESTION STUDIO</p>
        <h1 className="geist-heading-lg mt-2">AI 智能出题</h1>
        <p className="geist-body-md mt-2">
          按知识点定制系统分析师选择题，或生成贴近考纲的下午案例分析题。
        </p>
      </section>

      <Card className="p-6">
        <div className="mb-6 flex flex-wrap gap-2 border-b border-hairline pb-4">
          <Button
            type="button"
            size="sm"
            variant={tab === 'choice' ? 'default' : 'secondary'}
            onClick={() => setTab('choice')}
          >
            选择题
          </Button>
          <Button
            type="button"
            size="sm"
            variant={tab === 'case' ? 'default' : 'secondary'}
            onClick={() => setTab('case')}
          >
            案例分析题
          </Button>
          <Button type="button" size="sm" variant="secondary" onClick={useWeakMode}>
            <Bot className="h-3.5 w-3.5" />
            薄弱强化
          </Button>
        </div>

        {tab === 'choice' ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <p className="geist-label-sm mb-3">知识点范围</p>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className={cn(
                    'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                    selectedIds.length === 0
                      ? 'border-ink bg-ink text-on-primary'
                      : 'border-hairline bg-canvas text-body hover:border-[#d4d4d4] hover:text-ink'
                  )}
                >
                  全部
                </button>
                {flatKnowledge.map((kp) => (
                  <button
                    key={kp.id}
                    type="button"
                    onClick={() => toggleId(kp.id)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      selectedIds.includes(kp.id)
                        ? 'border-ink bg-ink text-on-primary'
                        : 'border-hairline bg-canvas-elevated text-body hover:border-[#d4d4d4] hover:text-ink'
                    )}
                  >
                    {kp.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-5">
              <div>
                <p className="geist-label-sm mb-2">难度等级（1-5）</p>
                {stars(difficulty, setDifficulty)}
              </div>
              <div className="space-y-1.5">
                <span className="geist-label-sm block">生成数量</span>
                <OSESelect
                  value={String(count)}
                  options={counts.map((item) => ({ value: String(item), label: `${item} 题` }))}
                  onChange={(nextValue) => setCount(Number(nextValue))}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-1.5">
              <span className="geist-label-sm block">题型方向</span>
              <OSESelect
                value={caseType}
                options={caseTypes.map((item) => ({ value: item, label: item }))}
                onChange={setCaseType}
              />
            </div>
            <div>
              <p className="geist-label-sm mb-2">难度等级（1-5）</p>
              {stars(difficulty, setDifficulty)}
            </div>
          </div>
        )}

        {error ? (
          <p className="mt-5 rounded-[6px] border border-error/25 bg-error-soft px-3.5 py-2.5 text-sm text-error">
            {error}
          </p>
        ) : null}

        {loading ? (
          <div className="mt-6 rounded-[12px] border border-hairline bg-canvas p-6 text-center">
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-ink" />
            <p className="mt-3 text-base font-semibold text-ink">AI 正在出题...</p>
            <p className="geist-body-sm mt-1">正在贴近真题风格生成题目与解析，请稍候。</p>
          </div>
        ) : (
          <Button
            type="button"
            className="mt-6 w-full sm:w-auto"
            onClick={generate}
            disabled={!aiStatus.configured}
            title={!aiStatus.configured ? 'AI 未配置，请先在个人中心填入 API Key' : undefined}
          >
            <Sparkles className="h-4 w-4" />
            开始出题
          </Button>
        )}

        {!aiStatus.configured ? (
          <p className="mt-4 rounded-[6px] border border-hairline bg-hairline-soft/60 px-3.5 py-2.5 text-xs text-body">
            AI 未配置。请前往个人中心填入 API Key 或设置环境变量以启用 AI 出题。
          </p>
        ) : null}
      </Card>

      <section className="space-y-4">
        <div>
          <p className="geist-eyebrow">GENERATION LOG</p>
          <h2 className="geist-heading-md mt-1">出题历史</h2>
        </div>
        {history.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {history.map((item) => (
              <Card key={item.id} className="p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      {item.type === 'CASE_ANALYSIS' ? '案例分析题' : '选择题'} ·{' '}
                      {item.knowledgePointNames}
                    </p>
                    <p className="geist-body-sm mt-1 font-mono">
                      {new Intl.DateTimeFormat('zh-CN', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }).format(new Date(item.createdAt))}{' '}
                      · 难度 {item.difficulty} · {item.count} 题
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => rerun(item)}
                    className="w-full sm:w-auto"
                  >
                    再来一组
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="p-6 text-center text-sm text-mute">
            还没有 AI 出题记录，先生成一组试试看。
          </Card>
        )}
      </section>
    </main>
  );
}

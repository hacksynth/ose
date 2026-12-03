'use client';

import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { AIWrongNoteExplanationButton } from '@/components/ai-wrong-note-explanation-button';
import { AIWrongNoteImageButton } from '@/components/ai-wrong-note-image-button';
import { MarkdownRenderer } from '@/components/markdown-renderer';
import { OSESelect } from '@/components/ose-select';
import { showToast } from '@/lib/toast-client';
import { WRONG_NOTE_PREVIEW_LENGTH } from '@/lib/constants';

type Topic = { id: string; name: string; parentId?: string | null };
type WrongNoteExplanationStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
type WrongNoteExplanationGeneration = {
  id: string;
  status: WrongNoteExplanationStatus;
  content?: string | null;
  provider?: string;
  model?: string;
  errorMessage: string | null;
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string | null;
};
type WrongItem = {
  id: string;
  markedMastered: boolean;
  lastWrongAt: string;
  wrongCount: number;
  wrongOptionId?: string;
  correctOption?: { id: string; label: string; content: string };
  imageGeneration: WrongNoteImageGeneration | null;
  explanationGeneration: WrongNoteExplanationGeneration | null;
  question: {
    id: string;
    content: string;
    explanation: string;
    knowledgePoint: { name: string; parent?: { name: string } | null };
    options: Array<{ id: string; label: string; content: string }>;
  };
};
type WrongNotesResponse = {
  stats: { total: number; unmastered: number; mastered: number };
  topics: Topic[];
  items: WrongItem[];
  pagination: { page: number; totalPages: number; total: number };
};
type WrongNoteImageStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
type WrongNoteImageGeneration = {
  id: string;
  status: WrongNoteImageStatus;
  imageUrl: string | null;
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string | null;
  provider?: string;
  model?: string;
  promptProvider?: string;
  promptModel?: string;
  imageSize?: string;
  imageQuality?: string;
  imageOutputFormat?: string;
  imageStyle?: string;
  errorMessage: string | null;
};
type WrongNoteImageBatchItem = {
  wrongNoteId: string;
  generation?: WrongNoteImageGeneration | null;
  error?: string;
};
type WrongNoteImageBatchResponse = {
  items?: WrongNoteImageBatchItem[];
};

function formatTime(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function isActiveImageStatus(status: WrongNoteImageStatus | undefined) {
  return status === 'PENDING' || status === 'RUNNING';
}

function imageStatusLabel(generation?: WrongNoteImageGeneration | null) {
  if (generation?.status === 'PENDING') return '讲解图排队中';
  if (generation?.status === 'RUNNING') return '讲解图生成中';
  if (generation?.status === 'COMPLETED') return '已有讲解图';
  if (generation?.status === 'FAILED') return '讲解图失败';
  return '暂无讲解图';
}

function imageStatusClass(generation?: WrongNoteImageGeneration | null) {
  if (generation?.status === 'COMPLETED') return 'border-link/25 bg-link-soft/45 text-link-deep';
  if (isActiveImageStatus(generation?.status))
    return 'border-warning/35 bg-warning-soft text-warning-deep';
  if (generation?.status === 'FAILED') return 'border-error/25 bg-error-soft text-error';
  return 'border-hairline bg-canvas text-mute';
}

function isActiveExplanationStatus(status: WrongNoteExplanationStatus | undefined) {
  return status === 'PENDING' || status === 'RUNNING';
}

function explanationStatusLabel(generation?: WrongNoteExplanationGeneration | null) {
  if (generation?.status === 'PENDING') return 'AI 讲解排队中';
  if (generation?.status === 'RUNNING') return 'AI 讲解生成中';
  if (generation?.status === 'COMPLETED') return '已有 AI 讲解';
  if (generation?.status === 'FAILED') return 'AI 讲解失败';
  return '暂无 AI 讲解';
}

function explanationStatusClass(generation?: WrongNoteExplanationGeneration | null) {
  if (generation?.status === 'COMPLETED') return 'border-link/25 bg-link-soft/45 text-link-deep';
  if (isActiveExplanationStatus(generation?.status))
    return 'border-warning/35 bg-warning-soft text-warning-deep';
  if (generation?.status === 'FAILED') return 'border-error/25 bg-error-soft text-error';
  return 'border-hairline bg-canvas text-mute';
}

export function WrongNotesClient() {
  const router = useRouter();
  const [data, setData] = useState<WrongNotesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const queryString = useMemo(
    () =>
      new URLSearchParams({
        page: String(page),
        pageSize: '20',
        status,
        ...(topic ? { knowledgePointId: topic } : {}),
      }).toString(),
    [page, status, topic]
  );
  const loadControllerRef = useRef<AbortController | null>(null);
  const imagePollControllerRef = useRef<AbortController | null>(null);
  const activeImageIdsKey = useMemo(
    () =>
      (data?.items ?? [])
        .filter((item) => isActiveImageStatus(item.imageGeneration?.status))
        .map((item) => item.id)
        .join('|'),
    [data?.items]
  );

  const load = useCallback(async () => {
    loadControllerRef.current?.abort();
    const controller = new AbortController();
    loadControllerRef.current = controller;
    setLoading(true);
    try {
      const response = await fetch(`/api/wrong-notes?${queryString}`, {
        signal: controller.signal,
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({ title: '错题加载失败', description: json.message || '请稍后重试' });
        return;
      }
      setData(json);
    } catch (error) {
      if ((error as { name?: string })?.name === 'AbortError') return;
      showToast({ title: '网络异常', description: '请稍后再试' });
    } finally {
      if (loadControllerRef.current === controller) loadControllerRef.current = null;
      setLoading(false);
    }
  }, [queryString]);

  const applyBatchItems = useCallback((items: WrongNoteImageBatchItem[]) => {
    const byWrongNoteId = new Map(items.map((item) => [item.wrongNoteId, item]));
    setData((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.map((item) => {
          const next = byWrongNoteId.get(item.id);
          if (!next) return item;
          if (next.generation) return { ...item, imageGeneration: next.generation };
          if (next.error) {
            return {
              ...item,
              imageGeneration: {
                id: item.imageGeneration?.id ?? '',
                status: 'FAILED',
                imageUrl: null,
                errorMessage: next.error,
              },
            };
          }
          return item;
        }),
      };
    });
  }, []);

  const pollImageStatuses = useCallback(
    async (wrongNoteIds: string[]) => {
      if (wrongNoteIds.length === 0) return;
      imagePollControllerRef.current?.abort();
      const controller = new AbortController();
      imagePollControllerRef.current = controller;
      const params = new URLSearchParams({ wrongNoteIds: wrongNoteIds.join(',') });
      try {
        const response = await fetch(`/api/ai/wrong-note-image/batch?${params.toString()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        const json = (await response.json().catch(() => ({}))) as WrongNoteImageBatchResponse;
        if (response.ok) applyBatchItems(json.items ?? []);
      } catch (error) {
        if ((error as { name?: string })?.name !== 'AbortError') {
          showToast({ title: '讲解图状态刷新失败', description: '请稍后重试' });
        }
      } finally {
        if (imagePollControllerRef.current === controller) imagePollControllerRef.current = null;
      }
    },
    [applyBatchItems]
  );

  useEffect(() => {
    load();
  }, [load]);
  useEffect(
    () => () => {
      loadControllerRef.current?.abort();
      imagePollControllerRef.current?.abort();
    },
    []
  );
  useEffect(() => {
    if (!activeImageIdsKey) return;
    const ids = activeImageIdsKey.split('|').filter(Boolean);
    const timer = window.setInterval(() => {
      void pollImageStatuses(ids);
    }, 2500);
    return () => window.clearInterval(timer);
  }, [activeImageIdsKey, pollImageStatuses]);

  const patchNote = useCallback(
    async (id: string, markedMastered: boolean) => {
      setData((prev) => {
        if (!prev) return prev;
        const delta = markedMastered ? 1 : -1;
        return {
          ...prev,
          stats: {
            ...prev.stats,
            mastered: Math.max(0, prev.stats.mastered + delta),
            unmastered: Math.max(0, prev.stats.unmastered - delta),
          },
          items: prev.items.map((item) => (item.id === id ? { ...item, markedMastered } : item)),
        };
      });
      try {
        const response = await fetch(`/api/wrong-notes/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ markedMastered }),
        });
        const json = await response.json().catch(() => ({}));
        if (!response.ok) {
          showToast({ title: '操作失败', description: json.message || '请稍后重试' });
          await load();
          return;
        }
        showToast({ title: '状态已更新' });
      } catch {
        showToast({ title: '网络异常', description: '请稍后再试' });
        await load();
      }
    },
    [load]
  );

  const deleteNote = useCallback(
    async (id: string) => {
      if (!confirm('确定从错题本移除这道题吗？')) return;
      setData((prev) => {
        if (!prev) return prev;
        const target = prev.items.find((item) => item.id === id);
        if (!target) return prev;
        return {
          ...prev,
          stats: {
            total: Math.max(0, prev.stats.total - 1),
            mastered: target.markedMastered
              ? Math.max(0, prev.stats.mastered - 1)
              : prev.stats.mastered,
            unmastered: target.markedMastered
              ? prev.stats.unmastered
              : Math.max(0, prev.stats.unmastered - 1),
          },
          items: prev.items.filter((item) => item.id !== id),
          pagination: { ...prev.pagination, total: Math.max(0, prev.pagination.total - 1) },
        };
      });
      try {
        const response = await fetch(`/api/wrong-notes/${id}`, { method: 'DELETE' });
        const json = await response.json().catch(() => ({}));
        if (!response.ok) {
          showToast({ title: '删除失败', description: json.message || '请稍后重试' });
          await load();
          return;
        }
        showToast({ title: '已从错题本移除' });
      } catch {
        showToast({ title: '网络异常', description: '请稍后再试' });
        await load();
      }
    },
    [load]
  );

  const updateImageGeneration = useCallback(
    (id: string, generation: WrongNoteImageGeneration | null) => {
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((item) =>
                item.id === id && generation ? { ...item, imageGeneration: generation } : item
              ),
            }
          : prev
      );
    },
    []
  );

  const updateExplanationGeneration = useCallback(
    (id: string, generation: WrongNoteExplanationGeneration | null) => {
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((item) =>
                item.id === id && generation ? { ...item, explanationGeneration: generation } : item
              ),
            }
          : prev
      );
    },
    []
  );

  async function retryAll() {
    try {
      const response = await fetch('/api/wrong-notes/retry', { method: 'POST' });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        showToast({ title: '错题重练', description: json.message || '暂无可重练错题' });
        return;
      }
      sessionStorage.setItem(`ose-practice-${json.sessionId}`, JSON.stringify(json.questions));
      router.push(`/practice/session?sessionId=${json.sessionId}`);
    } catch {
      showToast({ title: '网络异常', description: '请稍后再试' });
    }
  }

  const topicGroups = useMemo(() => {
    const topics = data?.topics ?? [];
    const byId = new Map(topics.map((item) => [item.id, item]));
    const roots = topics.filter((item) => !item.parentId);
    return roots
      .map((root) => ({
        root,
        children: topics.filter((item) => item.parentId === root.id),
      }))
      .filter((group) => group.root && byId.has(group.root.id));
  }, [data?.topics]);
  const topicSelectGroups = useMemo(
    () =>
      topicGroups.map((group) => ({
        label: group.root.name,
        options: [
          { value: group.root.id, label: `${group.root.name}（整体）` },
          ...group.children.map((child) => ({ value: child.id, label: child.name })),
        ],
      })),
    [topicGroups]
  );

  return (
    <main className="space-y-6">
      <section className="flex flex-col justify-between gap-4 border-b border-hairline pb-6 md:flex-row md:items-end">
        <div>
          <p className="geist-eyebrow">WRONG NOTES</p>
          <h1 className="geist-heading-lg mt-2">错题本</h1>
          <p className="geist-body-md mt-2">复盘高频错题，结合 AI 讲解与视觉复盘卡巩固薄弱点。</p>
        </div>
        <Button onClick={retryAll} className="w-full sm:w-auto">
          <RefreshCw className="h-4 w-4" />
          错题重练
        </Button>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Card className="p-5">
          <p className="geist-eyebrow">TOTAL</p>
          <p className="mt-3 font-mono text-3xl font-semibold text-ink">{data?.stats.total ?? 0}</p>
          <p className="geist-body-sm mt-1">总错题数</p>
        </Card>
        <Card className="p-5">
          <p className="geist-eyebrow">UNMASTERED</p>
          <p className="mt-3 font-mono text-3xl font-semibold text-error">
            {data?.stats.unmastered ?? 0}
          </p>
          <p className="geist-body-sm mt-1">未掌握</p>
        </Card>
        <Card className="p-5">
          <p className="geist-eyebrow">MASTERED</p>
          <p className="mt-3 font-mono text-3xl font-semibold text-link">
            {data?.stats.mastered ?? 0}
          </p>
          <p className="geist-body-sm mt-1">已掌握</p>
        </Card>
      </section>

      <Card className="p-5">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-1.5">
            <span className="geist-label-sm block">知识点</span>
            <OSESelect
              value={topic}
              options={[{ value: '', label: '全部知识点' }]}
              groups={topicSelectGroups}
              onChange={(nextTopic) => {
                setTopic(nextTopic);
                setPage(1);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <span className="geist-label-sm block">状态</span>
            <OSESelect
              value={status}
              options={[
                { value: 'all', label: '全部' },
                { value: 'unmastered', label: '未掌握' },
                { value: 'mastered', label: '已掌握' },
              ]}
              onChange={(nextStatus) => {
                setStatus(nextStatus);
                setPage(1);
              }}
            />
          </div>
        </div>
      </Card>

      {loading ? (
        <Card className="p-8 text-center text-sm text-mute">
          <Loader2 className="mx-auto mb-3 h-5 w-5 animate-spin text-ink" />
          正在加载错题...
        </Card>
      ) : null}
      {!loading && data && data.items.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="geist-eyebrow">ALL CLEAR</p>
          <h2 className="geist-heading-md mt-2">暂无错题记录</h2>
          <p className="geist-body-md mt-1">继续练习与复盘，保持稳定节奏。</p>
        </Card>
      ) : null}

      <div className="space-y-3">
        {data?.items.map((item) => (
          <WrongNoteRow
            key={item.id}
            item={item}
            onImageGenerationChange={updateImageGeneration}
            onExplanationGenerationChange={updateExplanationGeneration}
            onToggle={patchNote}
            onDelete={deleteNote}
          />
        ))}
      </div>

      {data && data.pagination.totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
          >
            上一页
          </Button>
          <span
            className="rounded-[6px] border border-hairline bg-canvas-elevated px-3 py-1.5 font-mono text-xs text-mute"
            aria-live="polite"
          >
            {page}/{data.pagination.totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= data.pagination.totalPages}
            onClick={() => setPage((value) => value + 1)}
          >
            下一页
          </Button>
        </div>
      ) : null}
    </main>
  );
}

type RowProps = {
  item: WrongItem;
  onImageGenerationChange: (id: string, generation: WrongNoteImageGeneration | null) => void;
  onExplanationGenerationChange: (
    id: string,
    generation: WrongNoteExplanationGeneration | null
  ) => void;
  onToggle: (id: string, mastered: boolean) => void;
  onDelete: (id: string) => void;
};

const WrongNoteRow = memo(function WrongNoteRow({
  item,
  onImageGenerationChange,
  onExplanationGenerationChange,
  onToggle,
  onDelete,
}: RowProps) {
  const [open, setOpen] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [selected, setSelected] = useState('');
  const [result, setResult] = useState<{
    isCorrect: boolean;
    correctOptionId: string;
    explanation: string;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [retryStartedAt, setRetryStartedAt] = useState<number>(() => Date.now());
  const topicName = `${item.question.knowledgePoint.parent?.name ?? item.question.knowledgePoint.name} · ${item.question.knowledgePoint.name}`;
  const preview =
    item.question.content.length > WRONG_NOTE_PREVIEW_LENGTH
      ? `${item.question.content.slice(0, WRONG_NOTE_PREVIEW_LENGTH)}...`
      : item.question.content;
  const completedImageUrl =
    item.imageGeneration?.status === 'COMPLETED' ? item.imageGeneration.imageUrl : null;
  const handleImageGenerationChange = useCallback(
    (generation: WrongNoteImageGeneration | null) => {
      onImageGenerationChange(item.id, generation);
    },
    [item.id, onImageGenerationChange]
  );

  const handleExplanationGenerationChange = useCallback(
    (generation: WrongNoteExplanationGeneration | null) => {
      onExplanationGenerationChange(item.id, generation);
    },
    [item.id, onExplanationGenerationChange]
  );

  async function submitRetry() {
    if (!selected || submitting) return;
    setSubmitting(true);
    try {
      const timeSpent = Math.max(1, Math.floor((Date.now() - retryStartedAt) / 1000));
      const response = await fetch('/api/practice/answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionId: item.question.id,
          selectedOptionId: selected,
          timeSpent,
        }),
      });
      const json = await response.json().catch(() => ({}));
      if (response.ok) {
        setResult(json);
      } else {
        showToast({ title: '提交失败', description: json.message || '请稍后重试' });
      }
    } catch {
      showToast({ title: '网络异常', description: '请稍后再试' });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card className="p-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
        <div className="min-w-0 flex-1">
          <div className="mb-2.5 flex flex-wrap gap-1.5">
            <span className="rounded-full border border-hairline bg-canvas px-2.5 py-0.5 text-xs font-medium text-ink">
              {topicName}
            </span>
            <span
              className={cn(
                'rounded-full border px-2.5 py-0.5 text-xs font-medium',
                item.markedMastered
                  ? 'border-link/25 bg-link-soft/45 text-link-deep'
                  : 'border-error/25 bg-error-soft text-error'
              )}
            >
              {item.markedMastered ? '已掌握' : '未掌握'}
            </span>
            <span
              className={cn(
                'rounded-full border px-2.5 py-0.5 text-xs font-medium',
                imageStatusClass(item.imageGeneration)
              )}
              title={item.imageGeneration?.errorMessage ?? undefined}
            >
              {imageStatusLabel(item.imageGeneration)}
            </span>
            <span
              className={cn(
                'rounded-full border px-2.5 py-0.5 text-xs font-medium',
                explanationStatusClass(item.explanationGeneration)
              )}
              title={item.explanationGeneration?.errorMessage ?? undefined}
            >
              {explanationStatusLabel(item.explanationGeneration)}
            </span>
          </div>
          <h2 className="text-base font-medium leading-relaxed text-ink">{preview}</h2>
          <p className="geist-body-sm mt-1.5 font-mono">
            做错 {item.wrongCount} 次 · 最近做错 {formatTime(item.lastWrongAt)}
          </p>
        </div>

        {completedImageUrl ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="relative h-32 w-full shrink-0 overflow-hidden rounded-[8px] border border-hairline bg-canvas-elevated transition-colors hover:border-[#d4d4d4] sm:h-24 sm:w-20 md:w-24"
            aria-label="查看错题讲解图"
          >
            <Image
              src={completedImageUrl}
              alt="错题讲解图缩略图"
              fill
              unoptimized
              sizes="(max-width: 640px) 100vw, 96px"
              className="object-cover object-top"
            />
            <span className="absolute bottom-1.5 left-1.5 rounded-full border border-hairline bg-canvas-elevated/95 px-2 py-0.5 text-[10px] font-medium text-ink">
              讲解图
            </span>
          </button>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label={open ? '收起详情' : '展开详情'}
          >
            {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            详情
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onToggle(item.id, !item.markedMastered)}
            aria-pressed={item.markedMastered}
          >
            {item.markedMastered ? '取消掌握' : '标记已掌握'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(item.id)}
            aria-label="从错题本删除"
            className="text-mute hover:text-error"
          >
            <Trash2 className="h-3.5 w-3.5" />
            删除
          </Button>
        </div>
      </div>

      {open ? (
        <div className="mt-5 border-t border-hairline pt-5">
          <MarkdownRenderer
            content={item.question.content}
            className="text-base font-medium leading-relaxed text-ink [&_img]:my-3 [&_img]:rounded-[8px]"
          />
          <div className="mt-4 grid gap-2">
            {item.question.options.map((option) => {
              const isWrong = option.id === item.wrongOptionId;
              const isCorrect = option.id === item.correctOption?.id;
              const retrySelected = option.id === selected;
              const retryCorrect = result?.correctOptionId === option.id;
              const retryWrong = result && retrySelected && !result.isCorrect;
              return (
                <button
                  key={option.id}
                  disabled={!retrying || Boolean(result)}
                  onClick={() => setSelected(option.id)}
                  className={cn(
                    'rounded-[8px] border border-hairline bg-canvas-elevated p-3.5 text-left text-sm text-ink transition-colors',
                    isWrong && !retrying && 'border-error/40 bg-error-soft text-error-deep',
                    isCorrect && !retrying && 'border-link/40 bg-link-soft/40 text-link-deep',
                    retrySelected && !result && 'border-ink bg-hairline-soft/70 font-medium',
                    retryCorrect && result && 'border-link/40 bg-link-soft/40 text-link-deep',
                    retryWrong && 'border-error/40 bg-error-soft text-error-deep'
                  )}
                >
                  <span className="mr-2 font-mono font-semibold">{option.label}.</span>
                  {option.content}
                </button>
              );
            })}
          </div>
          {!retrying ? (
            <div className="mt-5 rounded-[12px] border border-hairline bg-canvas p-5">
              <p className="geist-eyebrow">EXPLANATION</p>
              <p className="mt-2 text-sm leading-7 text-body">{item.question.explanation}</p>
              <AIWrongNoteExplanationButton
                wrongNoteId={item.id}
                questionId={item.question.id}
                userAnswerOptionId={item.wrongOptionId}
                initialGeneration={item.explanationGeneration}
                onGenerationChange={handleExplanationGenerationChange}
              />
              <AIWrongNoteImageButton
                wrongNoteId={item.id}
                initialGeneration={item.imageGeneration}
                onGenerationChange={handleImageGenerationChange}
              />
            </div>
          ) : null}
          {result ? (
            <div className="mt-5 rounded-[12px] border border-hairline bg-canvas p-5">
              <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                {result.isCorrect ? (
                  <CheckCircle2 className="h-4 w-4 text-link" />
                ) : (
                  <XCircle className="h-4 w-4 text-error" />
                )}
                {result.isCorrect ? '重练答对了，可以标记掌握' : '这次仍然答错，继续留在错题本'}
              </p>
              <p className="mt-2 text-sm leading-7 text-body">{result.explanation}</p>
              {result.isCorrect ? (
                <Button className="mt-4" size="sm" onClick={() => onToggle(item.id, true)}>
                  标记已掌握
                </Button>
              ) : null}
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap gap-2">
            {retrying ? (
              <Button size="sm" onClick={submitRetry} disabled={!selected || submitting}>
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                提交重练
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => {
                  setRetrying(true);
                  setResult(null);
                  setSelected('');
                  setRetryStartedAt(Date.now());
                }}
              >
                重新作答
              </Button>
            )}
            {retrying ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setRetrying(false);
                  setResult(null);
                  setSelected('');
                }}
              >
                查看答案
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </Card>
  );
});

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  ExternalLink,
  ImageIcon,
  Loader2,
  RefreshCw,
  Rows3,
  Trash2,
  XCircle,
  type LucideIcon,
} from 'lucide-react';

import { OSESelect } from '@/components/ose-select';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AI_IMAGE_STYLE_OPTIONS } from '@/lib/ai/image-types';
import { showToast } from '@/lib/toast-client';
import { cn } from '@/lib/utils';

type TaskStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
type ProcessState = 'QUEUED' | 'RUNNING' | null;

type QueueStats = {
  queued: number;
  running: number;
  concurrency: number;
  queuedIds: string[];
  runningIds: string[];
};

type TaskItem = {
  id: string;
  kind: string;
  wrongNoteId: string | null;
  questionId: string;
  questionContent: string;
  knowledgePoint: string;
  status: TaskStatus;
  processState: ProcessState;
  provider: string;
  model: string;
  promptProvider: string;
  promptModel: string;
  imageSize: string;
  imageQuality: string;
  imageOutputFormat: string;
  imageStyle: string;
  sourceImagePath: string | null;
  imageUrl: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

type TaskQueueResponse = {
  queue: QueueStats;
  counts: Record<TaskStatus, number>;
  items: TaskItem[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

const STATUS_OPTIONS = [
  { value: 'all', label: '全部任务' },
  { value: 'PENDING', label: '待处理' },
  { value: 'RUNNING', label: '生成中' },
  { value: 'FAILED', label: '失败' },
  { value: 'COMPLETED', label: '已完成' },
];

const statusMeta: Record<TaskStatus, { label: string; className: string; icon: LucideIcon }> = {
  PENDING: {
    label: '待处理',
    className: 'border-warning/35 bg-warning-soft text-warning-deep',
    icon: Clock3,
  },
  RUNNING: {
    label: '生成中',
    className: 'border-link/25 bg-link-soft/50 text-link-deep',
    icon: Loader2,
  },
  COMPLETED: {
    label: '已完成',
    className: 'border-hairline bg-canvas text-ink',
    icon: CheckCircle2,
  },
  FAILED: {
    label: '失败',
    className: 'border-error/25 bg-error-soft text-error',
    icon: XCircle,
  },
};

function formatDate(value: string | null | undefined) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function formatDuration(start: string, end?: string | null) {
  const startTime = new Date(start).getTime();
  const endTime = end ? new Date(end).getTime() : Date.now();
  if (!Number.isFinite(startTime) || !Number.isFinite(endTime)) return '-';
  const seconds = Math.max(0, Math.round((endTime - startTime) / 1000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  if (minutes < 60) return `${minutes}m ${rest}s`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

function imageStyleLabel(style: string) {
  return AI_IMAGE_STYLE_OPTIONS.find((option) => option.value === style)?.label ?? style;
}

function compactText(value: string, maxLength = 96) {
  const text = value
    .replace(/!\[[^\]]*]\([^)]*\)/g, '[图片]')
    .replace(/\s+/g, ' ')
    .trim();
  return text.length > maxLength ? `${text.slice(0, maxLength)}...` : text;
}

function statusLabel(task: TaskItem) {
  if (task.processState === 'QUEUED') return '进程队列中';
  if (task.processState === 'RUNNING') return '当前运行中';
  return statusMeta[task.status].label;
}

function taskEndTime(task: TaskItem) {
  if (task.completedAt) return task.completedAt;
  if (task.status === 'FAILED') return task.updatedAt;
  return null;
}

function StatusBadge({ task }: { task: TaskItem }) {
  const meta = statusMeta[task.status];
  const Icon = task.processState === 'RUNNING' ? Loader2 : meta.icon;
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        meta.className
      )}
    >
      <Icon className={cn('h-3 w-3', task.processState === 'RUNNING' && 'animate-spin')} />
      {statusLabel(task)}
    </span>
  );
}

function StatTile({
  eyebrow,
  label,
  value,
}: {
  eyebrow: string;
  label: string;
  value: string | number;
}) {
  return (
    <Card className="p-5">
      <p className="geist-eyebrow">{eyebrow}</p>
      <p className="mt-3 font-mono text-3xl font-semibold text-ink">{value}</p>
      <p className="geist-body-sm mt-1">{label}</p>
    </Card>
  );
}

export function AITaskQueueClient() {
  const [data, setData] = useState<TaskQueueResponse | null>(null);
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [clearingFailed, setClearingFailed] = useState(false);
  const [message, setMessage] = useState('');

  const activeCount = (data?.queue.queued ?? 0) + (data?.queue.running ?? 0);
  const shouldPoll =
    activeCount > 0 || Boolean(data?.counts.PENDING) || Boolean(data?.counts.RUNNING);

  const load = useCallback(
    async (silent = false) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      setMessage('');
      try {
        const params = new URLSearchParams({
          page: String(page),
          pageSize: '30',
          ...(status !== 'all' ? { status } : {}),
        });
        const response = await fetch(`/api/ai/task-queue?${params.toString()}`, {
          cache: 'no-store',
        });
        const json = (await response.json().catch(() => ({}))) as
          | TaskQueueResponse
          | { message?: string };
        if (!response.ok) {
          setMessage(('message' in json && json.message) || '任务队列加载失败');
          return;
        }
        setData(json as TaskQueueResponse);
      } catch {
        setMessage('网络异常，任务队列加载失败');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [page, status]
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  useEffect(() => {
    if (!shouldPoll) return;
    const timer = window.setInterval(() => void load(true), 4000);
    return () => window.clearInterval(timer);
  }, [load, shouldPoll]);

  async function clearFailedTasks() {
    const failedCount = data?.counts.FAILED ?? 0;
    if (!failedCount) return;
    const confirmed = window.confirm(
      `确认清除 ${failedCount} 个失败任务？此操作不会删除已生成图片。`
    );
    if (!confirmed) return;

    setClearingFailed(true);
    setMessage('');
    try {
      const response = await fetch('/api/ai/task-queue', { method: 'DELETE' });
      const json = (await response.json().catch(() => ({}))) as {
        deleted?: number;
        message?: string;
      };
      if (!response.ok) {
        const nextMessage = json.message || '失败任务清除失败';
        setMessage(nextMessage);
        showToast({ title: '清除失败', description: nextMessage });
        return;
      }
      showToast({ title: '已清除失败任务', description: `已清除 ${json.deleted ?? 0} 个任务` });
      if (page === 1) await load(true);
      else setPage(1);
    } catch {
      setMessage('网络异常，失败任务清除失败');
      showToast({ title: '网络异常', description: '失败任务清除失败' });
    } finally {
      setClearingFailed(false);
    }
  }

  const summary = useMemo(() => {
    const counts = data?.counts ?? { PENDING: 0, RUNNING: 0, COMPLETED: 0, FAILED: 0 };
    return [
      { eyebrow: 'QUEUED', label: '进程排队', value: data?.queue.queued ?? 0 },
      {
        eyebrow: 'RUNNING',
        label: '当前运行',
        value: `${data?.queue.running ?? 0}/${data?.queue.concurrency ?? 0}`,
      },
      { eyebrow: 'FAILED', label: '失败任务', value: counts.FAILED },
      { eyebrow: 'COMPLETED', label: '已完成', value: counts.COMPLETED },
    ];
  }, [data]);

  const items = data?.items ?? [];

  return (
    <main className="space-y-6">
      <section className="flex flex-col gap-5 border-b border-hairline pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="geist-eyebrow">TASK QUEUE</p>
          <h1 className="geist-heading-lg mt-2">任务队列</h1>
          <p className="geist-body-md mt-2">错题讲解图后台生成任务实时状态。</p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="w-full sm:w-44">
            <OSESelect
              value={status}
              options={STATUS_OPTIONS}
              onChange={(value) => {
                setPage(1);
                setStatus(value);
              }}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() => load(true)}
            disabled={refreshing || clearingFailed}
          >
            {refreshing ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            刷新
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={clearFailedTasks}
            disabled={clearingFailed || loading || !(data?.counts.FAILED ?? 0)}
          >
            {clearingFailed ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            清除失败任务
          </Button>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map((item) => (
          <StatTile key={item.label} eyebrow={item.eyebrow} label={item.label} value={item.value} />
        ))}
      </section>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-2 border-b border-hairline px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Rows3 className="h-4 w-4 text-mute" />
            最近任务
          </div>
          {data ? (
            <p className="font-mono text-xs text-mute">
              第 {data.pagination.page}/{data.pagination.totalPages} 页 · 共 {data.pagination.total}{' '}
              个任务
            </p>
          ) : null}
        </div>

        {message ? (
          <div className="m-5 flex items-center gap-2 rounded-[6px] border border-error/25 bg-error-soft px-4 py-3 text-sm text-error">
            <AlertTriangle className="h-4 w-4" />
            {message}
          </div>
        ) : null}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-mute">
            <Loader2 className="h-4 w-4 animate-spin text-ink" />
            加载任务队列...
          </div>
        ) : items.length ? (
          <div className="overflow-x-auto">
            <div className="hidden min-w-[1000px] grid-cols-[150px_1fr_132px_168px_132px_124px] gap-4 border-b border-hairline bg-canvas px-5 py-2.5 font-mono text-[11px] font-medium uppercase text-mute md:grid">
              <span>状态</span>
              <span>任务</span>
              <span>风格</span>
              <span>模型</span>
              <span>时间</span>
              <span>结果</span>
            </div>
            <div className="min-w-full divide-y divide-hairline md:min-w-[1000px]">
              {items.map((task) => (
                <div
                  key={task.id}
                  className="grid gap-4 px-5 py-4 md:grid-cols-[150px_1fr_132px_168px_132px_124px] md:items-start"
                >
                  <div className="flex flex-wrap items-center gap-2 md:block">
                    <StatusBadge task={task} />
                    <p className="mt-1.5 font-mono text-[11px] text-mute md:block">
                      {task.id.slice(0, 10)}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="font-mono text-xs text-mute">{task.knowledgePoint}</p>
                    <p className="mt-1 text-sm font-medium leading-6 text-ink">
                      {compactText(task.questionContent)}
                    </p>
                    {task.errorMessage ? (
                      <p className="mt-2 rounded-[6px] border border-error/25 bg-error-soft px-3 py-2 text-xs leading-5 text-error">
                        {task.errorMessage}
                      </p>
                    ) : null}
                  </div>

                  <div className="text-sm text-ink">
                    <span className="text-mute md:hidden">风格：</span>
                    <span className="font-medium">{imageStyleLabel(task.imageStyle)}</span>
                    <p className="mt-1 font-mono text-xs text-mute">{task.imageSize}</p>
                  </div>

                  <div className="text-sm text-ink">
                    <span className="text-mute md:hidden">模型：</span>
                    <span className="font-mono text-xs font-medium">
                      {task.provider} / {task.model}
                    </span>
                    <p className="mt-1 font-mono text-[11px] text-mute">
                      {task.promptProvider} / {task.promptModel}
                    </p>
                  </div>

                  <div className="font-mono text-xs text-mute">
                    <p>
                      <span className="md:hidden">创建：</span>
                      {formatDate(task.createdAt)}
                    </p>
                    <p className="mt-1">耗时 {formatDuration(task.createdAt, taskEndTime(task))}</p>
                    <p className="mt-1">更新 {formatDate(task.updatedAt)}</p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {task.imageUrl ? (
                      <Button asChild variant="secondary" size="sm">
                        <a href={task.imageUrl} target="_blank" rel="noreferrer">
                          <ImageIcon className="h-3.5 w-3.5" />
                          图片
                        </a>
                      </Button>
                    ) : null}
                    {task.wrongNoteId ? (
                      <Button asChild variant="ghost" size="sm">
                        <Link href="/wrong-notes">
                          <ExternalLink className="h-3.5 w-3.5" />
                          错题
                        </Link>
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex min-h-64 flex-col items-center justify-center gap-2 px-5 text-center">
            <Rows3 className="h-6 w-6 text-mute" />
            <p className="text-sm font-medium text-ink">暂无任务</p>
          </div>
        )}

        {data && data.pagination.totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-hairline px-5 py-3">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              上一页
            </Button>
            <span className="font-mono text-xs text-mute">
              {data.pagination.page}/{data.pagination.totalPages}
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={page >= data.pagination.totalPages}
              onClick={() => setPage((value) => value + 1)}
            >
              下一页
            </Button>
          </div>
        ) : null}
      </Card>
    </main>
  );
}

'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Download, ImageIcon, Loader2, RefreshCw } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { AI_IMAGE_STYLE_OPTIONS } from '@/lib/ai/image-types';
import { showToast } from '@/lib/toast-client';
import { cn } from '@/lib/utils';

type GenerationStatus = 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';

type Generation = {
  id: string;
  status: GenerationStatus;
  imageUrl: string | null;
  createdAt?: string;
  provider?: string;
  model?: string;
  imageSize?: string;
  imageQuality?: string;
  imageOutputFormat?: string;
  imageStyle?: string;
  errorMessage: string | null;
};

type AIWrongNoteImageButtonProps = {
  wrongNoteId: string;
  initialGeneration?: Generation | null;
  onGenerationChange?: (generation: Generation | null) => void;
};

function isActiveStatus(status: GenerationStatus | undefined) {
  return status === 'PENDING' || status === 'RUNNING';
}

function statusLabel(status: GenerationStatus | undefined) {
  if (status === 'PENDING') return '讲解图已排队';
  if (status === 'RUNNING') return '正在生成讲解图';
  if (status === 'COMPLETED') return '讲解图已生成';
  if (status === 'FAILED') return '讲解图生成失败';
  return '';
}

function imageStyleLabel(style: string | undefined) {
  return AI_IMAGE_STYLE_OPTIONS.find((option) => option.value === style)?.label ?? style;
}

export function AIWrongNoteImageButton({
  wrongNoteId,
  initialGeneration,
  onGenerationChange,
}: AIWrongNoteImageButtonProps) {
  const [configured, setConfigured] = useState(true);
  const [message, setMessage] = useState('');
  const [generation, setGeneration] = useState<Generation | null>(initialGeneration ?? null);
  const [loading, setLoading] = useState(!initialGeneration);
  const [submitting, setSubmitting] = useState(false);
  const controllerRef = useRef<AbortController | null>(null);
  const hasInitialGenerationRef = useRef(Boolean(initialGeneration));
  const initialGenerationKey = initialGeneration
    ? `${initialGeneration.id}:${initialGeneration.status}:${initialGeneration.imageUrl ?? ''}`
    : '';

  useEffect(() => {
    if (initialGeneration) setGeneration(initialGeneration);
  }, [initialGeneration, initialGenerationKey]);

  const load = useCallback(
    async (options?: { silent?: boolean }) => {
      controllerRef.current?.abort();
      const controller = new AbortController();
      controllerRef.current = controller;
      if (!options?.silent) setLoading(true);
      try {
        const response = await fetch(
          `/api/ai/wrong-note-image?wrongNoteId=${encodeURIComponent(wrongNoteId)}`,
          { cache: 'no-store', signal: controller.signal }
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          const nextMessage = (data as { message?: string }).message || '讲解图状态加载失败';
          setMessage(nextMessage);
          setConfigured(false);
          return;
        }
        setConfigured(Boolean((data as { configured?: boolean }).configured));
        setMessage((data as { message?: string }).message || '');
        const nextGeneration = ((data as { generation?: Generation | null }).generation ??
          null) as Generation | null;
        setGeneration((current) => {
          if (nextGeneration) return nextGeneration;
          if (current?.status === 'COMPLETED' && current.imageUrl) return current;
          return null;
        });
        if (nextGeneration) onGenerationChange?.(nextGeneration);
      } catch (error) {
        if ((error as { name?: string })?.name === 'AbortError') return;
        setMessage('讲解图状态加载失败');
      } finally {
        if (controllerRef.current === controller) controllerRef.current = null;
        if (!options?.silent) setLoading(false);
      }
    },
    [onGenerationChange, wrongNoteId]
  );

  useEffect(() => {
    load({ silent: hasInitialGenerationRef.current });
    return () => controllerRef.current?.abort();
  }, [load]);

  useEffect(() => {
    if (!isActiveStatus(generation?.status)) return;
    const timer = window.setInterval(() => {
      void load({ silent: true });
    }, 2200);
    return () => window.clearInterval(timer);
  }, [generation?.status, load]);

  async function generate(force = false) {
    setSubmitting(true);
    setMessage('');
    try {
      const response = await fetch('/api/ai/wrong-note-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wrongNoteId, force }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const nextMessage = (data as { message?: string }).message || '讲解图生成失败';
        setMessage(nextMessage);
        showToast({ title: '讲解图生成失败', description: nextMessage });
        return;
      }
      const nextGeneration = (data as { generation: Generation }).generation;
      setGeneration(nextGeneration);
      onGenerationChange?.(nextGeneration);
      setConfigured(true);
      showToast({
        title:
          nextGeneration.status === 'COMPLETED'
            ? force
              ? '讲解图已重新生成'
              : '讲解图已生成'
            : '讲解图已加入生成队列',
      });
    } catch {
      setMessage('网络异常，请稍后再试');
      showToast({ title: '网络异常', description: '请稍后再试' });
    } finally {
      setSubmitting(false);
    }
  }

  const active = isActiveStatus(generation?.status);
  const completedGeneration =
    generation?.status === 'COMPLETED' && generation.imageUrl ? generation : null;
  const completedImageUrl = completedGeneration?.imageUrl ?? null;
  const completed = Boolean(completedGeneration);
  const disabled = loading || submitting || active || !configured;
  const statusMessage =
    generation?.status === 'FAILED'
      ? generation.errorMessage || '讲解图生成失败，请重试'
      : completed
        ? ''
        : message;
  const completedMeta = [
    [completedGeneration?.provider, completedGeneration?.model].filter(Boolean).join(' / '),
    imageStyleLabel(completedGeneration?.imageStyle),
    completedGeneration?.imageSize,
    completedGeneration?.imageQuality,
  ]
    .filter(Boolean)
    .join(' · ');
  const [imageWidth, imageHeight] = (generation?.imageSize ?? '1024x1536')
    .split('x')
    .map((value) => Number.parseInt(value, 10) || 1024);

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant={completed ? 'secondary' : 'default'}
          onClick={() => generate(Boolean(completed || generation?.status === 'FAILED'))}
          disabled={disabled}
          title={!configured ? message || '请先配置文本 AI 和生图供应商' : undefined}
        >
          {submitting || loading || active ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : completed || generation?.status === 'FAILED' ? (
            <RefreshCw className="h-3.5 w-3.5" />
          ) : (
            <ImageIcon className="h-3.5 w-3.5" />
          )}
          {loading
            ? '加载讲解图...'
            : submitting
              ? '提交生成任务...'
              : generation?.status === 'PENDING'
                ? '讲解图排队中...'
                : generation?.status === 'RUNNING'
                  ? '正在生成讲解图...'
                  : completed
                    ? '重新生成讲解图'
                    : generation?.status === 'FAILED'
                      ? '重新生成讲解图'
                      : '生成讲解图'}
        </Button>
        {completed ? (
          <Button asChild variant="ghost" size="sm">
            <a
              href={completedImageUrl ?? undefined}
              download={`wrong-note-${wrongNoteId}.${completedGeneration?.imageOutputFormat ?? 'webp'}`}
            >
              <Download className="h-3.5 w-3.5" />
              下载图片
            </a>
          </Button>
        ) : null}
        {generation?.status ? (
          <span
            className={cn(
              'rounded-full border px-2.5 py-0.5 text-xs font-medium',
              generation.status === 'COMPLETED' && 'border-link/25 bg-link-soft/45 text-link-deep',
              active && 'border-warning/35 bg-warning-soft text-warning-deep',
              generation.status === 'FAILED' && 'border-error/25 bg-error-soft text-error'
            )}
          >
            {statusLabel(generation.status)}
          </span>
        ) : null}
      </div>

      {statusMessage ? (
        <p className="mt-3 rounded-[6px] border border-error/25 bg-error-soft px-3.5 py-2.5 text-xs text-error">
          {statusMessage}
        </p>
      ) : null}

      {completed ? (
        <Card className="mt-4 overflow-hidden bg-canvas-elevated p-3">
          <Image
            src={completedImageUrl ?? ''}
            alt="错题讲解图"
            width={imageWidth}
            height={imageHeight}
            unoptimized
            className="w-full rounded-[8px] border border-hairline bg-canvas-elevated"
          />
          {completedMeta ? (
            <p className="mt-2.5 font-mono text-[11px] text-mute">{completedMeta}</p>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}

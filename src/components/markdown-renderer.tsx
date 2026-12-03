'use client';

import { memo } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/utils';

// Custom <img> renderer: 51CTO and other exam-source CDNs reject hotlinked
// requests that include a localhost referrer. `referrerPolicy="no-referrer"`
// strips it and lets the image load. `loading="lazy"` keeps long case
// scenarios from blocking the first paint.
const components: Components = {
  img: ({ src, alt, ...rest }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={typeof src === 'string' ? src : undefined}
      alt={alt ?? ''}
      referrerPolicy="no-referrer"
      loading="lazy"
      {...rest}
    />
  ),
};

function readHtmlAttribute(tag: string, name: string) {
  const match = new RegExp(`${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return (match?.[1] ?? match?.[2] ?? match?.[3] ?? '').replaceAll('&amp;', '&');
}

function normalizeMarkdown(content: string) {
  return content.replace(/<br\s*\/?>/gi, '\n').replace(/<img\b[^>]*>/gi, (tag) => {
    const src = readHtmlAttribute(tag, 'src');
    if (!src) return '';
    const alt = readHtmlAttribute(tag, 'alt').replaceAll('[', '').replaceAll(']', '');
    return `![${alt}](${src})`;
  });
}

function MarkdownRendererImpl({ content, className }: { content: string; className?: string }) {
  return (
    <div
      className={cn(
        'prose prose-sm max-w-none text-body prose-headings:font-semibold prose-headings:tracking-[-0.02em] prose-headings:text-ink prose-strong:font-semibold prose-strong:text-ink prose-a:text-link prose-blockquote:border-l-2 prose-blockquote:border-ink prose-blockquote:bg-hairline-soft/60 prose-blockquote:py-1 prose-blockquote:pl-4 prose-blockquote:not-italic prose-code:rounded-[4px] prose-code:border prose-code:border-hairline prose-code:bg-canvas prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-[13px] prose-code:text-ink prose-pre:rounded-[12px] prose-pre:border prose-pre:border-hairline prose-pre:bg-canvas-elevated prose-pre:text-ink prose-li:my-1 prose-table:border prose-table:border-hairline prose-th:border prose-th:border-hairline prose-th:bg-hairline-soft/60 prose-th:px-3 prose-th:py-2 prose-td:border prose-td:border-hairline prose-td:px-3 prose-td:py-2',
        className
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {normalizeMarkdown(content)}
      </ReactMarkdown>
    </div>
  );
}

export const MarkdownRenderer = memo(MarkdownRendererImpl);

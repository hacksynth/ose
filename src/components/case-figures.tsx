'use client';

import Image from 'next/image';

type Figure =
  | string
  | {
      url?: string;
      src?: string;
      caption?: string;
      title?: string;
      description?: string;
      text?: string;
    };

function normalize(raw: unknown): Figure[] {
  if (!raw) return [];
  if (Array.isArray(raw))
    return raw.filter((item) => item !== null && item !== undefined) as Figure[];
  if (typeof raw === 'string') return [raw];
  if (typeof raw === 'object') return [raw as Figure];
  return [];
}

function isImageUrl(value?: string) {
  if (!value) return false;
  return /\.(png|jpg|jpeg|gif|webp|svg)(\?|$)/i.test(value) || value.startsWith('data:image/');
}

function isDataUrl(value: string) {
  return value.startsWith('data:');
}

function renderImage(src: string, alt: string, key: number | string) {
  if (isDataUrl(src)) {
    return (
      <Image
        key={key}
        src={src}
        alt={alt}
        width={800}
        height={480}
        className="h-auto w-full rounded-[8px] object-contain"
        unoptimized
      />
    );
  }
  return (
    <Image
      key={key}
      src={src}
      alt={alt}
      width={800}
      height={480}
      className="h-auto w-full rounded-[8px] object-contain"
    />
  );
}

export function CaseFigures({ figures }: { figures: unknown }) {
  const items = normalize(figures);
  if (!items.length) return null;
  return (
    <div className="mt-5 space-y-3 rounded-[12px] border border-dashed border-hairline bg-canvas p-4">
      <p className="geist-eyebrow">FIGURES / 图表</p>
      <div className="space-y-4">
        {items.map((item, index) => {
          if (typeof item === 'string') {
            if (isImageUrl(item)) {
              return (
                <figure
                  key={index}
                  className="overflow-hidden rounded-[8px] border border-hairline bg-canvas-elevated p-3"
                >
                  {renderImage(item, `figure-${index + 1}`, index)}
                </figure>
              );
            }
            return (
              <p key={index} className="whitespace-pre-wrap text-sm leading-7 text-body">
                {item}
              </p>
            );
          }
          const src = item.url ?? item.src;
          const caption = item.caption ?? item.title;
          const description = item.description ?? item.text;
          return (
            <figure
              key={index}
              className="overflow-hidden rounded-[8px] border border-hairline bg-canvas-elevated p-3"
            >
              {src && isImageUrl(src)
                ? renderImage(src, caption ?? `figure-${index + 1}`, `img-${index}`)
                : null}
              {caption ? (
                <figcaption className="mt-2 text-sm font-medium text-ink">{caption}</figcaption>
              ) : null}
              {description ? (
                <p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-body">
                  {description}
                </p>
              ) : null}
            </figure>
          );
        })}
      </div>
    </div>
  );
}

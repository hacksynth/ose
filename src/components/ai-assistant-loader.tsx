'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Bot } from 'lucide-react';

const AIAssistant = dynamic(
  () => import('@/components/ai-assistant').then((mod) => mod.AIAssistant),
  { loading: () => null, ssr: false }
);

export function AIAssistantLoader() {
  const [loaded, setLoaded] = useState(false);

  if (loaded) return <AIAssistant defaultOpen />;

  return (
    <div className="fixed bottom-4 right-4 z-50 md:bottom-5 md:right-5">
      <button
        onClick={() => setLoaded(true)}
        className="flex h-12 w-12 items-center justify-center rounded-full border border-ink bg-ink text-on-primary shadow-floating transition-colors hover:bg-[#2e2e2e]"
        aria-label="打开 OSE 智能助手"
      >
        <Bot className="h-5 w-5" />
      </button>
    </div>
  );
}

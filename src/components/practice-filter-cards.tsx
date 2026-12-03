'use client';

import { useState } from 'react';
import { ListOrdered, Shuffle } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { StartPracticeButton } from '@/components/start-practice-button';

type Filter = 'all' | 'unanswered' | 'wrong-only';

const FILTER_OPTIONS: { value: Filter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'unanswered', label: '没做过' },
  { value: 'wrong-only', label: '做错过' },
];

function FilterToggle({ value, onChange }: { value: Filter; onChange: (v: Filter) => void }) {
  return (
    <div className="mt-4 flex flex-wrap gap-1.5">
      {FILTER_OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
            value === opt.value
              ? 'border-ink bg-ink text-on-primary'
              : 'border-hairline bg-canvas text-body hover:border-[#d4d4d4] hover:text-ink'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function PracticeFilterCards() {
  const [randomFilter, setRandomFilter] = useState<Filter>('all');
  const [seqFilter, setSeqFilter] = useState<Filter>('all');

  return (
    <>
      <Card className="flex flex-col justify-between p-6">
        <div>
          <div className="flex items-center justify-between">
            <span className="geist-eyebrow">RANDOM</span>
            <Shuffle className="h-4 w-4 text-ink" />
          </div>
          <h2 className="geist-heading-md mt-4">随机练习</h2>
          <p className="geist-body-md mt-2">从题库随机抽取 20 题，适合快速热身。</p>
          <FilterToggle value={randomFilter} onChange={setRandomFilter} />
        </div>
        <div className="mt-6">
          <StartPracticeButton
            payload={{ mode: 'random', limit: 20, filter: randomFilter }}
            variant="secondary"
          >
            开始随机练习
          </StartPracticeButton>
        </div>
      </Card>
      <Card className="flex flex-col justify-between p-6">
        <div>
          <div className="flex items-center justify-between">
            <span className="geist-eyebrow">SEQUENTIAL</span>
            <ListOrdered className="h-4 w-4 text-ink" />
          </div>
          <h2 className="geist-heading-md mt-4">顺序练习</h2>
          <p className="geist-body-md mt-2">按年份和题号顺序推进，适合系统训练。</p>
          <FilterToggle value={seqFilter} onChange={setSeqFilter} />
        </div>
        <div className="mt-6">
          <StartPracticeButton
            payload={{ mode: 'sequential', limit: 20, filter: seqFilter }}
            variant="secondary"
          >
            开始顺序练习
          </StartPracticeButton>
        </div>
      </Card>
    </>
  );
}

'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { OSEDatePicker } from '@/components/ose-date-picker';
import { OSESelect } from '@/components/ose-select';

const preferences = ['侧重薄弱环节', '全面复习', '真题为主', '理论优先'];
const dailyTimeOptions = ['30分钟', '1小时', '2小时', '3小时以上'];

export function PlanGenerateForm({ defaultDate }: { defaultDate: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<string[]>(['侧重薄弱环节']);
  const [dailyTime, setDailyTime] = useState('1小时');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const formData = new FormData(event.currentTarget);
    const targetDate = String(formData.get('targetDate') ?? '');
    if (!targetDate) {
      setError('请选择目标考试日期');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/plan/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetDate,
          dailyTime,
          preferences: selected,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setError(data.message || '生成失败，请稍后再试');
        return;
      }
      router.push(`/plan/${data.planId}`);
    } catch {
      setError('网络异常，请稍后再试');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <Label>目标考试日期</Label>
          <OSEDatePicker name="targetDate" defaultValue={defaultDate} required />
        </div>
        <div className="space-y-1.5">
          <Label>每日学习时间</Label>
          <OSESelect
            value={dailyTime}
            options={dailyTimeOptions.map((option) => ({ value: option, label: option }))}
            onChange={setDailyTime}
          />
        </div>
      </div>
      <div>
        <Label>学习偏好</Label>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {preferences.map((item) => (
            <button
              type="button"
              key={item}
              onClick={() =>
                setSelected((prev) =>
                  prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
                )
              }
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selected.includes(item)
                  ? 'border-ink bg-ink text-on-primary'
                  : 'border-hairline bg-canvas text-body hover:border-[#d4d4d4] hover:text-ink'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
      </div>
      {error ? (
        <p className="rounded-[6px] border border-error/25 bg-error-soft px-3.5 py-2.5 text-sm text-error">
          {error}
        </p>
      ) : null}
      <Button disabled={loading}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
        生成学习计划
      </Button>
    </form>
  );
}

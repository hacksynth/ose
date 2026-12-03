'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { isValidEmail } from '@/lib/validate';

export function PasswordResetRequestForm() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get('email') ?? '')
      .trim()
      .toLowerCase();
    if (!isValidEmail(email)) {
      setMessage({ kind: 'error', text: '邮箱格式不正确' });
      return;
    }
    setLoading(true);
    try {
      const response = await fetch('/api/auth/password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'request', email }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setMessage({ kind: 'error', text: (data as { message?: string }).message || '请求失败' });
        return;
      }
      setMessage({
        kind: 'ok',
        text: (data as { message?: string }).message || '已生成重置链接',
      });
    } catch {
      setMessage({ kind: 'error', text: '网络异常，请稍后再试' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-[420px] rounded-[16px] shadow-whisper">
      <CardHeader className="items-center pb-4 pt-8 text-center">
        <Link
          href="/"
          className="mb-3 flex h-10 w-10 items-center justify-center rounded-[8px] bg-ink font-mono text-sm font-semibold text-on-primary"
        >
          O
        </Link>
        <p className="geist-eyebrow">ACCOUNT RECOVERY</p>
        <CardTitle className="mt-1 text-2xl">重置密码</CardTitle>
        <CardDescription>输入注册邮箱，生成密码重置链接</CardDescription>
      </CardHeader>
      <CardContent className="pb-8">
        <form className="space-y-4" onSubmit={onSubmit}>
          <div className="space-y-1.5">
            <Label htmlFor="email">邮箱</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="you@example.com"
              required
              autoComplete="email"
            />
          </div>
          {message ? (
            <p
              className={`rounded-[6px] border px-3 py-2 text-sm ${
                message.kind === 'ok'
                  ? 'border-link/25 bg-link-soft/50 text-link-deep'
                  : 'border-error/25 bg-error-soft text-error'
              }`}
            >
              {message.text}
            </p>
          ) : null}
          <p className="rounded-[6px] border border-hairline bg-hairline-soft/60 px-3 py-2 text-xs text-body">
            个人部署说明：重置链接会输出到服务器日志（终端），请在后端控制台查看后复制打开。
          </p>
          <Button className="w-full" type="submit" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            发送重置链接
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-body">
          想起密码了？{' '}
          <Link className="font-medium text-link hover:text-link-deep" href="/login">
            返回登录
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

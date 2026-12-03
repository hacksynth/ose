'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { isValidEmail } from '@/lib/validate';

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState(() =>
    searchParams.get('expired') === '1' ? '登录已过期，请重新登录' : ''
  );
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get('email') ?? '')
      .trim()
      .toLowerCase();
    const password = String(formData.get('password') ?? '');
    if (!isValidEmail(email)) {
      setError('邮箱格式不正确');
      return;
    }
    if (!password) {
      setError('请输入密码');
      return;
    }
    setLoading(true);
    const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';
    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
        callbackUrl,
      });
      if (result?.error) {
        setError('邮箱或密码不正确，请重试');
        return;
      }
      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError('网络异常，请稍后再试');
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
        <p className="geist-eyebrow">OPEN SOFTWARE EXAM</p>
        <CardTitle className="mt-1 text-2xl">登录 OSE</CardTitle>
        <CardDescription>系统分析师 · 智能备考平台</CardDescription>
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
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">密码</Label>
              <Link
                href="/reset-password"
                className="text-xs font-medium text-link transition-colors hover:text-link-deep"
              >
                忘记密码？
              </Link>
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              placeholder="请输入密码"
              required
              autoComplete="current-password"
              minLength={6}
            />
          </div>
          {error ? (
            <p className="rounded-[6px] border border-error/25 bg-error-soft px-3 py-2 text-sm text-error">
              {error}
            </p>
          ) : null}
          <Button className="w-full" type="submit" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            登录
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-body">
          还没有账号？{' '}
          <Link className="font-medium text-link hover:text-link-deep" href="/register">
            立即注册
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}

import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="ose-page flex min-h-screen items-center justify-center px-5">
      <div className="ose-panel max-w-md p-8 text-center">
        <p className="geist-eyebrow">404 · NOT FOUND</p>
        <h1 className="geist-heading-lg mt-3">页面不存在</h1>
        <p className="geist-body-md mt-3">你访问的链接可能已失效或地址有误，返回仪表盘继续备考。</p>
        <Button asChild className="mt-6 w-full sm:w-auto">
          <Link href="/dashboard">返回首页</Link>
        </Button>
      </div>
    </main>
  );
}

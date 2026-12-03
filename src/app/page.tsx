import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  BarChart3,
  Bot,
  CalendarCheck,
  Clock3,
  Database,
  ExternalLink,
  GraduationCap,
  LockKeyhole,
  Server,
  Terminal,
} from 'lucide-react';

import { DecorativeBackground } from '@/components/decorative-background';
import { LandingActions } from '@/components/landing-actions';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { auth } from '@/lib/auth';

export const metadata = {
  title: 'OSE | 开源 AI 软考备考平台',
  description: '面向中国软考系统分析师考试的开源 AI 备考平台。',
};

const repoUrl = 'https://github.com/hacksynth/ose';

const navItems = [
  { href: '#features', label: '功能' },
  { href: '#self-hosting', label: '自部署' },
  { href: `${repoUrl}/tree/main/docs`, label: '文档' },
  { href: `${repoUrl}/blob/main/CONTRIBUTING.md`, label: '贡献' },
];

const features = [
  {
    icon: GraduationCap,
    eyebrow: 'QUESTION BANK',
    title: '智能题库',
    description: '选择题与案例分析题双模式，覆盖系统分析师考试核心考纲与知识点体系。',
  },
  {
    icon: Bot,
    eyebrow: 'AI TUTOR',
    title: 'AI 辅助学习',
    description: '支持深度讲解、案例批改、变体出题、薄弱诊断与个性化学习计划生成。',
  },
  {
    icon: BarChart3,
    eyebrow: 'ANALYTICS',
    title: '学情分析',
    description: '知识点热力图、薄弱项定位、预测得分与通过概率评估，量化每日进步。',
  },
  {
    icon: Clock3,
    eyebrow: 'MOCK EXAM',
    title: '模拟考试',
    description: '限时全真模拟、答题卡导航、自动判分与成绩趋势报告，还原真实考场节奏。',
  },
  {
    icon: Server,
    eyebrow: 'SELF-HOSTED',
    title: '可自部署',
    description: '支持本地 SQLite、Docker、VPS、PostgreSQL 与 Tauri 桌面端，数据完全自主掌控。',
  },
  {
    icon: LockKeyhole,
    eyebrow: 'PRIVACY FIRST',
    title: '隐私优先',
    description: '做题记录、错题复盘与 AI API Key 均保存在自有数据库，无第三方数据留存。',
  },
];

const providers = ['Claude', 'OpenAI', 'Gemini', 'OpenAI 兼容接口'];

const quickStartCode = `git clone https://github.com/hacksynth/ose.git
cd ose && cp .env.example .env
npm install
npm run db:migrate && npm run db:seed
npm run dev`;

export default async function HomePage() {
  const session = await auth();
  if (session?.user) redirect('/dashboard');

  return (
    <div className="ose-page flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/90 backdrop-blur">
        <div className="ose-container flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex min-w-0 items-center gap-2.5 text-ink">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-ink font-mono text-xs font-semibold text-on-primary">
              O
            </span>
            <span className="flex items-baseline gap-2 truncate">
              <span className="text-[15px] font-semibold tracking-[-0.02em] text-ink">OSE</span>
              <span className="hidden font-mono text-[11px] font-medium uppercase text-mute sm:inline">
                SYSTEM ANALYST
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-full px-3 py-1.5 text-sm font-normal text-body transition-colors hover:bg-hairline-soft hover:text-ink"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Button asChild variant="secondary" size="sm" className="hidden sm:inline-flex">
              <a href={repoUrl}>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                GitHub
              </a>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link href="/login">登录</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/register">注册</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-hairline">
          <DecorativeBackground />
          <div className="ose-container relative z-10 py-20 sm:py-28 md:py-32">
            <div className="mx-auto max-w-3xl text-center">
              <p className="geist-eyebrow">OPEN SOFTWARE EXAM · 系统分析师</p>
              <h1 className="geist-display-xl mt-5">像工程工作台一样备考系统分析师。</h1>
              <p className="geist-body-lg mx-auto mt-6 max-w-2xl">
                OSE 面向中国软考系统分析师考试，把题库练习、案例分析、模拟考试、错题复盘、学情诊断和
                AI 辅助整合到一个开源、可自部署的学习工作台中。
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                <LandingActions />
                <Button asChild variant="pillSecondary" size="lg" className="w-full sm:w-auto">
                  <a href={repoUrl}>
                    <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    查看源码
                  </a>
                </Button>
              </div>
            </div>

            <div className="mx-auto mt-14 max-w-4xl">
              <div className="ose-card-elevated overflow-hidden">
                <div className="flex items-center justify-between border-b border-hairline bg-canvas px-4 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-hairline" />
                    <span className="h-2.5 w-2.5 rounded-full bg-hairline" />
                    <span className="h-2.5 w-2.5 rounded-full bg-hairline" />
                  </div>
                  <span className="font-mono text-xs text-mute">ose / workspace / dashboard</span>
                  <span className="font-mono text-[11px] font-medium text-link">READY</span>
                </div>
                <div className="grid divide-y divide-hairline sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                  {[
                    { label: '内置题库', value: '1,579', meta: '历年真题与解析' },
                    { label: '题型覆盖', value: '2', meta: '选择题 · 案例分析' },
                    { label: '知识节点', value: '56', meta: '系统化考纲树' },
                    { label: '预计通过率', value: '78%', meta: '数据驱动诊断' },
                  ].map((item) => (
                    <div key={item.label} className="p-5">
                      <p className="geist-eyebrow">{item.label}</p>
                      <p className="mt-2 font-mono text-2xl font-semibold tracking-[-0.04em] text-ink">
                        {item.value}
                      </p>
                      <p className="geist-body-sm mt-1">{item.meta}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-hairline bg-canvas">
          <div className="ose-container flex flex-col items-center justify-between gap-4 py-8 md:flex-row">
            <p className="geist-eyebrow">SUPPORTED AI PROVIDERS</p>
            <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-2">
              {providers.map((provider) => (
                <span key={provider} className="font-mono text-sm font-medium text-mute">
                  {provider}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="border-b border-hairline py-20 sm:py-24">
          <div className="ose-container">
            <div className="max-w-2xl">
              <p className="geist-eyebrow">CAPABILITIES</p>
              <h2 className="geist-heading-lg mt-3">围绕真实备考闭环设计</h2>
              <p className="geist-body-lg mt-3">
                从知识点梳理到错题复盘、AI 批改与考前模拟，每个模块保持清晰边界与统一体验。
              </p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <Card key={feature.title} className="p-6">
                    <div className="flex items-center justify-between">
                      <span className="geist-eyebrow">{feature.eyebrow}</span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-hairline bg-canvas text-ink">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <h3 className="geist-heading-md mt-5">{feature.title}</h3>
                    <p className="geist-body-md mt-2">{feature.description}</p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        <section id="self-hosting" className="border-b border-hairline py-20 sm:py-24">
          <div className="ose-container grid gap-6 lg:grid-cols-2 lg:items-start">
            <div className="space-y-4">
              <p className="geist-eyebrow">SELF-HOSTING & AI</p>
              <h2 className="geist-heading-lg">几分钟完成本地或私有部署</h2>
              <p className="geist-body-lg">
                默认内置 SQLite 与完整种子数据，支持 Docker、VPS 与 Tauri 桌面端运行。 文本模型与
                OpenAI 兼容接口共用统一抽象，按成本与隐私自由切换。
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-canvas-elevated px-3 py-1 text-xs font-medium text-ink">
                  <Database className="h-3.5 w-3.5 text-mute" aria-hidden="true" />
                  SQLite / PostgreSQL
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-canvas-elevated px-3 py-1 text-xs font-medium text-ink">
                  <CalendarCheck className="h-3.5 w-3.5 text-mute" aria-hidden="true" />
                  个性化学习计划
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-canvas-elevated px-3 py-1 text-xs font-medium text-ink">
                  <LockKeyhole className="h-3.5 w-3.5 text-mute" aria-hidden="true" />
                  本地数据可控
                </span>
              </div>
              <div className="pt-3">
                <Button asChild variant="secondary">
                  <a href={`${repoUrl}/tree/main/docs`}>阅读部署文档</a>
                </Button>
              </div>
            </div>

            <div className="ose-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-hairline bg-canvas px-4 py-2.5">
                <span className="flex items-center gap-2 font-mono text-xs text-mute">
                  <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                  Quick Start
                </span>
                <span className="font-mono text-[11px] text-faint">bash</span>
              </div>
              <pre className="overflow-x-auto bg-canvas-elevated p-5 font-mono text-[13px] leading-6 text-ink">
                <code>{quickStartCode}</code>
              </pre>
            </div>
          </div>
        </section>

        <section className="py-20 sm:py-24">
          <div className="ose-container text-center">
            <p className="geist-eyebrow">OPEN SOURCE COMMUNITY</p>
            <h2 className="geist-display-xl mx-auto mt-4 max-w-2xl">现在就开始你的备考节奏</h2>
            <p className="geist-body-lg mx-auto mt-4 max-w-xl">
              欢迎贡献系统分析师题库、AI 提示词、部署方案与文档，与社区一起完善开源备考工具。
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild variant="pill" size="lg" className="w-full sm:w-auto">
                <Link href="/register">创建账号</Link>
              </Button>
              <Button asChild variant="pillSecondary" size="lg" className="w-full sm:w-auto">
                <a href={`${repoUrl}/blob/main/CONTRIBUTING.md`}>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  参与贡献
                </a>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline bg-canvas">
        <div className="ose-container flex flex-col gap-4 py-10 text-sm text-body md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-ink font-mono text-[11px] font-semibold text-on-primary">
              O
            </span>
            <span className="font-medium text-ink">OSE</span>
            <span className="text-mute">Open Software Exam</span>
          </div>
          <div className="flex flex-wrap gap-6">
            <a href={repoUrl} className="transition-colors hover:text-ink">
              GitHub
            </a>
            <a href={`${repoUrl}/tree/main/docs`} className="transition-colors hover:text-ink">
              文档
            </a>
            <a
              href={`${repoUrl}/blob/main/CONTRIBUTING.md`}
              className="transition-colors hover:text-ink"
            >
              参与贡献
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

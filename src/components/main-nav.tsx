'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { LogOut, Menu, UserRound } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/dashboard', label: '概览' },
  { href: '/practice', label: '练习' },
  { href: '/knowledge', label: '知识点' },
  { href: '/exam', label: '模拟考试' },
  { href: '/plan', label: '学习计划' },
  { href: '/analysis', label: '学情诊断' },
  { href: '/wrong-notes', label: '错题本' },
  { href: '/tasks', label: '任务队列' },
];

export function MainNav({ userName, userEmail }: { userName: string; userEmail?: string | null }) {
  const pathname = usePathname();
  const router = useRouter();
  const initial = userName?.slice(0, 1).toUpperCase() || 'O';

  async function handleSignOut() {
    try {
      await signOut({ redirect: false });
    } catch {
      // proceed to redirect even on network hiccup
    }
    router.push('/login');
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/90 backdrop-blur">
      <div className="ose-container flex h-14 items-center justify-between gap-3">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5 text-ink">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-ink font-mono text-xs font-semibold text-on-primary">
            O
          </span>
          <span className="flex min-w-0 items-baseline gap-2">
            <span className="text-[15px] font-semibold tracking-[-0.02em] text-ink">OSE</span>
            <span className="hidden truncate font-mono text-[11px] font-medium text-mute lg:inline">
              系统分析师
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 md:flex">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'rounded-full px-3 py-1.5 text-sm font-normal text-body transition-colors hover:text-ink',
                  active && 'bg-hairline-soft font-medium text-ink'
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full p-1 transition-colors hover:bg-hairline-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-link"
              aria-label="打开用户菜单"
            >
              <Avatar>
                <AvatarFallback>{initial}</AvatarFallback>
              </Avatar>
              <Menu className="h-4 w-4 text-body md:hidden" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="normal-case">
              <span className="block font-sans text-sm font-medium text-ink">{userName}</span>
              <span className="block truncate font-sans text-xs font-normal text-mute">
                {userEmail}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/profile">
                <UserRound className="mr-2 h-4 w-4 text-mute" />
                个人中心
              </Link>
            </DropdownMenuItem>
            <div className="md:hidden">
              <DropdownMenuSeparator />
              {navItems.map((item) => (
                <DropdownMenuItem key={item.href} asChild>
                  <Link href={item.href}>{item.label}</Link>
                </DropdownMenuItem>
              ))}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={handleSignOut}
              className="text-error focus:bg-error-soft focus:text-error"
            >
              <LogOut className="mr-2 h-4 w-4" />
              退出登录
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

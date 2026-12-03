import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth';
import { MainNav } from '@/components/main-nav';
import { AIAssistantLoader } from '@/components/ai-assistant-loader';
import { AIStatusProvider } from '@/components/ai-status-context';
import { SessionGuard } from '@/components/session-guard';

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect('/login');

  return (
    <div className="ose-page flex min-h-screen flex-col">
      <SessionGuard />
      <MainNav userName={session.user.name || '学习伙伴'} userEmail={session.user.email} />
      <AIStatusProvider>
        <div className="ose-container flex-1 pb-16 pt-6 sm:pt-8">{children}</div>
        <AIAssistantLoader />
      </AIStatusProvider>
    </div>
  );
}

import { PasswordResetConfirmForm } from '@/components/password-reset-confirm-form';

export default async function ResetPasswordConfirmPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return (
    <main className="ose-page flex min-h-screen items-center justify-center px-4 py-12">
      <div className="flex w-full justify-center">
        <PasswordResetConfirmForm token={token} />
      </div>
    </main>
  );
}

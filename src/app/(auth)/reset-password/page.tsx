import { PasswordResetRequestForm } from '@/components/password-reset-request-form';

export default function ResetPasswordRequestPage() {
  return (
    <main className="ose-page flex min-h-screen items-center justify-center px-4 py-12">
      <div className="flex w-full justify-center">
        <PasswordResetRequestForm />
      </div>
    </main>
  );
}

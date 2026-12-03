import { RegisterForm } from '@/components/register-form';

export default function RegisterPage() {
  return (
    <main className="ose-page flex min-h-screen items-center justify-center px-4 py-12">
      <div className="flex w-full justify-center">
        <RegisterForm />
      </div>
    </main>
  );
}

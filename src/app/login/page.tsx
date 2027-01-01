import { AccountFrame } from '@/components/account-frame';
import { language } from '@/lib/i18n-server';
import { configured } from '@/lib/supabase/server';
import { LoginForm } from '@/components/auth/LoginForm';

export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const params = await searchParams;
  const lang = await language();
  const isConfigured = configured();

  return (
    <AccountFrame lang={lang} path="/login">
      <LoginForm lang={lang}
        error={params.error}
        notice={params.notice}
        configured={isConfigured}
      />
    </AccountFrame>
  );
}

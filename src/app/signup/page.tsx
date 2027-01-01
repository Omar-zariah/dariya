import { AccountFrame } from '@/components/account-frame';
import { language } from '@/lib/i18n-server';
import { configured } from '@/lib/supabase/server';
import { SignupForm } from '@/components/auth/SignupForm';

export default async function Signup({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const params = await searchParams;
  const lang = await language();
  const isConfigured = configured();

  return (
    <AccountFrame lang={lang} path="/signup">
      <SignupForm lang={lang}
        error={params.error}
        notice={params.notice}
        configured={isConfigured}
      />
    </AccountFrame>
  );
}

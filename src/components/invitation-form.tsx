'use client';

import { useActionState } from 'react';
import { createInvitation } from '@/actions/admin-users';
import { copy } from '@/lib/copy';
import type { Lang } from '@/lib/i18n';

export function InvitationForm({ children, lang }: { children: React.ReactNode; lang: Lang }) {
  const l = copy(lang);
  const [result, submit, pending] = useActionState(
    async (_previous: { inviteUrl: string } | null, form: FormData) => createInvitation(form),
    null
  );
  return <>
    <form action={submit} className="fields">
      <fieldset disabled={pending} style={{display:'contents'}}>{children}</fieldset>
    </form>
    {!pending && result && <div role="status" className="notice" style={{flexWrap:'wrap'}}>
      {l('Lien valable 72 h. Transmettez-le uniquement au destinataire.',
        'Valid for 72 hours. Share only with the intended recipient.',
        'الرابط صالح لمدة 72 ساعة. شاركه مع المدعو فقط.')}
      <code dir="ltr" data-invitation-link="">{result.inviteUrl}</code>
    </div>}
  </>;
}

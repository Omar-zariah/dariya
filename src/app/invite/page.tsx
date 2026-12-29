import Link from 'next/link';
import { acceptInvitation } from '@/actions/admin-users';
import { Alert, Card, Field } from '@/components/ui';

export default async function InvitePage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string; notice?: string }>;
}) {
  const params = await searchParams;
  const token = params.token || '';

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <div className="auth-brand-header">
          <Link href="/" className="auth-logo-link">
            <span className="auth-logo-star">✦</span>
            <span className="auth-logo-word">
              DARI<span className="auth-logo-mark">Y</span>A
            </span>
          </Link>
          <p className="auth-brand-sub">Activation de compte sur invitation administrateur</p>
        </div>

        <Card>
          <h1 className="heading">Activer votre compte DARIYA</h1>
          <p className="muted small" style={{ marginBottom: 16 }}>
            Complétez vos informations pour activer votre accès personnel à usage unique.
          </p>
          <Alert searchParams={params} />

          {token ? (
            <form action={acceptInvitation} className="stack">
              <input type="hidden" name="token" value={token} />
              <Field name="full_name" label="Nom complet" required placeholder="Votre nom et prénom" />
              <Field name="phone" label="Téléphone" placeholder="+212 6..." />
              <Field name="password" label="Mot de passe (min. 8 caractères)" type="password" required />
              <button className="btn" type="submit">Activer mon compte</button>
            </form>
          ) : (
            <p className="muted small">
              Aucun jeton d&apos;invitation fourni. Utilisez le lien complet transmis par un administrateur DARIYA.
            </p>
          )}
        </Card>
      </div>
    </main>
  );
}

import { requestPasswordReset } from '@/actions/auth';
import { Card, Field } from '@/components/ui';
import { Locales, Wordmark } from '@/components/identity';
import { language } from '@/lib/i18n-server';
import { copy } from '@/lib/copy';

export default async function Password({searchParams}:{searchParams:Promise<{error?:string;notice?:string}>}){
  const lang=await language(), l=copy(lang);
  const params=await searchParams;
  return <main className="auth-page">
    <div className="auth-brand-wrap"><Locales lang={lang} path="/forgot-password"/><Wordmark/></div>
    <div className="auth-shell"><Card>
      <h1 className="heading">{l('Mot de passe oublié','Reset password','استعادة كلمة المرور')}</h1>
      {params.error&&<p role="alert">{l('Vérifiez vos informations et réessayez.','Check your details and try again.','راجع بياناتك وحاول مجدداً.')}</p>}
      {params.notice&&<p role="status">{l('Si ce compte existe, un lien a été envoyé par e-mail.','If this account exists, a reset link has been sent.','إذا كان الحساب موجوداً، فقد أرسلنا رابطاً إلى بريدك الإلكتروني.')}</p>}
      <form action={requestPasswordReset} className="stack">
        <Field name="email" label={l('Adresse e-mail','Email','البريد الإلكتروني')} type="email" required/>
        <button className="auth-submit-btn">{l('Envoyer le lien','Send reset link','إرسال رابط الاستعادة')}</button>
      </form>
    </Card></div>
  </main>
}

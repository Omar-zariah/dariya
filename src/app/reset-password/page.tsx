import { updatePassword } from '@/actions/auth';
import { Card, Field } from '@/components/ui';
import { Locales, Wordmark } from '@/components/identity';
import { language } from '@/lib/i18n-server';
import { copy } from '@/lib/copy';

export default async function Password({searchParams}:{searchParams:Promise<{error?:string;notice?:string}>}){
  const lang=await language(), l=copy(lang);
  const params=await searchParams;
  return <main className="auth-page">
    <div className="auth-brand-wrap"><Locales lang={lang} path="/reset-password"/><Wordmark/></div>
    <div className="auth-shell"><Card>
      <h1 className="heading">{l('Nouveau mot de passe','Choose a new password','اختر كلمة مرور جديدة')}</h1>
      {params.error&&<p role="alert">{l('Vérifiez vos informations et réessayez.','Check your details and try again.','راجع بياناتك وحاول مجدداً.')}</p>}
      
      <form action={updatePassword} className="stack">
        <Field name="password" label={l('Mot de passe (8 caractères minimum)','New password (8+ characters)','كلمة المرور (ثمانية أحرف على الأقل)')} type="password" required/>
        <button className="auth-submit-btn">{l('Modifier le mot de passe','Change password','تغيير كلمة المرور')}</button>
      </form>
    </Card></div>
  </main>
}

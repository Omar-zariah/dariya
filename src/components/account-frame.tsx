import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Locales, Wordmark } from './identity';
import { copy } from '@/lib/copy';
import type { Lang } from '@/lib/i18n';

export function AccountFrame({lang,path,children}:{
  lang:Lang; path:'/login'|'/signup'|'/forgot-password'|'/reset-password'; children:React.ReactNode
}){
  const l=copy(lang);
  const recovery=path.includes('password');
  return <main className="auth-page account-page">
    <header><Wordmark/><Locales lang={lang} path={path}/></header>
    <div className="account-layout">
      <aside className="account-art">
        <div className="kicker">{l('Tanger · Maroc','Tangier · Morocco','طنجة · المغرب')}</div>
        <p>{l('Votre maison au Maroc,','Your home in Morocco,','بيتك في المغرب،')} <em>{l('même de loin.','even from afar.','قريب منك دائماً.')}</em></p>
        <div className="medina" aria-hidden="true"/>
      </aside>
      <div className="account-content">
        {children}
        <div className="account-note"><ShieldCheck size={18}/>{l('Gardez votre mot de passe et vos liens de connexion privés.','Keep your password and sign-in links private.','احتفظ بكلمة المرور وروابط الدخول لنفسك.')}</div>
        <Link className="account-back" href={recovery?'/login':'/'}><ArrowLeft size={16}/>
          {recovery?l('Retour à la connexion','Back to sign in','العودة إلى تسجيل الدخول'):l('Retour à l’accueil','Back to home','العودة إلى الرئيسية')}
        </Link>
      </div>
    </div>
  </main>
}

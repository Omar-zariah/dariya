import Link from 'next/link';
import type { Lang } from '@/lib/i18n';

export function Wordmark() {
  return <Link className="wordmark" href="/" dir="ltr" aria-label="DARIYA">
    <svg width="34" height="40" viewBox="0 0 34 40" fill="none" aria-hidden="true">
      <path d="M3 36V19Q3 9 17 3Q31 9 31 19V36H24V20Q24 14 17 11Q10 14 10 20V36Z" stroke="currentColor" strokeWidth="2.4"/>
      <path d="M17 18L19 24L24 26L19 28L17 34L15 28L10 26L15 24Z" fill="#C87955"/>
    </svg>DARIYA
  </Link>
}

export function Locales({lang,path='/'}:{lang:Lang;path?:string}) {
  return <div className="locales" dir="ltr">
    {(['fr','en','ar'] as const).map(id=><a key={id} lang={id} href={'/api/locale?lang='+id+'&next='+encodeURIComponent(path)}
      aria-label={{fr:'Français',en:'English',ar:'العربية'}[id]} aria-current={lang===id?'true':undefined}>
      {id==='ar'?'عربي':id.toUpperCase()}</a>)}
  </div>
}

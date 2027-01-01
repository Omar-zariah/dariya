'use client';

import { Menu, X } from 'lucide-react';
import { Locales } from './identity';
import { copy, labels } from '@/lib/copy';
import type { Lang } from '@/lib/i18n';

export function MobileNav({lang,links}:{lang:Lang;links:string[][]}) {
  const l=copy(lang);
  const menu=labels(lang).menu;
  const sections=[links[0],['rooms',l('Plan de visite','Room guide','دليل المعاينة')],...links.slice(1)];
  return <details className="phone-menu" onKeyDown={event=>{
    if(event.key==='Escape'){
      event.currentTarget.open=false;
      event.currentTarget.querySelector('summary')?.focus();
    }
  }}>
    <summary aria-label={menu}><Menu size={21}/><X size={21}/></summary>
    <nav aria-label={menu}>
      <Locales lang={lang}/>
      {sections.map(([id,title])=><a key={id} href={'#'+id} onClick={event=>{
        const panel=event.currentTarget.closest('details');
        if(panel) panel.open=false;
      }}>{title}</a>)}
    </nav>
  </details>;
}

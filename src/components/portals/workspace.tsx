'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LayoutDashboard, Building2, Wrench, ClipboardCheck, Key, Wallet, FolderLock, Bell, MessageCircle, UserRound, Users, UserCheck, MessageSquare, Settings, Calendar, CheckSquare, FileText, CheckCircle2, LogOut, Menu, X } from 'lucide-react';
import { Locales, Wordmark } from '../identity';
import { copy, labels } from '@/lib/copy';
import type { Lang } from '@/lib/i18n';
import { logout } from '@/actions/auth';

const routes={
  owner:[['dashboard',LayoutDashboard],['properties',Building2],['maintenance',Wrench],['inspections',ClipboardCheck],['rentals',Key],['finances',Wallet],['documents',FolderLock],['notifications',Bell],['support',MessageCircle],['settings',UserRound]],
  admin:[['dashboard',LayoutDashboard],['customers',Users],['properties',Building2],['maintenance',Wrench],['inspections',ClipboardCheck],['providers',UserCheck],['finances',Wallet],['support',MessageSquare],['settings',Settings]],
  agent:[['dashboard',LayoutDashboard],['assignments',Calendar],['inspections',ClipboardCheck],['tasks',CheckSquare],['settings',UserRound]],
  provider:[['dashboard',LayoutDashboard],['jobs',Wrench],['quotations',FileText],['history',CheckCircle2],['settings',UserRound]]
} as const;

export function Workspace({children,role,lang,name}:{children:React.ReactNode;role:keyof typeof routes;lang:Lang;name?:string|null}){
  const path=usePathname(), t=labels(lang);
  const l=copy(lang);
  const section=routes[role].find(([id])=>id===path.split('/')[2])?.[0];
  const home='/'+role+'/dashboard';
  const [open,toggle]=useState(false);
  const [ready,setReady]=useState(false);
  useEffect(()=>setReady(true),[]);
  return <div className="workspace4" onKeyDown={e=>{if(e.key==='Escape')toggle(false)}}>
    <a className="skip-home" href="#workspace-content">{l('Aller au contenu','Skip to content','انتقل إلى المحتوى')}</a>
    <aside className="rail4">
      <Wordmark/>
      <button className="toggle4" disabled={!ready} aria-controls="links4" aria-expanded={open} onClick={()=>toggle(!open)}>{open?<X/>:<Menu/>}{t.menu}</button>
      <nav id="links4" data-open={open} aria-label={t.menu}>
        {routes[role].map(([id,Icon])=>{
          const href='/'+role+'/'+id;
          return <Link key={id} href={href} onClick={()=>toggle(false)} aria-current={path===href||path.startsWith(href+'/')?'page':undefined}><Icon size={18}/>{t[id]}</Link>
        })}
        <form action={logout}><button><LogOut size={18}/>{t.signout}</button></form>
      </nav>
    </aside>
    <main className="main desk4" id="workspace-content" tabIndex={-1}>
      <header>
        <Link className="profile-link" href={'/'+role+'/settings'} aria-label={t.settings}>
          <span aria-hidden="true">{Array.from(name?.trim()||'D')[0].toLocaleUpperCase(lang)}</span>
          <div><bdi>{name||'DARIYA'}</bdi><small>{t[role]}</small></div>
        </Link>
        <Locales path={path} lang={lang}/>
      </header>
      {section&&section!=='dashboard'&&<div className="trail"><Link href={home}><LayoutDashboard size={16}/>{t.dashboard}</Link><span aria-hidden="true">/</span>{t[section]}</div>}
      {children}
    </main>
    <nav className="quick-nav" aria-label={l('Raccourcis','Shortcuts','اختصارات')}>
      {routes[role].slice(0,3).map(([id,Icon])=>
        <Link key={id} href={'/'+role+'/'+id} aria-current={section===id?'page':undefined} onClick={()=>toggle(false)}>
          <Icon size={20}/>{t[id]}
        </Link>)}
    </nav>
  </div>
}

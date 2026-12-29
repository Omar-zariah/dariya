'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { LayoutDashboard, Building2, Wrench, ClipboardCheck, Key, Wallet, FolderLock, Bell, MessageCircle, UserRound, Users, UserCheck, MessageSquare, Settings, Calendar, CheckSquare, FileText, CheckCircle2, LogOut, Menu, X } from 'lucide-react';
import { Locales, Wordmark } from '../identity';
import { labels } from '@/lib/copy';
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
  const [open,toggle]=useState(false);
  return <div className="workspace4" onKeyDown={e=>{if(e.key==='Escape')toggle(false)}}>
    <aside className="rail4">
      <Wordmark/>
      <button className="toggle4" aria-controls="links4" aria-expanded={open} onClick={()=>toggle(!open)}>{open?<X/>:<Menu/>}{t.menu}</button>
      <nav id="links4" data-open={open} aria-label={t.menu}>
        {routes[role].map(([id,Icon])=>{
          const href='/'+role+'/'+id;
          return <Link key={id} href={href} onClick={()=>toggle(false)} aria-current={path===href||path.startsWith(href+'/')?'page':undefined}><Icon size={18}/>{t[id]}</Link>
        })}
        <form action={logout}><button><LogOut size={18}/>{t.signout}</button></form>
      </nav>
    </aside>
    <main className="main desk4">
      <header><div><bdi>{name||'DARIYA'}</bdi><small>{t[role]}</small></div><Locales path={path} lang={lang}/></header>
      {children}
    </main>
  </div>
}

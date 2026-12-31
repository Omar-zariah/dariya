import Link from 'next/link';
import { ArrowRight, MapPin, Inbox, type LucideIcon } from 'lucide-react';
import type { Lang } from '@/lib/i18n';
import { copy, labels } from '@/lib/copy';

type Metric=[string,number|string,string,LucideIcon];
type Row=[string,string,string?,React.ReactNode?];
type Panel=[string,string,Row[]];

export function Overview({lang,title,action,metrics,panels,feedback,failed,warning}:{
 lang:Lang;title:string;action:[string,string];metrics:Metric[];panels:Panel[];
 feedback:{error?:string;notice?:string};failed?:boolean;warning?:string
}){
 const l=copy(lang);
 return <section className="overview4">
  <div className="intro4">
    <div><div className="kicker"><MapPin size={15}/>{labels(lang).city} · {new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'Africa/Casablanca'}).format(new Date())}</div>
    <h1>{title}</h1></div>
    <Link className="ink-button" href={action[1]}>{action[0]}<ArrowRight size={18}/></Link>
  </div>
  {(feedback.error||failed)&&<p role="alert">{l('Impossible de terminer cette opération. Réessayez.','Unable to complete this operation. Please retry.','تعذّر إتمام العملية. حاول مجدداً.')}</p>}
  {feedback.notice&&!feedback.error&&<p role="status">{l('Modifications enregistrées.','Changes saved.','تم حفظ التغييرات.')}</p>}
  {warning&&<p role="status">{warning}</p>}
  {!failed&&<>
    <div className="metrics4">{metrics.map(([label,value,href,Icon])=>
      <Link key={label} href={href}><Icon size={22}/><bdi>{value}</bdi>{label}</Link>)}</div>
    <div className="panels4">{panels.map(([label,href,rows])=>
      <article key={label} data-empty={!rows.length}><h2><Link href={href}>{label}<ArrowRight size={19}/></Link></h2>
        {rows.length?rows.slice(0,5).map(([name,info,path,control],i)=>
          <div key={i}><Link href={path||href}><bdi>{name}</bdi><small dir="auto">{info}</small></Link>{control}</div>):
          <p><Inbox size={21}/>{l('Aucun élément pour le moment.','Nothing here yet.','لا توجد عناصر حالياً.')}</p>}
        {rows.length>5&&<Link className="more-rows" href={href}>{l('Tout voir','View all','عرض الكل')} · {rows.length}</Link>}
      </article>)}</div>
  </>}
 </section>
}

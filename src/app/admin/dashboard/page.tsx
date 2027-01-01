import { ledgerTotals } from '@/lib/ledger';
import { requireRole } from '@/lib/auth';
import { language } from '@/lib/i18n-server';
import { money,dateText } from '@/lib/i18n';
import { copy,labels } from '@/lib/copy';
import { Overview } from '@/components/portals/overview';
import { Building2, Wallet, ClipboardCheck, Wrench, Calendar, FileText, Users, Clock, CheckCircle2 } from 'lucide-react';
import { approveProperty, advanceRequest } from '@/actions/data';
export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string }>;
}) {
  const { db } = await requireRole(['admin']);
  const lang = await language();

  const count={count:'exact',head:true} as const;
  const [owners,properties,providers,pending,submitted,tickets,quotes,approved,ongoing,requested,scheduled,subscriptions,totals]=await Promise.all([
    db.from('profiles').select('id',count).eq('role','owner'),
    db.from('properties').select('id',count),
    db.from('service_providers').select('id',count),
    db.from('properties').select('id,name,city').eq('status','pending_verification').order('created_at',{ascending:false}).limit(5),
    db.from('maintenance_requests').select('id,title,created_at',{count:'exact'}).eq('status','submitted').order('created_at',{ascending:false}).limit(5),
    db.from('support_tickets').select('subject,created_at',{count:'exact'}).neq('status','resolved').order('created_at',{ascending:false}).limit(5),
    db.from('maintenance_quotes').select('id',count).eq('status','pending'),
    db.from('maintenance_requests').select('id',count).eq('status','approved'),
    db.from('maintenance_requests').select('id',count).eq('status','in_progress'),
    db.from('inspections').select('id',count).eq('status','requested'),
    db.from('inspections').select('id',count).eq('status','scheduled'),
    db.from('subscriptions').select('id',count).eq('status','active'),
    ledgerTotals(db,new Date()).catch(()=>null)
  ]);
  const pendingProps=pending.data??[],requestsSubmitted=submitted.data??[],ticketsOpen=tickets.data??[];
  const l=copy(lang), t=labels(lang);
  const date=(s:string|null)=>dateText(s,lang);
  const mad=(n:number)=>money(n,lang);
  return <Overview lang={lang} feedback={await searchParams}
    failed={!totals||[owners,properties,providers,pending,submitted,tickets,quotes,approved,ongoing,requested,scheduled,subscriptions].some(x=>!!x.error)}
    title={l('Suivi des opérations','Operations overview','متابعة العمليات')} action={requestsSubmitted.length?[l('Examiner les demandes','Review requests','مراجعة الطلبات'),'/admin/maintenance']:pendingProps.length?[l('Vérifier les biens','Review properties','مراجعة العقارات'),'/admin/properties']:ticketsOpen.length?[t.support,'/admin/support']:[t.maintenance,'/admin/maintenance']}
    metrics={[
      [t.owner,owners.count??0,'/admin/customers',Users],
      [t.properties,properties.count??0,'/admin/properties',Building2],
      [t.providers,providers.count??0,'/admin/providers',Wrench],
      [l('Tickets ouverts','Open tickets','تذاكر مفتوحة'),tickets.count??0,'/admin/support',FileText]
    ]} panels={[
      [l('Nouvelles demandes','New requests','طلبات جديدة')+' · '+submitted.count,'/admin/maintenance',requestsSubmitted.map(r=>[r.title,date(r.created_at),undefined,
        <form action={advanceRequest}><input type="hidden" name="request_id" value={r.id}/><input type="hidden" name="next_status" value="reviewed"/><button>{l('Marquer comme examinée','Mark reviewed','تمت المراجعة')}</button></form>])],
      [l('Biens à vérifier','Properties to verify','عقارات للتحقق')+' · '+pendingProps.length,'/admin/properties',pendingProps.map(p=>[p.name,p.city,undefined,
        <form action={approveProperty}><input type="hidden" name="property_id" value={p.id}/><button>{l('Approuver','Approve','موافقة')}</button></form>])],
      [t.inspections,'/admin/inspections',[[l('Demandées','Requested','مطلوبة'),String(requested.count)],[l('Planifiées','Scheduled','مجدولة'),String(scheduled.count)]]],
      [t.maintenance,'/admin/maintenance',[[t.quotations,String(quotes.count)],[l('Approuvées','Approved','مقبولة'),String(approved.count)],[l('En cours','In progress','قيد التنفيذ'),String(ongoing.count)]]],
      [t.support,'/admin/support',ticketsOpen.map(x=>[x.subject,date(x.created_at)])],
      [t.finances,'/admin/finances',[[l('Loyers du mois','Rent this month','إيجارات الشهر'),mad(totals?.income??0)],[l('Dépenses du mois','Expenses this month','مصاريف الشهر'),mad(totals?.expenses??0)],[l('Abonnements actifs','Active subscriptions','اشتراكات نشطة'),String(subscriptions.count)]]]
    ]}/>
}

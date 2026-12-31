import { currentUser } from '@/lib/auth';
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
  const { db } = await currentUser();
  const lang = await language();

  const [
    ownersRes, propertiesRes, requestsRes, quotesRes,
    inspectionsRes, providersRes, ticketsRes, subscriptionsRes,
    paymentsRes, expensesRes, activityRes
  ] = await Promise.all([
    db.from('profiles').select('id, full_name, role, created_at').eq('role', 'owner'),
    db.from('properties').select('id, name, city, address, status, owner_id, created_at').order('created_at', { ascending: false }),
    db.from('maintenance_requests').select('id, title, status, priority, category, property_id, created_at, properties(name, city)').order('created_at', { ascending: false }),
    db.from('maintenance_quotes').select('id, request_id, amount, scope, status, created_at'),
    db.from('inspections').select('id, status, scheduled_for, inspection_type, property_id, properties(name, city)').order('created_at', { ascending: false }),
    db.from('service_providers').select('id, business_name, specialty, verified'),
    db.from('support_tickets').select('id, subject, status, created_at, user_id').order('created_at', { ascending: false }),
    db.from('subscriptions').select('id, status, plan_id, owner_id'),
    db.from('rent_payments').select('amount, received_on'),
    db.from('expenses').select('amount, incurred_on'),
    db.from('activity_logs').select('id, action, entity_type, created_at, property_id').order('created_at', { ascending: false }),
  ]);

  const properties = propertiesRes.data || [];
  const requests = requestsRes.data || [];
  const quotes = quotesRes.data || [];
  const inspections = inspectionsRes.data || [];
  const tickets = ticketsRes.data || [];
  const providers = providersRes.data || [];

  // Financial calculations for current month
  const todayMonth = new Date().toISOString().slice(0, 7);
  const totalIncome = (paymentsRes.data || []).filter(p => p.received_on?.startsWith(todayMonth)).reduce((s, p) => s + Number(p.amount), 0);
  const totalExpense = (expensesRes.data || []).filter(e => e.incurred_on?.startsWith(todayMonth)).reduce((s, e) => s + Number(e.amount), 0);

  // Operational Attention Queues
  const pendingProps = properties.filter(p => p.status === 'pending_verification');
  const requestsSubmitted = requests.filter(r => r.status === 'submitted');
  const quotesPending = quotes.filter(q => q.status === 'pending');
  const requestsApproved = requests.filter(r => r.status === 'approved');
  const requestsInProgress = requests.filter(r => r.status === 'in_progress');
  const inspectionsPending = inspections.filter(i => i.status === 'requested');
  const inspectionsScheduled = inspections.filter(i => i.status === 'scheduled');
  const ticketsOpen = tickets.filter(t => t.status !== 'resolved');


  const l=copy(lang), t=labels(lang);
  const date=(s:string|null)=>dateText(s,lang);
  const mad=(n:number)=>money(n,lang);
  return <Overview lang={lang} feedback={await searchParams}
    failed={[ownersRes,propertiesRes,requestsRes,quotesRes,inspectionsRes,providersRes,ticketsRes,subscriptionsRes,paymentsRes,expensesRes,activityRes].some(x=>!!x.error)}
    title={l('Suivi des opérations','Operations overview','متابعة العمليات')} action={requestsSubmitted.length?[l('Examiner les demandes','Review requests','مراجعة الطلبات'),'/admin/maintenance']:pendingProps.length?[l('Vérifier les biens','Review properties','مراجعة العقارات'),'/admin/properties']:ticketsOpen.length?[t.support,'/admin/support']:[t.maintenance,'/admin/maintenance']}
    metrics={[
      [t.owner,ownersRes.data?.length||0,'/admin/customers',Users],
      [t.properties,properties.length,'/admin/properties',Building2],
      [t.providers,providers.length,'/admin/providers',Wrench],
      [l('Tickets ouverts','Open tickets','تذاكر مفتوحة'),ticketsOpen.length,'/admin/support',FileText]
    ]} panels={[
      [l('Nouvelles demandes','New requests','طلبات جديدة')+' · '+requestsSubmitted.length,'/admin/maintenance',requestsSubmitted.map(r=>[r.title,date(r.created_at),undefined,
        <form action={advanceRequest}><input type="hidden" name="request_id" value={r.id}/><input type="hidden" name="next_status" value="reviewed"/><button>{l('Marquer comme examinée','Mark reviewed','تمت المراجعة')}</button></form>])],
      [l('Biens à vérifier','Properties to verify','عقارات للتحقق')+' · '+pendingProps.length,'/admin/properties',pendingProps.map(p=>[p.name,p.city,undefined,
        <form action={approveProperty}><input type="hidden" name="property_id" value={p.id}/><button>{l('Approuver','Approve','موافقة')}</button></form>])],
      [t.inspections,'/admin/inspections',[[l('Demandées','Requested','مطلوبة'),String(inspectionsPending.length)],[l('Planifiées','Scheduled','مجدولة'),String(inspectionsScheduled.length)]]],
      [t.maintenance,'/admin/maintenance',[[t.quotations,String(quotesPending.length)],[l('Approuvées','Approved','مقبولة'),String(requestsApproved.length)],[l('En cours','In progress','قيد التنفيذ'),String(requestsInProgress.length)]]],
      [t.support,'/admin/support',ticketsOpen.map(x=>[x.subject,date(x.created_at)])],
      [t.finances,'/admin/finances',[[l('Loyers du mois','Rent this month','إيجارات الشهر'),mad(totalIncome)],[l('Dépenses du mois','Expenses this month','مصاريف الشهر'),mad(totalExpense)],[l('Abonnements actifs','Active subscriptions','اشتراكات نشطة'),String(subscriptionsRes.data?.filter(x=>x.status==='active').length||0)]]]
    ]}/>
}

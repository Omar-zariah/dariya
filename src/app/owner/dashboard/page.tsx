import { currentUser } from '@/lib/auth';
import { language } from '@/lib/i18n-server';
import { money,dateText } from '@/lib/i18n';
import { copy,labels } from '@/lib/copy';
import { Overview } from '@/components/portals/overview';
import { Building2, Wallet, ClipboardCheck, Wrench, Calendar, FileText, Users, Clock, CheckCircle2 } from 'lucide-react';

export default async function OwnerDashboard({
  searchParams,
}: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const { db, profile } = await currentUser();
  const lang = await language();

  const [ps, ms, ins, rs, es, ns, qs] = await Promise.all([
    db.from('properties').select('id,name,city,status,occupancy,created_at').order('created_at', { ascending: false }),
    db.from('maintenance_requests').select('id,title,status,created_at,priority,property_id').order('created_at', { ascending: false }),
    db.from('inspections').select('id,status,inspection_type,scheduled_for,created_at,property_id').order('created_at', { ascending: false }),
    db.from('rent_payments').select('amount,received_on'),
    db.from('expenses').select('amount,incurred_on'),
    db.from('notifications').select('id,title,body,created_at,read_at').order('created_at', { ascending: false }),
    db.from('maintenance_quotes').select('id,amount,scope,request_id,status').eq('status', 'pending'),
  ]);

  const properties = ps.data || [];
  const requests = ms.data || [];
  const pendingQuotes = qs.data || [];
  const today = new Date().toISOString().slice(0, 7);
  const rent = (rs.data || []).filter(x => x.received_on?.startsWith(today)).reduce((s, x) => s + Number(x.amount), 0);
  const expense = (es.data || []).filter(x => x.incurred_on?.startsWith(today)).reduce((s, x) => s + Number(x.amount), 0);
  const pendingRequests = requests.filter(r => !['completed', 'closed', 'rejected'].includes(r.status)).length;
  const upcomingInspections = (ins.data || []).filter(i => i.status === 'scheduled').length;


  const l=copy(lang), t=labels(lang);
  const date=(s:string|null)=>dateText(s,lang);
  const mad=(n:number)=>money(n,lang);
  const pending=l('Devis à valider','Quotes to review','عروض للمراجعة');
  const visits=(ins.data||[]).filter(i=>i.status==='scheduled').sort((a,b)=>String(a.scheduled_for).localeCompare(String(b.scheduled_for)));
  return <Overview lang={lang} feedback={await searchParams} failed={[ps,ms,ins,rs,es,ns,qs].some(x=>!!x.error)}
    title={l('Mes biens à Tanger','My Tangier homes','عقاراتي في طنجة')} action={pendingQuotes.length?[pending,'/owner/maintenance']:visits.length?[l('Voir les visites','View visits','عرض المعاينات'),'/owner/inspections']:[properties.length?t.properties:l('Ajouter un bien','Add a property','إضافة عقار'),'/owner/properties']}
    metrics={[
      [pending,pendingQuotes.length,'/owner/maintenance',FileText],
      [l('Demandes ouvertes','Open requests','الطلبات المفتوحة'),pendingRequests,'/owner/maintenance',Wrench],
      [l('Loyers du mois','Rent this month','إيجارات الشهر'),mad(rent),'/owner/finances',Wallet],
      [l('Dépenses du mois','Expenses this month','مصاريف الشهر'),mad(expense),'/owner/finances',Building2]
    ]} panels={[
      [pending,'/owner/maintenance',pendingQuotes.map(q=>[q.scope,mad(q.amount)])],
      [t.properties,'/owner/properties',properties.map(p=>[p.name,p.city,'/owner/properties/'+p.id])],
      [t.maintenance,'/owner/maintenance',requests.map(r=>[r.title,date(r.created_at)])],
      [l('Visites prévues','Scheduled visits','المعاينات المجدولة')+' · '+upcomingInspections,'/owner/inspections',visits.map(i=>[properties.find(p=>p.id===i.property_id)?.name||t.inspections,date(i.scheduled_for)])],
      [t.notifications,'/owner/notifications',(ns.data||[]).map(n=>[n.title,date(n.created_at)])]
    ]}/>
}

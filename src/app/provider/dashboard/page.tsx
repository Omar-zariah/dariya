import { currentUser } from '@/lib/auth';
import { language } from '@/lib/i18n-server';
import { money,dateText } from '@/lib/i18n';
import { copy,labels } from '@/lib/copy';
import { Overview } from '@/components/portals/overview';
import { Building2, Wallet, ClipboardCheck, Wrench, Calendar, FileText, Users, Clock, CheckCircle2 } from 'lucide-react';

export default async function ProviderDashboard({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const { user, db, profile } = await currentUser();
  const lang = await language();

  // Find provider profile
  const { data: sp,error } = await db
    .from('service_providers')
    .select('id, business_name, specialty, verified, rating')
    .eq('profile_id', user.id)
    .maybeSingle();

  // Fetch assigned requests
  let assignedRequests: any[] = [];
  let quotes: any[] = [];

  let failed=!!error;
  if (sp) {
    const { data: assignments,error:jobsError } = await db
      .from('service_assignments')
      .select('request_id, assigned_at, maintenance_requests(id, title, description, priority, status, created_at, properties(name, address, city))')
      .eq('provider_id', sp.id)
      .order('assigned_at', { ascending: false });

    assignedRequests = (assignments ?? [])
      .map(a => a.maintenance_requests)
      .filter(Boolean);

    const { data: qData,error:quotesError } = await db
      .from('maintenance_quotes')
      .select('id, amount, scope, status, created_at, request_id')
      .eq('provider_id', sp.id)
      .order('created_at', { ascending: false });

    failed ||= !!jobsError || !!quotesError;
    quotes = qData ?? [];
  }

  const activeJobs = assignedRequests.filter(r => r.status === 'in_progress' || r.status === 'approved');
  const pendingQuotes = quotes.filter(q => q.status === 'pending');
  const acceptedQuotes = quotes.filter(q => q.status === 'approved');


  const l=copy(lang), t=labels(lang);
  const date=(s:string|null)=>dateText(s,lang);
  const mad=(n:number)=>money(n,lang);
  const pending=l('Devis en attente','Pending quotes','عروض قيد الانتظار');
  const active=l('Interventions actives','Active jobs','الأعمال الجارية');
  return <Overview lang={lang} feedback={await searchParams} failed={failed}
    warning={!sp?.verified?l('Profil non vérifié. Contactez DARIYA.','Profile unverified. Contact DARIYA.','الملف غير موثق. تواصل مع داريا.'):undefined}
    title={sp?.business_name||t.jobs} action={activeJobs.length?[active,'/provider/jobs']:pendingQuotes.length?[pending,'/provider/quotations']:[t.jobs,'/provider/jobs']}
    metrics={[
      [active,activeJobs.length,'/provider/jobs',Wrench],
      [pending,pendingQuotes.length,'/provider/quotations',Clock],
      [l('Devis acceptés','Accepted quotes','عروض مقبولة'),acceptedQuotes.length,'/provider/quotations',CheckCircle2]
    ]} panels={[
      [t.jobs,'/provider/jobs',assignedRequests.map(r=>[r.title,date(r.created_at)])],
      [pending,'/provider/quotations',pendingQuotes.map(q=>[q.scope,mad(q.amount)])],
      [active,'/provider/jobs',activeJobs.map(r=>[r.title,date(r.created_at)])],
      [t.quotations,'/provider/quotations',quotes.map(q=>[q.scope,mad(q.amount)])]
    ]}/>
}

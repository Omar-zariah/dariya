import { currentUser } from '@/lib/auth';
import { language } from '@/lib/i18n-server';
import { money,dateText } from '@/lib/i18n';
import { copy,labels } from '@/lib/copy';
import { Overview } from '@/components/portals/overview';
import { Building2, Wallet, ClipboardCheck, Wrench, Calendar, FileText, Users, Clock, CheckCircle2 } from 'lucide-react';

export default async function AgentDashboard({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const { user, db, profile } = await currentUser();
  const lang = await language();

  // Fetch inspections assigned to this agent
  const { data: myInspections,error } = await db
    .from('inspections')
    .select('id, scheduled_for, status, findings, property_id, properties(name, address, city)')
    .eq('agent_id', user.id)
    .order('scheduled_for', { ascending: true });

  const scheduled = myInspections?.filter(i => i.status === 'scheduled') ?? [];
  const completed = myInspections?.filter(i => i.status === 'completed') ?? [];
  const inProgress = myInspections?.filter(i => i.status === 'requested') ?? [];


  const l=copy(lang), t=labels(lang);
  const date=(s:string|null)=>dateText(s,lang);
  const mad=(n:number)=>money(n,lang);
  const next=l('Visites prévues','Scheduled visits','المعاينات المجدولة');
  const done=l('Visites terminées','Completed visits','المعاينات المنجزة');
  const rows=(items:typeof scheduled)=>items.map(i=>{
    const home=Array.isArray(i.properties)?i.properties[0]:i.properties;
    return [home?.name||t.inspections,[date(i.scheduled_for),home?.address].filter(Boolean).join(' · '),'/agent/inspections?selected='+i.id] as [string,string,string];
  });
  return <Overview lang={lang} feedback={await searchParams} failed={!!error}
    title={l('Mon planning terrain','My field schedule','جدول زياراتي')} action={scheduled.length?[l('Prochaine visite','Next visit','المعاينة التالية'),'/agent/inspections?selected='+scheduled[0].id]:[t.assignments,'/agent/assignments']}
    metrics={[
      [next,scheduled.length,'/agent/assignments',Calendar],
      [l('Demandées','Requested','مطلوبة'),inProgress.length,'/agent/assignments',Clock],
      [done,completed.length,'/agent/inspections',ClipboardCheck]
    ]} panels={[
      [next,'/agent/assignments',rows(scheduled)],
      [done,'/agent/inspections',rows(completed.reverse())]
    ]}/>
}

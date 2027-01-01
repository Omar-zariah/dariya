import Link from 'next/link';
import { managePlatform } from '@/actions/platform';
import type { currentUser } from '@/lib/auth';
import { copy, labels } from '@/lib/copy';
import type { Lang } from '@/lib/i18n';
import { money, dateText } from '@/lib/i18n';
import styles from './overview.module.css';

type DB = Awaited<ReturnType<typeof currentUser>>['db'];
const path='/superadmin/dashboard';

export async function Controls({db,lang,tab,page}:{db:DB;lang:Lang;tab:string;page:number}){
  const l=copy(lang);
  const t=labels(lang);
  const start=(page-1)*15;
  const empty=<p>{l('Aucun résultat','No records','لا توجد سجلات')}</p>;
  const failure=<p role="alert">{l('Chargement impossible.','Unable to load records.','تعذّر تحميل السجلات.')}</p>;
  const pager=(size:number)=><footer>
    {page>1&&<Link href={path+'?tab='+tab+'&page='+(page-1)}>← {l('Précédent','Previous','السابق')}</Link>}
    {size>15&&<Link href={path+'?tab='+tab+'&page='+(page+1)}>{l('Suivant','Next','التالي')} →</Link>}
  </footer>;
  function save(operation:string,target:string){
    return <>
      <input type="hidden" name="operation" value={operation}/>
      <input type="hidden" name="target" value={target}/>
      <label className={styles.confirm}><input type="checkbox" name="confirm" required/>
        {l('Je confirme cette modification','I confirm this change','أؤكد هذا التغيير')}</label>
      <button>{l('Enregistrer','Save changes','حفظ التغييرات')}</button>
    </>;
  }
  if(tab==='pricing'){
    const [plans,rules]=await Promise.all([
      db.from('subscription_plans').select('id,name,monthly_mad,percent_of_collected_rent,is_active').order('id').limit(3),
      db.from('platform_rules').select('fee_cap,review_threshold').single()
    ]);
    if(plans.error||rules.error)return failure;
    return <>
      <h2>{l('Tarifs publics','Public pricing','الأسعار العامة')}</h2>
      <div className={styles.grid}>{plans.data.map(p=><form key={p.id} action={managePlatform}>
        <strong>{p.name}</strong>
        <label>{p.id==='full'?l('% des loyers encaissés','% of collected rent','٪ من الإيجار المحصل'):l('MAD par mois','MAD per month','درهم شهرياً')}
          <input type="number" name="price" required min=".01" max={p.id==='full'?100:10000} step=".01" defaultValue={p.monthly_mad??p.percent_of_collected_rent}/></label>
        <label>{l('Disponibilité','Availability','التوفر')}
          <select name="active" defaultValue={String(p.is_active)}>
            <option value="true">{l('Publié','Published','منشور')}</option>
            <option value="false">{l('Retiré','Hidden','مخفي')}</option>
          </select></label>
        {save('plan',p.id)}
      </form>)}</div>
      <h2>{l('Règles financières','Financial rules','القواعد المالية')}</h2>
      <p>{l('Champ vide = aucune limite. Zéro applique la règle à tous les montants.','Leave blank for no limit. Zero applies the rule to all amounts.','اترك الحقل فارغًا لإلغاء الحد. الصفر يطبق القاعدة على جميع المبالغ.')}</p>
      <form action={managePlatform}>
        <label>{l('Plafond de coordination par devis (MAD)','Maximum coordination fee per quote (MAD)','سقف رسوم التنسيق لكل عرض (درهم)')}
          <input name="fee" type="number" min="0" max="99999999" step=".01" defaultValue={rules.data.fee_cap??''}/></label>
        <label>{l('Confirmation ou remboursement réservé au superadministrateur à partir de (MAD)','Require superadmin for confirmations and refunds from (MAD)','تأكيد الدفع والاسترداد للمشرف العام فقط ابتداء من (درهم)')}
          <input name="threshold" type="number" min="0" max="99999999" step=".01" defaultValue={rules.data.review_threshold??''}/></label>
        {save('rules','rules')}
      </form>
    </>;
  }
  if(tab==='staff'){
    const {data,error}=await db.from('profiles').select('id,full_name,role,is_suspended')
      .in('role',['agent','admin']).order('full_name').order('id').range(start,start+15);
    if(error)return failure;
    return <>
      <Link href="/admin/customers">{l('Tous les comptes, invitations et suspensions','All users, invitations and suspensions','كل الحسابات والدعوات والإيقاف')} →</Link>
      <h2>{l('Accès du personnel','Staff permissions','صلاحيات الفريق')}</h2>
      {!data.length&&empty}
      {data.slice(0,15).map(p=><details key={p.id}>
        <summary>{p.full_name} · {p.role==='admin'?t.admin:t.agent}</summary>
        <small>{p.id}</small>
        {p.is_suspended?<p>{l('Suspendu','Suspended','موقوف')}</p>:<form action={managePlatform}>
          <strong>{p.role==='agent'?l('Accorder les droits administrateur','Grant administrator access','منح صلاحيات الإدارة'):l('Limiter au rôle agent','Restrict to field agent','تقييد الصلاحيات إلى معاين')}</strong>
          <input type="hidden" name="role" value={p.role==='agent'?'admin':'agent'}/>
          {save('staff',p.id)}
        </form>}
      </details>)}
      {pager(data.length)}
    </>;
  }
  if(tab==='history'){
    const {data,error}=await db.from('platform_history').select('id,actor,subject,record_id,created_at,before_state,after_state')
      .order('created_at',{ascending:false}).order('id').range(start,start+15);
    if(error)return failure;
    return <><h2>{l('Historique des modifications','Change history','سجل التغييرات')}</h2>
      {!data.length&&empty}
      {data.slice(0,15).map(r=><details key={r.id}>
        <summary>{dateText(r.created_at,lang)} · {r.subject}</summary>
        <p>{l('Compte','Actor','الحساب')} · {r.actor??'—'}</p>
        <p>{l('Cible','Target','السجل')} · {r.record_id}</p>
        <p dir="ltr">{JSON.stringify(r.before_state)} → {JSON.stringify(r.after_state)}</p>
      </details>)}{pager(data.length)}</>;
  }
  const payments=tab==='payments';
  const records=payments
    ? await db.from('manual_payments').select('id,owner_id,property_id,amount,method,reference_code,notes,status,created_at').order('created_at',{ascending:false}).order('id').range(start,start+15)
    : await db.from('subscriptions').select('id,owner_id,property_id,plan_id,status,created_at').order('created_at',{ascending:false}).order('id').range(start,start+15);
  if(records.error)return failure;
  const rows=records.data.slice(0,15);
  const owners=rows.length?await db.from('profiles').select('id,full_name').in('id',rows.map(r=>r.owner_id)):{data:[],error:null};
  if(owners.error)return failure;
  const names=new Map(owners.data.map(r=>[r.id,r.full_name]));
  const status:Record<string,string>={
    pending:l('En attente','Pending','قيد الانتظار'),confirmed:l('Confirmé','Confirmed','مؤكد'),
    failed:l('Refusé','Rejected','مرفوض'),refunded:l('Remboursé','Refunded','مسترد'),
    active:l('Actif','Active','نشط'),proposed:l('Proposé','Proposed','مقترح'),
    cancelled:l('Résilié','Cancelled','ملغى'),expired:l('Expiré','Expired','منتهي')
  };
  return <>
    <Link href="/admin/finances">{l('Finances et nouvelles propositions','Finance and new proposals','المالية والمقترحات الجديدة')} →</Link>
    <h2>{payments?l('Règlements déclarés','Manual payments','المدفوعات المصرح بها'):l('Abonnements','Subscriptions','الاشتراكات')}</h2>
    {payments&&<p>{l('Vérifiez le relevé bancaire. Ces décisions ne transfèrent aucun fonds.','Check the bank statement first. These decisions do not transfer money.','تحقق من كشف الحساب أولاً. هذه القرارات لا تحول أموالاً.')}</p>}
    {!rows.length&&empty}
    {rows.map(r=><details key={r.id}>
      <summary>{names.get(r.owner_id)||r.owner_id} · {'amount' in r?money(r.amount,lang):r.plan_id} · {status[r.status]}</summary>
      <p>{dateText(r.created_at,lang)} · {r.id}</p>
      <p>{t.properties} · {r.property_id??'—'}</p>
      {'amount' in r?<><p>{r.method} · {r.reference_code} · {r.notes}</p>
        {['pending','confirmed'].includes(r.status)&&<form action={managePlatform}>
          <label>{l('Décision','Decision','القرار')}<select name="decision" required defaultValue="">
            <option value="" disabled>—</option>
            {r.status==='pending'?<><option value="confirmed">{l('Réception vérifiée','Receipt verified','تم التحقق من الاستلام')}</option>
            <option value="failed">{l('Refuser','Reject','رفض')}</option></>:<option value="refunded">{l('Remboursement vérifié','Refund verified','تم التحقق من الاسترداد')}</option>}
          </select></label>
          <label>{l('Référence de contrôle','Review reference','مرجع التحقق')}<input name="notes" required minLength={4} maxLength={500}/></label>
          {save('payment',r.id)}
        </form>}</>:['active','proposed'].includes(r.status)&&<form action={managePlatform}>
          <input type="hidden" name="previous" value={r.plan_id}/><input type="hidden" name="expected" value={r.status}/>
          <label>{l('Modification','Change','التغيير')}<select name="change" defaultValue="" required>
            <option value="" disabled>—</option>
            {r.status==='proposed'?['basic','care','full'].filter(id=>id!==r.plan_id).map(id=><option key={id} value={id}>{id}</option>):<option value="expired">{status.expired}</option>}
            <option value="cancelled">{l('Résilier','Cancel subscription','إلغاء الاشتراك')}</option>
          </select></label>
          {save('subscription',r.id)}
        </form>}
    </details>)}
    {pager(records.data.length)}
  </>;
}

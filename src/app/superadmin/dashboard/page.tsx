import { z } from 'zod';
import { ShieldCheck, Users, Mail, UserRoundMinus, LogOut } from 'lucide-react';
import { requireRole } from '@/lib/auth';
import { copy, labels } from '@/lib/copy';
import { language } from '@/lib/i18n-server';
import { Locales, Wordmark } from '@/components/identity';
import { logout } from '@/actions/auth';
import styles from './overview.module.css';

const count = z.number().int().nonnegative();
const overview = z.object({
  pending: count,
  roles: z.record(z.string(), z.object({total: count, suspended: count})),
});
const path = '/superadmin/dashboard';

export default async function SuperadminDashboard() {
  const { db } = await requireRole(['superadmin']);
  const lang = await language();
  const l = copy(lang);
  const t = labels(lang);
  const roles = {...t, superadmin:l('Superadministrateur','Superadmin','المشرف العام')};
  const {data,error} = await db.rpc('superadmin_overview');
  const result = overview.safeParse(data);
  const stats = !error && result.success ? result.data : null;
  const rows = (['owner','agent','provider','admin','superadmin'] as const).map(key=>({
    label: roles[key], ...(stats?.roles[key] ?? {total:0,suspended:0})
  }));
  const total = rows.reduce((sum,row)=>sum+row.total,0);
  const suspended = rows.reduce((sum,row)=>sum+row.suspended,0);
  const format = new Intl.NumberFormat(lang).format;
  const active = l('Comptes actifs','Active accounts','الحسابات النشطة');
  const paused = l('Comptes suspendus','Suspended accounts','الحسابات الموقوفة');
  return <div className={styles.shell} dir={lang==='ar'?'rtl':'ltr'}>
    <header>
      <Wordmark/>
      <Locales lang={lang} path={path}/>
      <form action={logout}><button><LogOut size={17}/>{t.signout}</button></form>
    </header>
    <main>
      <section>
        <span><ShieldCheck size={20}/>{roles.superadmin}</span>
        <h1>{l('Accès à la plateforme','Platform access','الوصول إلى المنصة')}</h1>
        <p>{l('Vue globale des comptes et invitations en lecture seule.','Read-only overview of accounts and invitations.','نظرة عامة على الحسابات والدعوات للقراءة فقط.')}</p>
      </section>
      {!stats ? <p role="alert">{l('Données indisponibles. Réessayez plus tard.','Data unavailable. Try again later.','البيانات غير متاحة. حاول لاحقًا.')}</p> : <>
        <dl>
          <div><dt><Users/>{active}</dt><dd>{format(total-suspended)}</dd></div>
          <div><dt><UserRoundMinus/>{paused}</dt><dd>{format(suspended)}</dd></div>
          <div><dt><Mail/>{l('Invitations en attente','Pending invitations','الدعوات المعلقة')}</dt><dd>{format(stats.pending)}</dd></div>
        </dl>
        <article>
          <h2>{l('Comptes par rôle','Accounts by role','الحسابات حسب الدور')}</h2>
          <table>
            <thead><tr><th>{l('Rôle','Role','الدور')}</th><th>{l('Actifs','Active','نشطة')}</th><th>{l('Suspendus','Suspended','موقوفة')}</th></tr></thead>
            <tbody>{rows.map(row=><tr key={row.label}>
              <th scope="row">{row.label}</th><td>{format(row.total-row.suspended)}</td><td>{format(row.suspended)}</td>
            </tr>)}</tbody>
          </table>
        </article>
      </>}
    </main>
  </div>;
}

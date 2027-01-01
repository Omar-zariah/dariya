import Link from 'next/link';
import { copy } from '@/lib/copy';
import { requireRole } from '@/lib/auth';
import { language } from '@/lib/i18n-server';
import { Workspace } from '@/components/portals/workspace';

export default async function Layout({children}:{children:React.ReactNode}){
  const {profile}=await requireRole(['admin']);
  const lang=await language();
  return <Workspace role="admin" name={profile.full_name} lang={lang}>
    {profile.role==='superadmin' && <Link className="btn light" href="/superadmin/dashboard">← {copy(lang)('Pilotage','Platform controls','إدارة المنصة')}</Link>}
    {children}</Workspace>
}

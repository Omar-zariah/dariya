import { requireRole } from '@/lib/auth';
import { language } from '@/lib/i18n-server';
import { Workspace } from '@/components/portals/workspace';

export default async function Layout({children}:{children:React.ReactNode}){
  const {profile}=await requireRole(['admin']);
  return <Workspace role="admin" name={profile.full_name} lang={await language()}>{children}</Workspace>
}

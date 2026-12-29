import { requireRole } from '@/lib/auth';
import { language } from '@/lib/i18n-server';
import { Workspace } from '@/components/portals/workspace';

export default async function Layout({children}:{children:React.ReactNode}){
  const {profile}=await requireRole(['provider']);
  return <Workspace role="provider" name={profile.full_name} lang={await language()}>{children}</Workspace>
}

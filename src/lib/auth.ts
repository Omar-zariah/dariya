import { redirect } from 'next/navigation';
import { configured, supabaseServer } from '@/lib/supabase/server';

export type Role = 'owner' | 'admin' | 'agent' | 'provider' | 'superadmin';

export interface AuthProfile {
  id: string;
  full_name: string;
  role: Role;
  language: string;
  country: string | null;
  phone: string | null;
  is_suspended?: boolean;
}

/** Canonical home URL for each role */
export function roleHome(role: Role | string): string {
  switch (role) {
    case 'superadmin': return '/superadmin/dashboard';
    case 'admin': return '/admin/dashboard';
    case 'agent': return '/agent/dashboard';
    case 'provider': return '/provider/dashboard';
    default: return '/owner/dashboard';
  }
}

/**
 * Strictly resolves the current authenticated Supabase user and database profile.
 * Never infers roles from cookies, browser state, or user_metadata.
 */
export async function currentUser() {
  if (!configured()) {
    redirect('/login?error=' + encodeURIComponent('Service d\'authentification non configuré.'));
  }

  const db = await supabaseServer();
  let user: any = null;

  try {
    const { data, error } = await db.auth.getUser();
    if (!error) user = data?.user;
  } catch {
    user = null;
  }

  if (!user) {
    redirect('/login');
  }

  // Resolve authoritative profile from Postgres (RLS ensures user reads own row)
  const { data: existingProfile, error: profileErr } = await db
    .from('profiles')
    .select('id, full_name, role, language, country, phone, is_suspended')
    .eq('id', user.id)
    .maybeSingle();

  let profile = existingProfile;

  // If auth.users trigger didn't create a profile yet, create a safe 'owner' profile ONLY
  if (!profile && !profileErr) {
    const meta = user.user_metadata || {};
    const lang = ['fr', 'en', 'ar'].includes(meta.language) ? meta.language : 'fr';
    const { data: created } = await db
      .from('profiles')
      .upsert({
        id: user.id,
        full_name: typeof meta.full_name === 'string' && meta.full_name.trim()
          ? meta.full_name.trim().slice(0, 100)
          : (user.email?.split('@')[0] || 'Propriétaire'),
        phone: typeof meta.phone === 'string' ? meta.phone.slice(0, 40) : null,
        country: typeof meta.country === 'string' ? meta.country.slice(0, 80) : null,
        language: lang,
        role: 'owner', // NEVER trust user_metadata.role
      })
      .select('id, full_name, role, language, country, phone, is_suspended')
      .maybeSingle();
    if (created) profile = created;
  }

  if (!profile) {
    redirect('/login?error=' + encodeURIComponent('Impossible de charger votre profil. Veuillez vous reconnecter.'));
  }

  if (profile.is_suspended) {
    redirect('/login?error=' + encodeURIComponent('Votre compte est suspendu. Veuillez contacter le support DARIYA.'));
  }

  return {
    db,
    user,
    profile: profile as AuthProfile,
  };
}

export async function requireRole(roles: Role[]) {
  const ctx = await currentUser();
  if (!roles.includes(ctx.profile.role) && !(ctx.profile.role === "superadmin" && roles.includes("admin"))) {
    redirect(roleHome(ctx.profile.role) + '?error=' + encodeURIComponent('Accès non autorisé à cette section.'));
  }
  return ctx;
}

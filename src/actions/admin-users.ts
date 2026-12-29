'use server';

import crypto from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireRole, roleHome } from '@/lib/auth';
import { recordActivity, notifyAdmins } from '@/lib/activity';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { supabaseServer, configured } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';

const get = (fd: FormData, key: string) => String(fd.get(key) || '').trim();
const uid = z.string().uuid();

function sha256(val: string): string {
  return crypto.createHash('sha256').update(val).digest('hex');
}

function fail(where: string, error: string): never {
  redirect(where + (where.includes('?') ? '&' : '?') + 'error=' + encodeURIComponent(error.slice(0, 180)));
}

/** Admin-only: issue a single-use, 72h-expiring role invitation for agent, provider, or admin */
export async function createInvitation(fd: FormData) {
  const { db, profile } = await requireRole(['admin']);

  const parsed = z.object({
    email: z.string().email('Adresse e-mail invalide.'),
    role: z.enum(['agent', 'provider', 'admin']),
    business_name: z.string().max(120).optional().default(''),
    specialty: z.string().max(120).optional().default(''),
    contact_phone: z.string().max(40).optional().default(''),
  }).safeParse({
    email: get(fd, 'email').toLowerCase(),
    role: get(fd, 'role'),
    business_name: get(fd, 'business_name'),
    specialty: get(fd, 'specialty'),
    contact_phone: get(fd, 'contact_phone'),
  });

  if (!parsed.success) {
    fail('/admin/customers', parsed.error.issues[0]?.message || 'Paramètres d\'invitation invalides.');
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString();

  const { error } = await db.from('user_invitations').insert({
    email: parsed.data.email,
    role: parsed.data.role,
    token_hash: tokenHash,
    invited_by: profile.id,
    business_name: parsed.data.business_name || null,
    specialty: parsed.data.specialty || null,
    contact_phone: parsed.data.contact_phone || null,
    expires_at: expiresAt,
  });

  if (error) fail('/admin/customers', error.message);

  await recordActivity({
    actorId: profile.id,
    action: 'user_invitation_created',
    entityType: 'user_invitations',
    details: { email: parsed.data.email, role: parsed.data.role, expires_at: expiresAt },
  });

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const inviteUrl = `${siteUrl}/invite?token=${rawToken}`;

  revalidatePath('/admin/customers');
  redirect('/admin/customers?notice=' + encodeURIComponent(`Invitation créée (valide 72h). Lien à transmettre : ${inviteUrl}`));
}

/** Public: accept an admin-issued single-use invitation token */
export async function acceptInvitation(fd: FormData) {
  if (!configured()) fail('/invite', 'Service d\'authentification non configuré.');

  const token = get(fd, 'token');
  const full_name = get(fd, 'full_name');
  const password = get(fd, 'password');
  const phone = get(fd, 'phone');

  if (!token || token.length < 32) fail('/login', 'Jeton d\'invitation invalide.');
  if (full_name.length < 2 || password.length < 8) {
    fail(`/invite?token=${encodeURIComponent(token)}`, 'Nom (min. 2 car.) et mot de passe (min. 8 car.) requis.');
  }

  const rl = checkRateLimit(`invite:${token.slice(0, 12)}`, 5, 10 * 60 * 1000);
  if (!rl.allowed) {
    fail(`/invite?token=${encodeURIComponent(token)}`, `Trop de tentatives. Réessayez dans ${rl.retryAfterSec}s.`);
  }

  const admin = supabaseAdmin();
  if (!admin) {
    fail(`/invite?token=${encodeURIComponent(token)}`, 'Configuration serveur incomplète (SUPABASE_SECRET_KEY requis).');
  }

  const tokenHash = sha256(token);
  const { data: inv, error: invErr } = await admin
    .from('user_invitations')
    .select('*')
    .eq('token_hash', tokenHash)
    .is('accepted_at', null)
    .gt('expires_at', new Date().toISOString())
    .maybeSingle();

  if (invErr || !inv) {
    fail('/login', 'Invitation invalide, expirée ou déjà utilisée.');
  }

  // Create Auth user (email confirmed because admin explicitly invited this email)
  const { data: createdUser, error: createErr } = await admin.auth.admin.createUser({
    email: inv.email,
    password,
    email_confirm: true,
    user_metadata: { full_name, phone },
  });

  if (createErr || !createdUser?.user) {
    fail(`/invite?token=${encodeURIComponent(token)}`, createErr?.message || 'Impossible de créer le compte (e-mail peut-être déjà utilisé).');
  }

  const newUserId = createdUser.user.id;

  // Assign role from verified invitation record ONLY
  await admin
    .from('profiles')
    .upsert({
      id: newUserId,
      full_name,
      phone: phone || inv.contact_phone || null,
      country: 'Maroc',
      language: 'fr',
      role: inv.role,
    });

  // If provider invitation, create linked service_providers row
  if (inv.role === 'provider') {
    await admin.from('service_providers').insert({
      profile_id: newUserId,
      business_name: inv.business_name || full_name,
      specialty: inv.specialty || 'Maintenance générale',
      contact_phone: phone || inv.contact_phone || null,
      verified: false, // Operational verification still required
    });
  }

  // Mark invitation single-use consumed
  await admin
    .from('user_invitations')
    .update({ accepted_at: new Date().toISOString(), accepted_by: newUserId })
    .eq('id', inv.id);

  await recordActivity({
    actorId: newUserId,
    action: 'user_invitation_accepted',
    entityType: 'user_invitations',
    entityId: inv.id,
    details: { role: inv.role, email: inv.email },
  });

  // Sign in the newly created user
  const db = await supabaseServer();
  await db.auth.signInWithPassword({ email: inv.email, password });

  redirect(roleHome(inv.role) + '?notice=' + encodeURIComponent('Compte activé via invitation administrateur.'));
}

/** Admin-only: suspend or reactivate a user account */
export async function toggleUserSuspension(fd: FormData) {
  const { db, profile } = await requireRole(['admin']);
  const targetUserId = get(fd, 'user_id');
  const suspend = get(fd, 'suspend') === 'true';
  const reason = get(fd, 'reason');

  if (!uid.safeParse(targetUserId).success) fail('/admin/customers', 'Identifiant utilisateur invalide.');
  if (targetUserId === profile.id) fail('/admin/customers', 'Vous ne pouvez pas suspendre votre propre compte.');

  const admin = supabaseAdmin();
  const client = admin || db;

  const { error } = await client
    .from('profiles')
    .update({
      is_suspended: suspend,
      suspended_at: suspend ? new Date().toISOString() : null,
      suspension_reason: suspend ? (reason || 'Suspendu par un administrateur') : null,
    })
    .eq('id', targetUserId);

  if (error) fail('/admin/customers', error.message);

  await recordActivity({
    actorId: profile.id,
    action: suspend ? 'user_suspended' : 'user_reactivated',
    entityType: 'profiles',
    entityId: targetUserId,
    details: { reason: reason || null },
  });

  revalidatePath('/admin/customers');
  redirect('/admin/customers?notice=' + encodeURIComponent(suspend ? 'Compte suspendu.' : 'Compte réactivé.'));
}

/** Public: store contact inquiry in Postgres via validated server action */
export async function submitContactInquiry(fd: FormData) {
  const parsed = z.object({
    full_name: z.string().min(2, 'Nom requis (min. 2 car.).').max(120),
    email: z.string().email('Adresse e-mail invalide.'),
    phone: z.string().max(40).optional().default(''),
    city: z.string().min(2).max(80).default('Tangier'),
    service_interest: z.string().min(2).max(100),
    message: z.string().min(10, 'Message trop court (min. 10 car.).').max(2000),
    consent_accepted: z.literal('on', { error: 'Veuillez accepter le traitement de votre demande.' }),
  }).safeParse({
    full_name: get(fd, 'full_name'),
    email: get(fd, 'email').toLowerCase(),
    phone: get(fd, 'phone'),
    city: get(fd, 'city') || 'Tangier',
    service_interest: get(fd, 'service_interest'),
    message: get(fd, 'message'),
    consent_accepted: get(fd, 'consent_accepted'),
  });

  if (!parsed.success) {
    redirect('/?contact_error=' + encodeURIComponent(parsed.error.issues[0]?.message || 'Vérifiez le formulaire.') + '#contact');
  }

  const rl = checkRateLimit(`inquiry:${parsed.data.email}`, 3, 15 * 60 * 1000);
  if (!rl.allowed) {
    redirect('/?contact_error=' + encodeURIComponent(`Trop de demandes. Réessayez dans ${rl.retryAfterSec}s.`) + '#contact');
  }

  const admin = supabaseAdmin();
  if (!admin) {
    redirect('/?contact_error=' + encodeURIComponent('Service de contact temporairement indisponible.') + '#contact');
  }

  const { error } = await admin.from('contact_inquiries').insert({
    full_name: parsed.data.full_name,
    email: parsed.data.email,
    phone: parsed.data.phone || null,
    city: parsed.data.city,
    service_interest: parsed.data.service_interest,
    message: parsed.data.message,
    consent_accepted: true,
    status: 'new',
  });

  if (error) {
    redirect('/?contact_error=' + encodeURIComponent('Impossible d\'enregistrer votre demande. Veuillez réessayer.') + '#contact');
  }

  await notifyAdmins(
    'Nouvelle demande de contact (Accueil)',
    `${parsed.data.full_name} (${parsed.data.city}) — ${parsed.data.service_interest}`
  );

  revalidatePath('/admin/support');
  redirect('/?contact_notice=' + encodeURIComponent('Votre demande a bien été enregistrée. Un conseiller DARIYA vous contactera prochainement.') + '#contact');
}

/** Admin-only: manage contact inquiries */
export async function updateInquiryStatus(fd: FormData) {
  const { db, profile } = await requireRole(['admin']);
  const id = get(fd, 'inquiry_id');
  const status = get(fd, 'status');
  const admin_notes = get(fd, 'admin_notes');

  if (!uid.safeParse(id).success || !['new', 'contacted', 'qualified', 'closed'].includes(status)) {
    fail('/admin/support', 'Statut de demande invalide.');
  }

  const { error } = await db
    .from('contact_inquiries')
    .update({
      status,
      assigned_to: profile.id,
      admin_notes: admin_notes || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id);

  if (error) fail('/admin/support', error.message);

  revalidatePath('/admin/support');
  redirect('/admin/support?notice=' + encodeURIComponent('Demande de contact mise à jour.'));
}

'use server';

import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { supabaseServer, configured } from '@/lib/supabase/server';
import { currentUser, roleHome } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { z } from 'zod';

const get = (data: FormData, key: string) => String(data.get(key) || '').trim();
const authError = (message: string) => '/login?error=' + encodeURIComponent(message.slice(0, 180));

export async function login(data: FormData) {
  if (!configured()) {
    redirect(authError('Service d\'authentification Supabase non configuré.'));
  }

  const valid = z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }).safeParse({
    email: get(data, 'email'),
    password: get(data, 'password'),
  });

  if (!valid.success) {
    redirect(authError('Veuillez saisir une adresse e-mail valide et votre mot de passe.'));
  }

  const { email, password } = valid.data;
  const normEmail = email.toLowerCase();

  const rl = checkRateLimit(`login:${normEmail}`, 8, 5 * 60 * 1000);
  if (!rl.allowed) {
    redirect(authError(`Trop de tentatives. Réessayez dans ${rl.retryAfterSec} secondes.`));
  }

  let targetHome = '/owner/dashboard';

  try {
    const db = await supabaseServer();
    const { data: authData, error } = await db.auth.signInWithPassword({
      email: normEmail,
      password,
    });

    if (error || !authData?.user) {
      redirect(authError('Adresse e-mail ou mot de passe incorrect, ou e-mail non confirmé.'));
    }

    // Clear any legacy dev cookie
    const jar = await cookies();
    if (jar.has('dariya_dev_session')) {
      jar.delete('dariya_dev_session');
    }

    const { data: profile } = await db
      .from('profiles')
      .select('role, is_suspended')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (profile?.is_suspended) {
      await db.auth.signOut();
      redirect(authError('Votre compte est suspendu. Veuillez contacter le support DARIYA.'));
    }

    targetHome = roleHome(profile?.role ?? 'owner');
  } catch (err: any) {
    // Re-throw Next.js redirect errors
    if (err?.digest?.startsWith('NEXT_REDIRECT')) throw err;
    redirect(authError('Impossible de joindre le service d\'authentification. Veuillez réessayer.'));
  }

  redirect(targetHome);
}

export async function signup(data: FormData) {
  if (!configured()) {
    redirect('/signup?error=' + encodeURIComponent('Service d\'authentification Supabase non configuré.'));
  }

  const schema = z.object({
    full_name: z.string().min(2, 'Le nom complet doit comporter au moins 2 caractères.').max(100),
    email: z.string().email('Adresse e-mail invalide.'),
    password: z.string().min(8, 'Le mot de passe doit comporter au moins 8 caractères.').max(128),
    phone: z.string().max(40).optional().default(''),
    country: z.string().min(2, 'Veuillez préciser votre pays de résidence.').max(80),
    language: z.enum(['fr', 'en', 'ar']).default('fr'),
  });

  const parsed = schema.safeParse({
    full_name: get(data, 'full_name'),
    email: get(data, 'email'),
    password: get(data, 'password'),
    phone: get(data, 'phone'),
    country: get(data, 'country'),
    language: get(data, 'language') || 'fr',
  });

  if (!parsed.success) {
    const err = parsed.error.issues[0]?.message || 'Vérifiez les champs obligatoires (mot de passe 8+ car.).';
    redirect('/signup?error=' + encodeURIComponent(err));
  }

  const { email, password, full_name, phone, country, language } = parsed.data;
  const normEmail = email.toLowerCase();

  const rl = checkRateLimit(`signup:${normEmail}`, 5, 10 * 60 * 1000);
  if (!rl.allowed) {
    redirect('/signup?error=' + encodeURIComponent(`Trop de tentatives. Réessayez dans ${rl.retryAfterSec} secondes.`));
  }

  let hasSession = false;
  try {
    const db = await supabaseServer();
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
    const { data: signUpData, error } = await db.auth.signUp({
      email: normEmail,
      password,
      options: {
        // NEVER include role in user_metadata; DB trigger forces 'owner'
        data: { full_name, phone, country, language },
        emailRedirectTo: `${siteUrl}/auth/callback`,
      },
    });

    if (error) {
      redirect('/signup?error=' + encodeURIComponent(error.message));
    }

    hasSession = Boolean(signUpData?.session);
  } catch (err: any) {
    if (err?.digest?.startsWith('NEXT_REDIRECT')) throw err;
    redirect('/signup?error=' + encodeURIComponent('Erreur lors de la création du compte. Veuillez réessayer.'));
  }

  if (hasSession) {
    redirect('/owner/dashboard?notice=' + encodeURIComponent('Bienvenue sur DARIYA ! Votre espace propriétaire est prêt.'));
  }

  redirect('/login?notice=' + encodeURIComponent('Compte créé ! Veuillez vérifier votre boîte e-mail et cliquer sur le lien de confirmation avant de vous connecter.'));
}

export async function logout() {
  try {
    const jar = await cookies();
    if (jar.has('dariya_dev_session')) {
      jar.delete('dariya_dev_session');
    }
    if (configured()) {
      const db = await supabaseServer();
      await db.auth.signOut();
    }
  } catch {
    // Ignore sign-out network errors
  }
  redirect('/');
}

export async function requestPasswordReset(data: FormData) {
  if (!configured()) {
    redirect('/forgot-password?error=' + encodeURIComponent('Service d\'authentification non configuré.'));
  }

  const email = get(data, 'email').toLowerCase();
  if (!z.string().email().safeParse(email).success) {
    redirect('/forgot-password?error=' + encodeURIComponent('Adresse e-mail invalide.'));
  }

  const rl = checkRateLimit(`reset:${email}`, 4, 15 * 60 * 1000);
  if (!rl.allowed) {
    redirect('/forgot-password?error=' + encodeURIComponent(`Trop de demandes. Réessayez dans ${rl.retryAfterSec} secondes.`));
  }

  try {
    const db = await supabaseServer();
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
    await db.auth.resetPasswordForEmail(email, {
      redirectTo: `${siteUrl}/auth/callback?next=/reset-password`,
    });
  } catch {
    // Do not leak whether email exists
  }

  redirect('/forgot-password?notice=' + encodeURIComponent('Si ce compte existe, un e-mail de réinitialisation a été envoyé.'));
}

export async function updatePassword(data: FormData) {
  if (!configured()) {
    redirect('/reset-password?error=' + encodeURIComponent('Service d\'authentification non configuré.'));
  }

  const password = get(data, 'password');
  if (password.length < 8) {
    redirect('/reset-password?error=' + encodeURIComponent('Le mot de passe doit comporter au moins 8 caractères.'));
  }

  try {
    const db = await supabaseServer();
    const { data: { user } } = await db.auth.getUser();
    if (!user) {
      redirect('/login?error=' + encodeURIComponent('Session expirée. Veuillez redemander un lien de réinitialisation.'));
    }

    const { error } = await db.auth.updateUser({ password });
    if (error) {
      redirect('/reset-password?error=' + encodeURIComponent(error.message));
    }

    const { data: prof } = await db.from('profiles').select('role').eq('id', user.id).maybeSingle();
    redirect(roleHome(prof?.role ?? 'owner') + '?notice=' + encodeURIComponent('Mot de passe mis à jour avec succès.'));
  } catch (err: any) {
    if (err?.digest?.startsWith('NEXT_REDIRECT')) throw err;
    redirect('/reset-password?error=' + encodeURIComponent('Erreur lors de la mise à jour du mot de passe.'));
  }
}

export async function updateProfile(data: FormData) {
  const { db, user, profile } = await currentUser();
  const parsed = z.object({
    full_name: z.string().min(2).max(100),
    phone: z.string().max(40),
    country: z.string().max(80),
  }).safeParse({
    full_name: get(data, 'full_name'),
    phone: get(data, 'phone'),
    country: get(data, 'country'),
  });

  const settingsPath = roleHome(profile.role).replace('/dashboard', '/settings');
  if (!parsed.success) {
    redirect(settingsPath + '?error=' + encodeURIComponent('Veuillez vérifier les champs saisis.'));
  }

  const { error } = await db.from('profiles').update(parsed.data).eq('id', user.id);
  if (error) {
    redirect(settingsPath + '?error=' + encodeURIComponent(error.message));
  }

  redirect(settingsPath + '?notice=' + encodeURIComponent('Profil mis à jour avec succès.'));
}

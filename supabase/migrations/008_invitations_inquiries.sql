-- Migration 008 — Role Invitations (Admin-Only) & Public Contact Inquiries
-- Forward-only migration. Safe to run in Supabase SQL Editor after 007.

-- 1. Admin-issued single-use expiring role invitations (agent / provider / admin)
create table if not exists public.user_invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role text not null check (role in ('agent', 'provider', 'admin')),
  token_hash text not null unique,
  invited_by uuid not null references public.profiles(id),
  business_name text,
  specialty text,
  contact_phone text,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

alter table public.user_invitations enable row level security;

drop policy if exists invitations_admin_all on public.user_invitations;
create policy invitations_admin_all on public.user_invitations
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists idx_user_invitations_email on public.user_invitations(lower(email));
create index if not exists idx_user_invitations_expires on public.user_invitations(expires_at);

-- 2. Public Contact Inquiries (Admin-only read/manage; inserted via validated server action)
create table if not exists public.contact_inquiries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text,
  city text not null default 'Tangier',
  service_interest text not null,
  message text not null,
  consent_accepted boolean not null default false,
  status text not null default 'new' check (status in ('new', 'contacted', 'qualified', 'closed')),
  assigned_to uuid references public.profiles(id),
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.contact_inquiries enable row level security;

drop policy if exists inquiries_admin_all on public.contact_inquiries;
create policy inquiries_admin_all on public.contact_inquiries
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create index if not exists idx_contact_inquiries_status on public.contact_inquiries(status, created_at desc);

grant select, insert, update on public.user_invitations to authenticated;
grant select, insert, update on public.contact_inquiries to authenticated;

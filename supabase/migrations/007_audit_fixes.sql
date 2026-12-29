-- Migration 007 — Phase 1 Audit Fixes (Schema alignment, RLS & Scoped RPCs)
-- Forward-only migration. Safe to run in Supabase SQL Editor after 001..006.

-- 1. inspection_media: add created_at without fabricating historical timestamps
alter table public.inspection_media
  add column if not exists created_at timestamptz;

alter table public.inspection_media
  alter column created_at set default now();

-- 2. profiles: account suspension support (admin-controlled, never self-editable)
alter table public.profiles
  add column if not exists is_suspended boolean not null default false,
  add column if not exists suspended_at timestamptz,
  add column if not exists suspension_reason text;

-- 3. notifications: allow authenticated users to mark ONLY their own notifications as read
revoke update on public.notifications from authenticated;
grant update (read_at) on public.notifications to authenticated;

drop policy if exists notifications_update_own on public.notifications;
create policy notifications_update_own on public.notifications
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 4. Scoped RPC for owner property care / emergency settings (never modifies owner_id, status, or assigned_agent_id)
create or replace function public.update_owner_property_details(
  pid uuid,
  p_emergency_authorized boolean,
  p_emergency_limit_mad numeric,
  p_co_owner_names text,
  p_representative_contact text,
  p_access_authorization_notes text
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  rec public.properties%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into rec from public.properties where id = pid for update;
  if not found then
    raise exception 'Property not found';
  end if;

  if not (public.is_admin() or rec.owner_id = auth.uid()) then
    raise exception 'Access denied';
  end if;

  if p_emergency_limit_mad is null or p_emergency_limit_mad < 0 or p_emergency_limit_mad > 50000 then
    raise exception 'Emergency spending limit must be between 0 and 50000 MAD';
  end if;

  update public.properties
  set
    emergency_authorized = coalesce(p_emergency_authorized, false),
    emergency_limit_mad = case when coalesce(p_emergency_authorized, false) then p_emergency_limit_mad else 0 end,
    co_owner_names = nullif(left(trim(coalesce(p_co_owner_names, '')), 300), ''),
    representative_contact = nullif(left(trim(coalesce(p_representative_contact, '')), 300), ''),
    access_authorization_notes = nullif(left(trim(coalesce(p_access_authorization_notes, '')), 1000), '')
  where id = pid;

  insert into public.activity_logs (actor_id, property_id, action, entity_type, entity_id, details)
  values (
    auth.uid(),
    pid,
    'property_authorization_updated',
    'properties',
    pid,
    jsonb_build_object(
      'previous_emergency_authorized', rec.emergency_authorized,
      'previous_emergency_limit_mad', rec.emergency_limit_mad,
      'new_emergency_authorized', coalesce(p_emergency_authorized, false),
      'new_emergency_limit_mad', case when coalesce(p_emergency_authorized, false) then p_emergency_limit_mad else 0 end
    )
  );
end;
$$;

revoke all on function public.update_owner_property_details(uuid, boolean, numeric, text, text, text) from public, anon;
grant execute on function public.update_owner_property_details(uuid, boolean, numeric, text, text, text) to authenticated;

-- 5. Scoped RPC for assigned field agent to report an anomaly from an authorized inspection
create or replace function public.create_maintenance_from_inspection(
  iid uuid,
  p_area text,
  p_condition text,
  p_notes text
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  ins public.inspections%rowtype;
  v_role text;
  v_category text;
  v_priority text;
  v_title text;
  v_desc text;
  v_request_id uuid := gen_random_uuid();
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select role into v_role from public.profiles where id = auth.uid() and is_suspended = false;
  if v_role not in ('admin', 'agent') then
    raise exception 'Only active agents or admins may report inspection anomalies';
  end if;

  select * into ins from public.inspections where id = iid for update;
  if not found then
    raise exception 'Inspection not found';
  end if;

  if v_role = 'agent' and ins.agent_id <> auth.uid() then
    raise exception 'Inspection is not assigned to this agent';
  end if;

  if ins.status not in ('requested', 'scheduled') then
    raise exception 'Cannot report anomaly on closed or cancelled inspection';
  end if;

  if p_area not in ('entrance','living_room','kitchen','bathroom','bedrooms','windows','doors','electricity','plumbing','general') then
    raise exception 'Invalid inspection area';
  end if;

  if p_condition not in ('attention', 'critical') then
    raise exception 'Anomalies require attention or critical condition';
  end if;

  -- Prevent duplicate anomaly submissions for the same inspection + area
  if exists (
    select 1 from public.activity_logs
    where entity_type = 'maintenance_requests'
      and action = 'maintenance_from_inspection'
      and details->>'inspection_id' = iid::text
      and details->>'area' = p_area
  ) then
    raise exception 'An anomaly for this area has already been reported for this inspection';
  end if;

  v_category := case p_area
    when 'plumbing' then 'plumbing'
    when 'kitchen' then 'plumbing'
    when 'bathroom' then 'plumbing'
    when 'electricity' then 'electrical'
    when 'doors' then 'locks'
    when 'windows' then 'locks'
    when 'general' then 'painting'
    else 'other'
  end;

  v_priority := case when p_condition = 'critical' then 'urgent' else 'normal' end;
  v_title := 'Anomalie inspection : ' || replace(p_area, '_', ' ');
  v_desc := 'Signalé lors de la visite technique #' || left(iid::text, 8)
    || E'\nZone : ' || p_area
    || E'\nConstat : ' || p_condition
    || E'\nObservations : ' || coalesce(nullif(left(trim(p_notes), 1500), ''), 'Intervention recommandée par l''inspecteur.');

  insert into public.maintenance_requests (id, property_id, created_by, category, priority, title, description, status)
  values (v_request_id, ins.property_id, auth.uid(), v_category, v_priority, v_title, v_desc, 'submitted');

  insert into public.activity_logs (actor_id, property_id, action, entity_type, entity_id, details)
  values (
    auth.uid(),
    ins.property_id,
    'maintenance_from_inspection',
    'maintenance_requests',
    v_request_id,
    jsonb_build_object('inspection_id', iid, 'area', p_area, 'condition', p_condition)
  );

  return v_request_id;
end;
$$;

revoke all on function public.create_maintenance_from_inspection(uuid, text, text, text) from public, anon;
grant execute on function public.create_maintenance_from_inspection(uuid, text, text, text) to authenticated;

-- 6. Protect verified legal documents from ordinary deletion by owners
drop policy if exists documents_delete on public.documents;
create policy documents_delete on public.documents
  for delete to authenticated
  using (
    public.is_admin()
    or (
      public.owns_property(property_id)
      and not (is_title_deed = true and verification_status = 'verified')
    )
  );

-- Harden both new and previously migrated projects.
drop policy providers_read on public.service_providers;
create policy providers_read on public.service_providers for select to authenticated using(
 public.is_admin() or profile_id=auth.uid() or exists(
 select 1 from public.service_assignments sa join public.maintenance_requests mr on mr.id=sa.request_id
 where sa.provider_id=service_providers.id and public.owns_property(mr.property_id)));

drop policy quotes_provider_write on public.maintenance_quotes;
create policy quotes_provider_write on public.maintenance_quotes for insert to authenticated with check(
 status='pending' and public.assigned_provider(request_id) and exists(
 select 1 from public.service_assignments sa join public.service_providers sp on sa.provider_id=sp.id
 where sa.request_id=maintenance_quotes.request_id and sa.provider_id=maintenance_quotes.provider_id
 and sp.profile_id=auth.uid() and sp.verified));

-- Restrictive policies intersect with each existing permissive policy.
do $$
declare t text;
begin
 foreach t in array array['properties','property_images','tenants','rental_contracts','rent_payments',
 'expenses','maintenance_requests','service_providers','service_assignments','maintenance_quotes',
 'inspections','inspection_checklists','inspection_media','documents','subscription_plans','subscriptions',
 'notifications','support_tickets','activity_logs','utility_bills','manual_payments','user_invitations','contact_inquiries']
 loop
   execute format('revoke truncate, references, trigger on public.%I from public,anon,authenticated',t);
   execute format('create policy require_active on public.%I as restrictive for all to authenticated
    using ((select public.active_profile())) with check ((select public.active_profile()))',t);
 end loop;
end $$;
revoke truncate, references, trigger on public.profiles from public,anon,authenticated;

-- Declarations cannot confer verification or create a staff assignment.
create policy property_intake on public.properties as restrictive for insert to authenticated
 with check (public.is_admin() or (
   exists(select 1 from public.profiles where id=auth.uid() and role='owner')
   and verification_status='pending' and verification_notes is null and rejection_reason is null));
create policy inspection_intake on public.inspections as restrictive for insert to authenticated
 with check (public.is_admin() or (agent_id is null and findings is null
   and completed_at is null and scheduled_for is null));
create policy document_intake on public.documents as restrictive for insert to authenticated
 with check (public.is_admin() or (
   verified_at is null and verification_note is null
   and is_title_deed=(category='ownership')
   and verification_status=case when is_title_deed then 'pending_review' else 'unverified' end
   and split_part(storage_path,'/',1)=auth.uid()::text
   and split_part(storage_path,'/',2)=property_id::text));
create policy documents_admin_review on public.documents for update to authenticated
 using (public.is_admin()) with check (public.is_admin());
create policy retain_verified_deeds on storage.objects as restrictive for delete to authenticated
 using (bucket_id<>'property-files' or public.is_admin() or not exists(
   select 1 from public.documents d where d.storage_path=objects.name and d.is_title_deed
     and d.verification_status='verified'));
create policy dariya_active_storage on storage.objects as restrictive for all to authenticated
 using (bucket_id not in ('property-files','inspection-evidence') or (select public.active_profile()))
 with check (bucket_id not in ('property-files','inspection-evidence') or (select public.active_profile()));
create policy active_profile_edit on public.profiles as restrictive for update to authenticated
 using ((select public.active_profile())) with check ((select public.active_profile()));

create trigger audit_payment after insert on public.manual_payments
  for each row execute function public.audit_property_events();

-- SECURITY DEFINER workflows must explicitly enforce active sessions as they bypass RLS.

create or replace function public.decide_maintenance_quote(qid uuid, decision text) returns void
language plpgsql security definer set search_path = '' as $$
declare rid uuid; pid uuid;
begin
  if not public.active_profile() then raise insufficient_privilege; end if;
 if decision not in ('approved','rejected') then raise exception 'Invalid decision'; end if;
 select q.request_id,r.property_id into rid,pid from public.maintenance_quotes q
 join public.maintenance_requests r on r.id=q.request_id where q.id=qid and q.status='pending' for update of q;
 if rid is null then raise exception 'Quotation not pending'; end if;
 if not public.owns_property(pid) then raise exception 'Access denied'; end if;
 if decision='approved' and exists(select 1 from public.maintenance_quotes where request_id=rid and status='approved') then
 raise exception 'A quotation is already approved for this request';end if;
 update public.maintenance_quotes set status=decision,decided_at=now() where id=qid;
 update public.maintenance_requests set status=case when decision='approved' then 'approved' else 'reviewed' end,
 updated_at=now() where id=rid;
 insert into public.activity_logs(actor_id,property_id,action,entity_type,entity_id,details)
 values(auth.uid(),pid,'quote_'||decision,'maintenance_quote',qid,jsonb_build_object('decision',decision));
end $$;

create or replace function public.advance_maintenance(rid uuid,next_state text) returns void
language plpgsql security definer set search_path = '' as $$
declare rec public.maintenance_requests%rowtype; allowed boolean:=false;
begin
  if not public.active_profile() then raise insufficient_privilege; end if;
 select * into rec from public.maintenance_requests where id=rid for update;
 if not found then raise exception 'Request not found';end if;
 if next_state='reviewed' and rec.status='submitted' and public.is_admin() then allowed:=true;end if;
 if next_state='in_progress' and rec.status='approved' and
 (public.is_admin() or public.assigned_provider(rid)) and
 exists(select 1 from public.maintenance_quotes where request_id=rid and status='approved') then allowed:=true;end if;
 if next_state='completed' and rec.status='in_progress' and (public.is_admin() or public.assigned_provider(rid)) then allowed:=true;end if;
 if next_state='closed' and rec.status='completed' and public.owns_property(rec.property_id) then allowed:=true;end if;
 if not allowed then raise exception 'Invalid or unauthorized state transition';end if;
 update public.maintenance_requests set status=next_state,updated_at=now() where id=rid;
 insert into public.activity_logs(actor_id,property_id,action,entity_type,entity_id)
 values(auth.uid(),rec.property_id,'state_'||next_state,'maintenance_request',rid);
end $$;

create or replace function public.add_inspection_check(iid uuid, checked_area text, checked_condition text, checked_notes text)
returns void language plpgsql security definer set search_path = '' as $$
declare pid uuid;
begin
  if not public.active_profile() then raise insufficient_privilege; end if;
 if not public.can_write_inspection(iid) then raise exception 'Not authorized';end if;
 if checked_area not in ('entrance','living_room','kitchen','bathroom','bedrooms','windows','doors','electricity','plumbing','general')
 or checked_condition not in ('good','attention','critical','not_checked') then raise exception 'Invalid checklist entry';end if;
 select property_id into pid from public.inspections where id=iid;
 insert into public.inspection_checklists(inspection_id,area,condition,notes)
 values(iid,checked_area,checked_condition,left(coalesce(checked_notes,''),1000))
 on conflict(inspection_id,area) do update set condition=excluded.condition,notes=excluded.notes;
 insert into public.activity_logs(actor_id,property_id,action,entity_type,entity_id)
 values(auth.uid(),pid,'checklist_recorded','inspection',iid);
end $$;

create or replace function public.finalize_inspection(iid uuid, report text) returns void
language plpgsql security definer set search_path = '' as $$
declare rec public.inspections%rowtype;
begin
  if not public.active_profile() then raise insufficient_privilege; end if;
 select * into rec from public.inspections where id=iid for update;
 if not found or rec.status in ('completed','cancelled') then raise exception 'Invalid inspection';end if;
 if not (public.is_admin() or (rec.agent_id is not distinct from auth.uid() and exists(select 1 from public.profiles where id=auth.uid() and role='agent'))) then raise exception 'Access denied';end if;
 if length(trim(coalesce(report,'')))<5 then raise exception 'Provide actual findings';end if;
 if (select count(*) from public.inspection_checklists where inspection_id=iid) <> 10 then
 raise exception 'All 10 checklist areas must be reviewed before completion';
 end if;
 if not exists (select 1 from public.inspection_media where inspection_id=iid) then
 raise exception 'Add actual inspection evidence before completion';
 end if;
 update public.inspections set findings=report,completed_at=now(),status='completed' where id=iid;
 insert into public.activity_logs(actor_id,property_id,action,entity_type,entity_id)
 values(auth.uid(),rec.property_id,'inspection_completed','inspection',iid);
end $$;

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
set search_path = ''
as $$
declare
  rec public.properties%rowtype;
begin
  if not public.active_profile() then raise insufficient_privilege; end if;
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

create or replace function public.create_maintenance_from_inspection(
  iid uuid,
  p_area text,
  p_condition text,
  p_notes text
) returns uuid
language plpgsql
security definer
set search_path = ''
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
  if not public.active_profile() then raise insufficient_privilege; end if;
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select role into v_role from public.profiles where id = auth.uid() and is_suspended = false;
  if v_role is null or v_role not in ('admin', 'agent') then
    raise exception 'Only active agents or admins may report inspection anomalies';
  end if;

  select * into ins from public.inspections where id = iid for update;
  if not found then
    raise exception 'Inspection not found';
  end if;

  if v_role = 'agent' and ins.agent_id is distinct from auth.uid() then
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

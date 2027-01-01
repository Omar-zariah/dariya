-- Operational permissions are inherited. Governance remains superadmin-only.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.profiles where id=auth.uid()
    and role in ('admin','superadmin') and is_suspended is false)
$$;

create function public.is_superadmin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from public.profiles where id=auth.uid()
    and role='superadmin' and is_suspended is false)
$$;
revoke all on function public.is_superadmin() from public,anon;
grant execute on function public.is_superadmin() to authenticated;

create table public.platform_rules (
 singleton boolean primary key default true check(singleton),
 fee_cap numeric(12,2) check(fee_cap between 0 and 99999999),
 review_threshold numeric(12,2) check(review_threshold between 0 and 99999999)
);
insert into public.platform_rules default values;
create table public.platform_history (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 actor uuid, subject text not null, record_id text not null,
 before_state jsonb, after_state jsonb
);
alter table public.platform_rules enable row level security;
alter table public.platform_history enable row level security;
revoke all on public.platform_rules, public.platform_history from public,anon,authenticated;
grant select on public.platform_rules, public.platform_history to authenticated;
create policy rules_read on public.platform_rules for select to authenticated using(public.is_superadmin());
create policy history_read on public.platform_history for select to authenticated using(public.is_superadmin());

-- Only store operational fields, never contact data, payment notes or credentials.
create function public.log_platform_change() returns trigger
language plpgsql security definer set search_path='' as $$
declare prev jsonb; following jsonb;
begin
 select jsonb_object_agg(k,to_jsonb(old)->k),jsonb_object_agg(k,to_jsonb(new)->k)
 into prev,following from unnest(tg_argv) as k;
 if prev is distinct from following then
   insert into public.platform_history(actor,subject,record_id,before_state,after_state)
   values(auth.uid(),tg_table_name,coalesce(to_jsonb(new)->>'id','rules'),prev,following);
 end if;
 return new;
end $$;
revoke all on function public.log_platform_change() from public,anon,authenticated;
create trigger profile_changes after update of role,is_suspended on public.profiles
 for each row execute function public.log_platform_change('role','is_suspended');
create trigger pricing_changes after update on public.subscription_plans
 for each row execute function public.log_platform_change('monthly_mad','percent_of_collected_rent','is_active');
create trigger subscription_changes after insert or update on public.subscriptions
 for each row execute function public.log_platform_change('status','plan_id');
create trigger rule_changes after update on public.platform_rules
 for each row execute function public.log_platform_change('fee_cap','review_threshold');
create trigger transaction_changes after update of status on public.manual_payments
 for each row execute function public.log_platform_change('status','amount');

create function public.enforce_platform_rules() returns trigger
language plpgsql security definer set search_path='' as $$
declare rules public.platform_rules%rowtype;
begin
 select * into strict rules from public.platform_rules where singleton for share;
 if tg_table_name='maintenance_quotes' then
   if new.coordination_fee_mad > rules.fee_cap then raise exception 'Coordination fee exceeds limit'; end if;
 elsif new.status in ('confirmed','refunded') and new.amount>=rules.review_threshold
       and not public.is_superadmin() then raise insufficient_privilege;
 end if;
 return new;
end $$;
revoke all on function public.enforce_platform_rules() from public,anon,authenticated;
create trigger quote_limit before insert or update of coordination_fee_mad on public.maintenance_quotes
 for each row execute function public.enforce_platform_rules();
create trigger payment_limit before update of status on public.manual_payments
 for each row execute function public.enforce_platform_rules();

-- Proposals may be submitted by operations. Activation only via payment review.
drop policy subscription_admin on public.subscriptions;
create policy propose_subscription on public.subscriptions for insert to authenticated
 with check(public.is_admin() and status='proposed'
   and exists(select from public.properties p where p.id=subscriptions.property_id and p.owner_id=subscriptions.owner_id)
   and exists(select from public.subscription_plans p where p.id=subscriptions.plan_id and p.is_active));
drop policy plan_admin on public.subscription_plans;
revoke insert,update,delete on public.subscription_plans from authenticated,anon;
revoke update,delete on public.subscriptions from authenticated,anon;

create function public.manage_platform(operation text, target text, params jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare amount numeric; sub public.subscriptions%rowtype;
begin
 perform 1 from public.profiles where id=auth.uid() and role='superadmin' and not is_suspended for share;
 if not found then raise insufficient_privilege; end if;
 case operation
 when 'rules' then
   update public.platform_rules set fee_cap=(params->>'fee')::numeric,
     review_threshold=(params->>'threshold')::numeric where singleton;
 when 'plan' then
   amount:=(params->>'price')::numeric;
   if amount is null or amount<0.01 or amount>(case when target='full' then 100 else 10000 end)
     or target not in ('basic','care','full') then raise exception 'Invalid rate'; end if;
   update public.subscription_plans set is_active=(params->>'active')::boolean,
     monthly_mad=case when target<>'full' then amount end,
     percent_of_collected_rent=case when target='full' then amount end where id=target;
 when 'staff' then
   update public.profiles set role=params->>'role'
   where id=target::uuid and id<>auth.uid() and role in ('agent','admin')
     and params->>'role' in ('agent','admin') and role<>params->>'role' and not is_suspended;
 when 'subscription' then
   select * into strict sub from public.subscriptions where id=target::uuid for update;
   if sub.status not in ('active','proposed') or sub.status is distinct from params->>'expected'
     or sub.plan_id is distinct from params->>'previous' then raise exception 'Refresh subscription'; end if;
   if params->>'change'='cancelled' or (params->>'change'='expired' and sub.status='active') then
     update public.subscriptions set status=params->>'change' where id=sub.id;
   elsif sub.status='proposed' and not exists(select from public.manual_payments where subscription_id=sub.id)
     and exists(select from public.subscription_plans where id=params->>'change' and is_active) then
     update public.subscriptions set plan_id=params->>'change' where id=sub.id and plan_id<>params->>'change';
   else raise exception 'Invalid change'; end if;
 else raise insufficient_privilege;
 end case;
 if not found then raise exception 'Change refused'; end if;
end $$;
revoke all on function public.manage_platform(text,text,jsonb) from public,anon;
grant execute on function public.manage_platform(text,text,jsonb) to authenticated;

-- Auth creates the account first. Only the backend may consume a validated
-- invitation. The role, provider link and audit event commit together.
create or replace function public.provision_dariya_invitation(invitation_hash text, account_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare inv public.user_invitations%rowtype;
begin
  update public.user_invitations i set accepted_at=now(),accepted_by=account_id
    where i.token_hash=invitation_hash and i.accepted_at is null and i.expires_at>now()
    and exists(select 1 from auth.users u where u.id=account_id and lower(i.email)=lower(u.email))
    and exists(select 1 from public.profiles p where p.id=i.invited_by and p.role in ('admin','superadmin') and not p.is_suspended)
    returning * into inv;
  if not found then raise exception 'Invitation unavailable'; end if;
  update public.profiles set role=inv.role,country='Maroc',
    phone=coalesce(nullif(phone,''),inv.contact_phone)
    where id=account_id and role='owner' and not is_suspended;
  if not found then raise exception 'Missing new profile'; end if;
  if inv.role='provider' then
    insert into public.service_providers(profile_id,business_name,specialty,contact_phone,verified)
      select id,coalesce(nullif(inv.business_name,''),full_name),
        coalesce(nullif(inv.specialty,''),'Maintenance générale'),phone,false
      from public.profiles where id=account_id;
  end if;
  insert into public.activity_logs(actor_id,action,entity_type,entity_id,details)
    values(account_id,'user_invitation_accepted','user_invitations',inv.id,jsonb_build_object('role',inv.role));
end $$;
revoke all on function public.provision_dariya_invitation(text,uuid) from public,anon,authenticated;
grant execute on function public.provision_dariya_invitation(text,uuid) to service_role;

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
  if v_role is null or v_role not in ('admin', 'agent','superadmin') then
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

-- Suspension changes run as the signed-in actor, including the audit trigger.
create function public.set_account_suspension(account uuid, suspended boolean, reason text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_admin() or account=auth.uid() or suspended is null then raise insufficient_privilege; end if;
 update public.profiles set is_suspended=suspended,
   suspended_at=case when suspended then now() end,
   suspension_reason=case when suspended then left(reason,500) end
 where id=account and role<>'superadmin' and (role<>'admin' or public.is_superadmin())
   and is_suspended<>suspended;
 if not found then raise insufficient_privilege; end if;
end $$;
revoke all on function public.set_account_suspension(uuid,boolean,text) from public,anon;
grant execute on function public.set_account_suspension(uuid,boolean,text) to authenticated;

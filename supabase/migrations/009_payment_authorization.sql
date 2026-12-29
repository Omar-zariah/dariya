-- Only a submitted declaration is client writable. All decisions use a locked RPC.
create function public.active_profile() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id=auth.uid() and not is_suspended)
$$;
revoke all on function public.active_profile() from public,anon;
grant execute on function public.active_profile() to authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and not is_suspended)
$$;

alter view public.active_contracts set (security_invoker=true);
drop policy manual_payments_owner_insert on public.manual_payments;
drop policy manual_payments_admin_update on public.manual_payments;
revoke all on public.manual_payments from public, anon, authenticated;
grant select on public.manual_payments to authenticated;
grant insert(owner_id,property_id,subscription_id,quote_id,payment_type,amount,method,reference_code,notes)
  on public.manual_payments to authenticated;

create policy payment_declare on public.manual_payments for insert to authenticated with check (
  owner_id=auth.uid() and exists(select 1 from public.profiles p where p.id=auth.uid()
    and p.role='owner' and not p.is_suspended)
  and status='pending' and verified_by is null and verified_at is null and proof_path is null
  and amount < 'Infinity'::numeric
  and (property_id is null or public.owns_property(property_id))
  and (subscription_id is null or (payment_type='subscription' and exists(
    select 1 from public.subscriptions s where s.id=manual_payments.subscription_id
    and s.owner_id=auth.uid() and s.property_id=manual_payments.property_id
    and s.status in ('proposed','active'))))
  and (quote_id is null or (payment_type='maintenance_quote' and exists(
    select 1 from public.maintenance_quotes q join public.maintenance_requests r on r.id=q.request_id
    where q.id=manual_payments.quote_id and q.status='approved' and r.property_id=manual_payments.property_id)))
);

create function public.review_manual_payment(pid uuid, decision text, review_notes text)
returns void language plpgsql security definer set search_path='' as $$
declare p public.manual_payments%rowtype;
begin
  if not public.is_admin() then raise insufficient_privilege; end if;
  select * into strict p from public.manual_payments where id=pid for update;
  if p.owner_id=auth.uid() or decision is null or not (
    (p.status='pending' and decision in ('confirmed','failed')) or
    (p.status='confirmed' and decision='refunded')
  ) then raise exception 'Invalid payment transition'; end if;

  -- Revalidate historical rows before accepting any financial side effects.
  if decision='confirmed' then
    if not exists(select 1 from public.profiles where id=p.owner_id and role='owner' and not is_suspended)
       or p.verified_by is not null or p.verified_at is not null or p.amount >= 'Infinity'::numeric
       or (p.property_id is not null and not exists(select 1 from public.properties
           where id=p.property_id and owner_id=p.owner_id for share))
       or (p.quote_id is not null and (p.payment_type<>'maintenance_quote' or not exists(
           select 1 from public.maintenance_quotes q join public.maintenance_requests r on r.id=q.request_id
           where q.id=p.quote_id and r.property_id=p.property_id and q.status='approved' for share)))
    then raise exception 'Invalid payment links'; end if;
    if p.subscription_id is not null then
      update public.subscriptions set status='active' where id=p.subscription_id
        and p.payment_type='subscription' and owner_id=p.owner_id and property_id=p.property_id
        and status in ('proposed','active');
      if not found then raise exception 'Invalid subscription'; end if;
    end if;
  end if;

  update public.manual_payments set status=decision,verified_by=auth.uid(),verified_at=now(),
    updated_at=now(),notes=coalesce(nullif(trim(review_notes),''),notes) where id=pid;
  insert into public.activity_logs(actor_id,property_id,action,entity_type,entity_id,details)
    values(auth.uid(),p.property_id,'payment_'||decision,'manual_payments',pid,jsonb_build_object('previous',p.status));
  insert into public.notifications(user_id,title,body)
    values(p.owner_id,'Suivi du règlement',p.amount||' MAD · '||
      case decision when 'confirmed' then 'Confirmé' when 'failed' then 'Refusé' else 'Remboursé' end);
end $$;
revoke all on function public.review_manual_payment(uuid,text,text) from public,anon;
grant execute on function public.review_manual_payment(uuid,text,text) to authenticated;

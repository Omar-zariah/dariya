-- The actor inserting a quote cannot update a maintenance request directly.
-- Keep status, notification and audit history in the same transaction.
create or replace function public.on_quote_created() returns trigger
language plpgsql security definer set search_path='' as $$
declare pid uuid;
begin
  if new.status <> 'pending' then return new; end if;
  update public.maintenance_requests
    set status='quoted', updated_at=now()
    where id=new.request_id and status in ('submitted','reviewed','quoted')
    returning property_id into pid;
  if not found then raise exception 'Request is not open to quotations'; end if;
  insert into public.notifications(user_id,title,body)
    select owner_id,'Nouveau devis travaux à valider',
      'Un devis de '||new.amount||' MAD attend votre décision.'
    from public.properties where id=pid;
  insert into public.activity_logs(actor_id,property_id,action,entity_type,entity_id,details)
    values(auth.uid(),pid,'quote_issued','maintenance_quotes',new.id,
      jsonb_build_object('request_id',new.request_id,'amount',new.amount));
  return new;
end $$;

-- Serialize decisions on the parent before taking a quote lock.
create or replace function public.decide_maintenance_quote(qid uuid,decision text)
returns void language plpgsql security definer set search_path='' as $$
declare rid uuid; pid uuid;
begin
  if not public.active_profile() then raise insufficient_privilege; end if;
  if decision is null or decision not in ('approved','rejected') then raise exception 'Invalid decision'; end if;
  select r.id,r.property_id into rid,pid from public.maintenance_requests r
    join public.maintenance_quotes q on q.request_id=r.id
    where q.id=qid and r.status in ('submitted','reviewed','quoted') and public.owns_property(r.property_id)
    for update of r;
  if not found then raise insufficient_privilege; end if;
  if exists(select 1 from public.maintenance_quotes where request_id=rid and status='approved')
    then raise exception 'A quote has already been selected'; end if;
  update public.maintenance_quotes set status=decision,decided_at=now()
    where id=qid and request_id=rid and status='pending';
  if not found then raise exception 'Quotation not pending'; end if;
  if decision='approved' then
    update public.maintenance_quotes set status='rejected',decided_at=now()
      where request_id=rid and status='pending';
  end if;
  update public.maintenance_requests set updated_at=now(),status=case
    when decision='approved' then 'approved'
    when exists(select 1 from public.maintenance_quotes where request_id=rid and status='pending') then 'quoted'
    else 'reviewed' end where id=rid;
  insert into public.activity_logs(actor_id,property_id,action,entity_type,entity_id,details)
    values(auth.uid(),pid,'quote_'||decision,'maintenance_quote',qid,jsonb_build_object('decision',decision));
end $$;

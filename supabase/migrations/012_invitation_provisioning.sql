-- Supabase Auth creates the account and the existing trg_auth_profile creates its
-- owner profile. This later AFTER INSERT trigger must succeed in the same transaction.
-- Only the admin API can supply app_metadata. User metadata never determines a role.
create function public.provision_dariya_invitation() returns trigger
language plpgsql security definer set search_path='' as $$
declare inv public.user_invitations%rowtype;
begin
  if new.raw_app_meta_data->>'dariya_invitation_id' is null then return new; end if;
  update public.user_invitations i set accepted_at=now(),accepted_by=new.id
  where i.id=(new.raw_app_meta_data->>'dariya_invitation_id')::uuid
    and i.accepted_at is null and i.expires_at>now() and lower(i.email)=lower(new.email)
    and exists(select 1 from public.profiles p where p.id=i.invited_by and p.role='admin' and not p.is_suspended)
  returning * into inv;
  if not found then raise exception 'Invitation unavailable'; end if;
  update public.profiles set role=inv.role,country='Maroc',
    phone=coalesce(nullif(phone,''),inv.contact_phone)
    where id=new.id and role='owner';
  if not found then raise exception 'Missing new profile'; end if;
  if inv.role='provider' then
    insert into public.service_providers(profile_id,business_name,specialty,contact_phone,verified)
      select id,coalesce(nullif(inv.business_name,''),full_name),
        coalesce(nullif(inv.specialty,''),'Maintenance générale'),phone,false
      from public.profiles where id=new.id;
  end if;
  insert into public.activity_logs(actor_id,action,entity_type,entity_id,details)
    values(new.id,'user_invitation_accepted','user_invitations',inv.id,jsonb_build_object('role',inv.role));
  return new;
end $$;
revoke all on function public.provision_dariya_invitation() from public,anon,authenticated;
create trigger trg_dariya_invitation after insert on auth.users
  for each row execute function public.provision_dariya_invitation();

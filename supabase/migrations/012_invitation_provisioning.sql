-- Auth creates the account first. Only the backend may consume a validated
-- invitation. The role, provider link and audit event commit together.
create function public.provision_dariya_invitation(invitation_hash text, account_id uuid)
returns void language plpgsql security definer set search_path='' as $$
declare inv public.user_invitations%rowtype;
begin
  update public.user_invitations i set accepted_at=now(),accepted_by=account_id
    where i.token_hash=invitation_hash and i.accepted_at is null and i.expires_at>now()
    and exists(select 1 from auth.users u where u.id=account_id and lower(i.email)=lower(u.email))
    and exists(select 1 from public.profiles p where p.id=i.invited_by and p.role='admin' and not p.is_suspended)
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

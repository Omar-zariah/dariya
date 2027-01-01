alter table public.profiles drop constraint profiles_role_check,
  add constraint profiles_role_check check(role in ('owner','agent','provider','admin','superadmin'));

-- Keep privileged accounts out of operational profile management.
create policy protect_superadmin on public.profiles as restrictive for all to authenticated
 using (role <> 'superadmin' or id=auth.uid())
 with check (role <> 'superadmin');

create function public.superadmin_overview() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not exists(select from public.profiles where id=auth.uid()
      and role='superadmin' and is_suspended is false) then
    raise insufficient_privilege using message='Access denied';
  end if;
  return jsonb_build_object(
    'roles',(select jsonb_object_agg(role,jsonb_build_object('total',n,'suspended',s))
      from (select role,count(*) n,count(*) filter(where is_suspended) s
            from public.profiles group by role) counts),
    'pending',(select count(*) from public.user_invitations
               where accepted_at is null and expires_at>now())
  );
end $$;
revoke all on function public.superadmin_overview() from public,anon;
grant execute on function public.superadmin_overview() to authenticated;

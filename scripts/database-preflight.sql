-- Read-only inspection. No personal records or credentials are returned.
begin read only;
select
  current_setting('server_version_num')::int >= 150000 as supports_invoker_views,
  to_regclass('public.profiles') is not null as profiles_present,
  to_regclass('public.manual_payments') is not null as payments_006,
  exists(select 1 from information_schema.columns where table_schema='public'
    and table_name='profiles' and column_name='is_suspended') as suspension_007,
  to_regclass('public.user_invitations') is not null
    and to_regclass('public.contact_inquiries') is not null as invitations_008,
  to_regprocedure('public.review_manual_payment(uuid,text,text)') is not null as review_009,
  exists(select 1 from pg_policies where schemaname='public' and tablename='manual_payments'
    and policyname='require_active' and permissive='RESTRICTIVE') as active_policy_010;

select policyname, cmd, permissive from pg_policies
where schemaname='public' and tablename='manual_payments' order by policyname;

select column_name, privilege_type from information_schema.column_privileges
where table_schema='public' and table_name='manual_payments'
  and grantee in ('authenticated','anon','PUBLIC') and privilege_type in ('INSERT','UPDATE')
order by column_name, privilege_type;
rollback;

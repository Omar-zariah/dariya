-- Disposable database only. Synthetic fixtures are rolled back even on success.
begin;
create function pg_temp.check_ok(ok boolean, label text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'Failed: %',label; end if; end $$;
create function pg_temp.deny(stmt text) returns void language plpgsql security invoker as $$
begin
  execute stmt;
  raise exception 'Unexpected authorization: %',stmt;
exception when insufficient_privilege then null;
end $$;
create function pg_temp.uid(n int) returns uuid language sql as $$
 select ('00000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid $$;
insert into auth.users(id) select pg_temp.uid(i) from generate_series(1,7) i;
insert into auth.users(id,raw_user_meta_data) values(pg_temp.uid(91),'{"role":"admin","dariya_invitation_id":"fake"}');
select pg_temp.check_ok((select role='owner' from profiles where id=pg_temp.uid(91)),'public metadata ignored');
update profiles set role=case when id=pg_temp.uid(3) then 'admin'
 when id in (pg_temp.uid(4),pg_temp.uid(5)) then 'provider'
 when id in (pg_temp.uid(6),pg_temp.uid(7)) then 'agent' else 'owner' end
 where id in (select pg_temp.uid(i) from generate_series(1,7) i);
insert into user_invitations(id,email,role,token_hash,invited_by,expires_at)
 values(pg_temp.uid(92),'invited@example.com','provider','fixture',pg_temp.uid(3),now()+interval '1 hour');
insert into auth.users(id,email) values(pg_temp.uid(93),'invited@example.com');
set local role authenticated;
select pg_temp.deny($q$select provision_dariya_invitation('fixture',pg_temp.uid(93))$q$);
set local role service_role;
select provision_dariya_invitation('fixture',pg_temp.uid(93));
reset role;
select pg_temp.check_ok((select role='provider' from profiles where id=pg_temp.uid(93)),'invited role');
select pg_temp.check_ok((select not verified from service_providers where profile_id=pg_temp.uid(93)),'no automatic vetting');
do $$ begin
 perform provision_dariya_invitation('fixture',pg_temp.uid(93));
 raise exception 'Invitation reused';
exception when raise_exception then if sqlerrm <> 'Invitation unavailable' then raise; end if; end $$;
select pg_temp.check_ok((select count(*)=1 from service_providers where profile_id=pg_temp.uid(93)),'one provider record');
insert into properties(id,owner_id,name,address,assigned_agent_id)
 values(pg_temp.uid(11),pg_temp.uid(1),'Test A','Fixture',pg_temp.uid(6)),
 (pg_temp.uid(12),pg_temp.uid(2),'Test B','Fixture',null);
insert into tenants(id,property_id,full_name) values(pg_temp.uid(21),pg_temp.uid(11),'Fixture');
insert into rental_contracts(property_id,tenant_id,start_date,monthly_rent)
 values(pg_temp.uid(11),pg_temp.uid(21),current_date,10);
insert into subscriptions(id,owner_id,property_id,plan_id)
 select pg_temp.uid(30+i),pg_temp.uid(i),pg_temp.uid(10+i),'basic' from generate_series(1,2) i;
insert into maintenance_requests(id,property_id,created_by,category,title,description)
 values(pg_temp.uid(41),pg_temp.uid(11),pg_temp.uid(1),'test','Test','Fixture');
insert into maintenance_requests(id,property_id,created_by,category,title,description)
 values(pg_temp.uid(42),pg_temp.uid(11),pg_temp.uid(1),'test','Second request','Fixture');
insert into service_providers(id,profile_id,business_name,specialty,verified)
 select pg_temp.uid(50+i),pg_temp.uid(i),'Test','Fixture',true from generate_series(4,5) i;
insert into service_assignments(request_id,provider_id) values(pg_temp.uid(41),pg_temp.uid(54));
insert into service_assignments(request_id,provider_id) values(pg_temp.uid(42),pg_temp.uid(54));
insert into maintenance_quotes(id,request_id,provider_id,scope,amount,status)
 values(pg_temp.uid(61),pg_temp.uid(41),pg_temp.uid(54),'Fixture',10,'approved');

set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid(1)::text,true);
select pg_temp.check_ok((select count(*)=1 from properties),'owner scope');
select pg_temp.deny($q$insert into user_invitations(email,role,token_hash,invited_by,expires_at)
 values('fixture@example.com','admin','test',auth.uid(),now()+interval '1 hour')$q$);
select pg_temp.deny($q$insert into properties(owner_id,name,address,verification_status)
 values(auth.uid(),'Test','Fixture','verified')$q$);
select pg_temp.deny($q$insert into inspections(property_id,requested_by,agent_id)
 values(pg_temp.uid(11),auth.uid(),pg_temp.uid(7))$q$);
select pg_temp.deny($q$insert into documents(property_id,uploaded_by,filename,storage_path,verification_status)
 values(pg_temp.uid(11),auth.uid(),'Test',auth.uid()||'/'||pg_temp.uid(11)||'/test.pdf','verified')$q$);
select pg_temp.check_ok((select count(*)=1 from active_contracts),'contract visible');
select pg_temp.deny($q$update profiles set role='admin' where id=auth.uid()$q$);
select pg_temp.deny($q$insert into manual_payments(owner_id,amount,status) values(auth.uid(),10,'confirmed')$q$);
select pg_temp.deny('insert into manual_payments(owner_id,amount,verified_by) values(auth.uid(),10,auth.uid())');
select pg_temp.deny('insert into manual_payments(owner_id,amount,verified_at) values(auth.uid(),10,now())');
select pg_temp.deny($q$insert into manual_payments(owner_id,amount,proof_path) values(auth.uid(),10,'foreign')$q$);
select pg_temp.deny('insert into manual_payments(owner_id,amount) values(pg_temp.uid(2),10)');
select pg_temp.deny('insert into manual_payments(owner_id,amount,property_id) values(auth.uid(),10,pg_temp.uid(12))');
select pg_temp.deny('insert into manual_payments(owner_id,amount,property_id,subscription_id) values(auth.uid(),10,pg_temp.uid(11),pg_temp.uid(32))');
insert into manual_payments(owner_id,amount,property_id,subscription_id) values(auth.uid(),99,pg_temp.uid(11),pg_temp.uid(31));
select set_config('test.payment',(select id::text from manual_payments),true);
select pg_temp.check_ok((select status='pending' and verified_by is null from manual_payments),'pending by default');
select pg_temp.deny($q$update manual_payments set status='confirmed'$q$);
select pg_temp.deny($q$select review_manual_payment(current_setting('test.payment')::uuid,'confirmed','')$q$);
select update_owner_property_details(pg_temp.uid(11),false,0,'','','');
insert into storage.objects(bucket_id,name) values('property-files',auth.uid()||'/'||pg_temp.uid(11)||'/test.pdf');
select pg_temp.check_ok((select count(*)=1 from storage.objects),'own file');
insert into documents(property_id,uploaded_by,filename,storage_path,category,is_title_deed,verification_status)
 values(pg_temp.uid(11),auth.uid(),'Test',auth.uid()||'/'||pg_temp.uid(11)||'/test.pdf','ownership',true,'pending_review');
insert into manual_payments(owner_id,amount,property_id,quote_id,payment_type)
 values(auth.uid(),10,pg_temp.uid(11),pg_temp.uid(61),'maintenance_quote');

select set_config('request.jwt.claim.sub',pg_temp.uid(2)::text,true);
select pg_temp.check_ok(not exists(select from properties where id=pg_temp.uid(11)),'foreign home');
select pg_temp.check_ok(not exists(select from active_contracts),'foreign contracts');
select pg_temp.check_ok(not exists(select from storage.objects),'foreign file');
select pg_temp.check_ok(not exists(select from manual_payments),'foreign payment');
select pg_temp.deny($q$insert into manual_payments(owner_id,amount,property_id,quote_id,payment_type)
 values(auth.uid(),10,pg_temp.uid(12),pg_temp.uid(61),'maintenance_quote')$q$);
do $$ begin
 perform update_owner_property_details(pg_temp.uid(11),true,100,'','','');
 raise exception 'Foreign edit succeeded';
exception when raise_exception then if sqlerrm <> 'Access denied' then raise; end if; end $$;

select set_config('request.jwt.claim.sub',pg_temp.uid(4)::text,true);
select pg_temp.check_ok(exists(select from maintenance_requests where id=pg_temp.uid(41)),'assigned technician');
insert into maintenance_quotes(id,request_id,provider_id,scope,amount)
 values(pg_temp.uid(62),pg_temp.uid(42),pg_temp.uid(54),'First proposal',25),
       (pg_temp.uid(63),pg_temp.uid(42),pg_temp.uid(54),'Second proposal',30);
select pg_temp.check_ok((select status='quoted' from maintenance_requests where id=pg_temp.uid(42)),'provider quote transition');
select set_config('request.jwt.claim.sub',pg_temp.uid(2)::text,true);
select pg_temp.deny($q$select decide_maintenance_quote(pg_temp.uid(62),'approved')$q$);
select set_config('request.jwt.claim.sub',pg_temp.uid(1)::text,true);
select decide_maintenance_quote(pg_temp.uid(62),'approved');
select pg_temp.check_ok((select status='rejected' from maintenance_quotes where id=pg_temp.uid(63)),'competing quote closed');
select pg_temp.deny($q$select decide_maintenance_quote(pg_temp.uid(63),'rejected')$q$);
select pg_temp.check_ok((select status='approved' from maintenance_requests where id=pg_temp.uid(42)),'no approval rollback');
select set_config('request.jwt.claim.sub',pg_temp.uid(4)::text,true);
select pg_temp.check_ok(not exists(select from manual_payments),'technician finances');
select pg_temp.deny('insert into manual_payments(owner_id,amount) values(auth.uid(),10)');
select pg_temp.deny($q$insert into maintenance_quotes(request_id,provider_id,scope,amount)
 values(pg_temp.uid(41),pg_temp.uid(55),'Wrong provider',10)$q$);
select set_config('request.jwt.claim.sub',pg_temp.uid(5)::text,true);
select pg_temp.check_ok(not exists(select from maintenance_requests),'unassigned technician');
select set_config('request.jwt.claim.sub',pg_temp.uid(6)::text,true);
select pg_temp.check_ok(exists(select from properties where id=pg_temp.uid(11)),'assigned agent');
select pg_temp.check_ok(not exists(select from active_contracts),'agent contracts');
select set_config('request.jwt.claim.sub',pg_temp.uid(7)::text,true);
select pg_temp.check_ok(not exists(select from properties),'unassigned agent');

select set_config('request.jwt.claim.sub',pg_temp.uid(3)::text,true);
select pg_temp.deny($q$update manual_payments set status='confirmed'$q$);
select review_manual_payment(current_setting('test.payment')::uuid,'confirmed','fixture');
select pg_temp.check_ok((select status='confirmed' and verified_by=auth.uid() and verified_at is not null
 from manual_payments where id=current_setting('test.payment')::uuid),'decision');
select review_manual_payment((select id from manual_payments where quote_id=pg_temp.uid(61)),'failed','fixture');
select pg_temp.check_ok((select status='failed' from manual_payments where quote_id=pg_temp.uid(61)),'reject');
update documents set verification_status='verified',verified_at=now() where property_id=pg_temp.uid(11);
select pg_temp.check_ok((select status='active' from subscriptions where id=pg_temp.uid(31)),'own activation');
select pg_temp.check_ok((select status='proposed' from subscriptions where id=pg_temp.uid(32)),'other subscription');
select pg_temp.check_ok((select count(*)=1 from activity_logs where action='payment_confirmed'),'audit');
do $$ begin
 perform review_manual_payment(current_setting('test.payment')::uuid,'confirmed','');
 raise exception 'Replay succeeded';
exception when raise_exception then if sqlerrm <> 'Invalid payment transition' then raise; end if; end $$;
select set_config('request.jwt.claim.sub',pg_temp.uid(1)::text,true);
delete from storage.objects where name=auth.uid()||'/'||pg_temp.uid(11)||'/test.pdf';
select pg_temp.check_ok(exists(select from storage.objects),'verified evidence retained');
select set_config('request.jwt.claim.sub',pg_temp.uid(3)::text,true);
reset role;
update profiles set is_suspended=true where id in (pg_temp.uid(1),pg_temp.uid(3));
set local role authenticated;
select pg_temp.deny($q$select review_manual_payment(current_setting('test.payment')::uuid,'refunded','')$q$);
select set_config('request.jwt.claim.sub',pg_temp.uid(1)::text,true);
select pg_temp.check_ok(not exists(select from manual_payments),'suspended payment read');
select pg_temp.check_ok(not exists(select from storage.objects),'suspended storage');
select pg_temp.deny($q$select update_owner_property_details(pg_temp.uid(11),false,0,'','','')$q$);
set local role anon;
select pg_temp.deny('select * from manual_payments');
select pg_temp.deny('select superadmin_overview()');
reset role;
insert into auth.users(id,raw_user_meta_data) values(pg_temp.uid(94),'{"role":"superadmin"}');
select pg_temp.check_ok((select role='owner' from profiles where id=pg_temp.uid(94)),'no public promotion');
update profiles set role='superadmin' where id=pg_temp.uid(94);
update profiles set is_suspended=false where id=pg_temp.uid(3);
set local role authenticated;
select set_config('request.jwt.claim.sub',pg_temp.uid(3)::text,true);
select pg_temp.deny('select superadmin_overview()');
select pg_temp.deny($q$update profiles set role='superadmin' where id=auth.uid()$q$);
select pg_temp.deny($q$select manage_platform('rules','rules','{}')$q$);
select pg_temp.deny($q$update subscription_plans set monthly_mad=1$q$);
select pg_temp.deny($q$update subscriptions set status='active'$q$);
select pg_temp.check_ok(not exists(select from profiles where id=pg_temp.uid(94)),'protected superadmin');
select set_config('request.jwt.claim.sub',pg_temp.uid(94)::text,true);
select pg_temp.check_ok((superadmin_overview() #>> '{roles,superadmin,total}')::int>=1,'overview');
select pg_temp.check_ok(is_admin() and exists(select from profiles where id=pg_temp.uid(3)),'operations inherited');
select manage_platform('rules','rules','{"fee":25,"threshold":500}');
select manage_platform('plan','basic','{"price":127,"active":true}');
select manage_platform('staff',pg_temp.uid(6)::text,'{"role":"admin"}');
select manage_platform('subscription',pg_temp.uid(32)::text,'{"expected":"proposed","previous":"basic","change":"cancelled"}');
select pg_temp.check_ok((select status='cancelled' from subscriptions where id=pg_temp.uid(32)),'cancel proposal');
select pg_temp.check_ok((select monthly_mad=127 from subscription_plans where id='basic'),'rate');
select pg_temp.check_ok((select count(*)=4 from platform_history where actor=auth.uid()),'governance audit');
select set_account_suspension(pg_temp.uid(6),true,'test');
select pg_temp.check_ok((select is_suspended from profiles where id=pg_temp.uid(6)),'suspend admin');
select pg_temp.deny($q$select set_account_suspension(pg_temp.uid(94),true,'test')$q$);
select manage_platform('rules','rules','{"fee":25,"threshold":0}');
select set_config('request.jwt.claim.sub',pg_temp.uid(3)::text,true);
select pg_temp.deny($q$select set_account_suspension(pg_temp.uid(94),true,'test')$q$);
select pg_temp.deny($q$select review_manual_payment(current_setting('test.payment')::uuid,'refunded','test')$q$);
select pg_temp.check_ok(not exists(select from platform_history),'private audit');
do $$ begin
 insert into maintenance_quotes(request_id,scope,amount,status,coordination_fee_mad)
 values(pg_temp.uid(41),'Fixture',100,'pending',26);
 raise exception 'Fee cap bypassed';
exception when raise_exception then if sqlerrm <> 'Coordination fee exceeds limit' then raise; end if; end $$;
select set_config('request.jwt.claim.sub',pg_temp.uid(94)::text,true);
select review_manual_payment(current_setting('test.payment')::uuid,'refunded','verified fixture');
select pg_temp.check_ok((select status='refunded' from manual_payments where id=current_setting('test.payment')::uuid),'superadmin review');
reset role;
update profiles set is_suspended=true where id=pg_temp.uid(94);
set local role authenticated;
select pg_temp.deny('select superadmin_overview()');
select pg_temp.deny($q$select manage_platform('rules','rules','{}')$q$);
rollback;

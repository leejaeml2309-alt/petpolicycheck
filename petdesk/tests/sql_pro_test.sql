-- psql -v ON_ERROR_STOP=1 -f tests/sql_pro_test.sql  (LOCAL Postgres only; after 001 + migrations/20261126000000_petdesk_pro.sql)
\set ON_ERROR_STOP 1
begin;
insert into petdesk_accounts(license_hash,license_last4,plan,gumroad_product_id,status,seats) values ('h_pro','0001','pro','PRO','active',5) returning id as pro \gset
insert into petdesk_accounts(license_hash,license_last4,gumroad_product_id,status) values ('h_st','0002','STARTER','active') returning id as st \gset
-- plan / seat constraints
do $$ begin insert into petdesk_accounts(license_hash,license_last4,plan,gumroad_product_id,status,seats) values ('x','x','pro','P','trial',5); raise exception 'PRO TRIAL ALLOWED'; exception when check_violation then raise notice 'ok pro cannot be in trial'; end $$;
do $$ begin insert into petdesk_accounts(license_hash,license_last4,plan,gumroad_product_id,status,seats) values ('y','y','starter','S','active',5); raise exception 'STARTER 5 SEATS'; exception when check_violation then raise notice 'ok starter stays 1 seat'; end $$;
do $$ begin insert into petdesk_accounts(license_hash,license_last4,plan,gumroad_product_id,status,seats) values ('z','z','pro','P','active',6); raise exception 'PRO 6 SEATS'; exception when check_violation then raise notice 'ok pro max 5 seats'; end $$;
-- seats: owner + 4 members ok, 5th member (6th seat) refused by trigger; revoke frees one; un-revoke over cap refused
insert into petdesk_seats(account_id,label,key_hash,key_last4) select :'pro', 'Desk '||g, 'k'||g, '000'||g from generate_series(2,5) g;
do $$ begin insert into petdesk_seats(account_id,label,key_hash,key_last4) values ((select id from petdesk_accounts where license_hash='h_pro'),'Desk 6','k6','0006'); raise exception 'SIXTH SEAT ALLOWED'; exception when others then if sqlerrm like '%ALLOWED%' then raise; end if; raise notice 'ok 6th seat refused: %', sqlerrm; end $$;
update petdesk_seats set revoked_at=now() where key_hash='k2';
insert into petdesk_seats(account_id,label,key_hash,key_last4) values (:'pro','Desk 6','k6','0006');
do $$ begin update petdesk_seats set revoked_at=null where key_hash='k2'; raise exception 'UNREVOKE OVER CAP'; exception when others then if sqlerrm like '%OVER CAP%' then raise; end if; raise notice 'ok un-revoke over cap refused: %', sqlerrm; end $$;
do $$ begin insert into petdesk_seats(account_id,label,key_hash,key_last4) values ((select id from petdesk_accounts where license_hash='h_st'),'S2','ks','000s'); raise exception 'STARTER MEMBER ALLOWED'; exception when others then if sqlerrm like '%ALLOWED%' then raise; end if; raise notice 'ok starter has no member seat: %', sqlerrm; end $$;
-- unlimited Pro passports: 150 in one month, refs unique and never truncated
select count(*) as pro_issued from (select (petdesk_issue_passport_pro(:'pro','{"from":"US","to":"FR"}'::jsonb,array['en','es'],null,'Future','dog','US → FR','Blue Sky',
  substr(translate(md5(g::text),'0189','wxyz'),1,20),null)).* from generate_series(1,150) g) s;
select count(distinct ref)=150 as refs_unique, max(ref) as last_ref from petdesk_passports where account_id=:'pro';
-- Starter account cannot use the Pro issuer
do $$ begin perform petdesk_issue_passport_pro((select id from petdesk_accounts where license_hash='h_st'),'{}'::jsonb,array['en','es'],null,'A','dog','US → FR','S','abcdefghijklmnopqrst',null); raise exception 'STARTER USED PRO'; exception when others then if sqlerrm like '%USED PRO%' then raise; end if; raise notice 'ok starter refused by pro issuer: %', sqlerrm; end $$;
-- verify function exposes exactly 6 columns
select string_agg(a, ',' order by n) as verify_columns from (select unnest(proargnames[2:]) a, generate_subscripts(proargnames[2:],1) n from pg_proc where proname='petdesk_verify_public') x;
-- unlimited alert subscriptions (no trigger), Starter watch still 5
insert into petdesk_alert_subs(account_id,slug) select :'pro','airline-'||g from generate_series(1,300) g;
select count(*) as pro_alert_subs from petdesk_alert_subs where account_id=:'pro';
-- anon / authenticated: no access to any new table or function
set local role anon;
do $$ begin perform 1 from petdesk_passport_verify; raise exception 'ANON READS VERIFY'; exception when insufficient_privilege then raise notice 'ok anon denied verify table'; end $$;
do $$ begin perform 1 from petdesk_seats; raise exception 'ANON READS SEATS'; exception when insufficient_privilege then raise notice 'ok anon denied seats'; end $$;
do $$ begin perform petdesk_verify_public('abcdefghijklmnopqrst'); raise exception 'ANON EXEC VERIFY'; exception when insufficient_privilege then raise notice 'ok anon cannot execute verify fn'; end $$;
reset role;
set local role authenticated;
do $$ begin perform 1 from petdesk_alert_subs; raise exception 'AUTH READS SUBS'; exception when insufficient_privilege then raise notice 'ok authenticated denied alert subs'; end $$;
reset role;
select relname, relrowsecurity from pg_class where relname in ('petdesk_seats','petdesk_passport_verify','petdesk_alert_subs') order by 1;
rollback;

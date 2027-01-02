-- Sem planos: toda loja tem todas as funções e nenhum limite.
create or replace function public.check_feature(_tenant_id uuid, _feature text)
returns boolean language sql stable security definer set search_path = public as $$ select true; $$;

-- NULL = sem limite (os gatilhos de produtos, lojas, usuários e automações já tratam NULL como ilimitado)
create or replace function public.get_feature_limit(_tenant_id uuid, _feature text)
returns integer language sql stable security definer set search_path = public as $$ select null::integer; $$;

-- Sem fim de teste: nenhuma loja é mais expirada ou suspensa por data
create or replace function public.check_trial_expiry()
returns void language plpgsql security definer set search_path = public as $$ begin return; end; $$;

create or replace function public.expire_overdue_trials()
returns integer language plpgsql security definer set search_path = public as $$ begin return 0; end; $$;

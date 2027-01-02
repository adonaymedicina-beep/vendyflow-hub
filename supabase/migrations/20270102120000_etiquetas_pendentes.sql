-- Quantas peças de cada variação ainda aguardam etiqueta.
-- Nasce com o estoque do cadastro e sobe quando o estoque sobe (compra, entrada, ajuste).
alter table public.produto_variantes
  add column if not exists etiquetas_pendentes integer not null default 0;

create or replace function public.trg_variante_etiquetas_pendentes()
returns trigger
language plpgsql
set search_path to 'public', 'pg_temp'
as $$
begin
  if tg_op = 'INSERT' then
    new.etiquetas_pendentes := greatest(coalesce(new.estoque, 0), 0);
  elsif coalesce(new.estoque, 0) > coalesce(old.estoque, 0) then
    new.etiquetas_pendentes := greatest(coalesce(old.etiquetas_pendentes, 0), 0)
                               + (coalesce(new.estoque, 0) - coalesce(old.estoque, 0));
  end if;
  return new;
end $$;

drop trigger if exists trg_variante_etiquetas_pendentes on public.produto_variantes;
create trigger trg_variante_etiquetas_pendentes
  before insert or update of estoque on public.produto_variantes
  for each row execute function public.trg_variante_etiquetas_pendentes();

-- Confirma etiquetas impressas: _itens = [{"variante_id": "...", "qtd": 3}]
-- qtd omitida ou 0 = zera os pendentes daquela variação ("já tenho etiqueta").
create or replace function public.confirmar_etiquetas_impressas(_itens jsonb)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  t uuid := public.my_tenant_id();
  x jsonb;
  n int := 0;
  q int;
begin
  if t is null then
    raise exception 'Acesso negado';
  end if;
  for x in select * from jsonb_array_elements(coalesce(_itens, '[]'::jsonb)) loop
    q := coalesce((x->>'qtd')::int, 0);
    if q > 0 then
      update public.produto_variantes
         set etiquetas_pendentes = greatest(etiquetas_pendentes - q, 0)
       where id = (x->>'variante_id')::uuid and tenant_id = t;
    else
      update public.produto_variantes
         set etiquetas_pendentes = 0
       where id = (x->>'variante_id')::uuid and tenant_id = t;
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

revoke all on function public.confirmar_etiquetas_impressas(jsonb) from public, anon;
grant execute on function public.confirmar_etiquetas_impressas(jsonb) to authenticated;

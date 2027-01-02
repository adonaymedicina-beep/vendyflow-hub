-- Código de barras por variação (tamanho/cor): cada variação passa a ter o seu.
alter table public.produto_variantes add column if not exists ean text;

create or replace function public.generate_variant_ean13()
returns text
language plpgsql
set search_path to 'public', 'pg_temp'
as $$
declare
  base text; s int; i int; cd int; candidate text; usado boolean;
begin
  loop
    base := '201' || lpad(floor(random() * 1000000000)::bigint::text, 9, '0');
    s := 0;
    for i in 1..12 loop
      if i % 2 = 1 then s := s + substr(base, i, 1)::int;
      else s := s + substr(base, i, 1)::int * 3;
      end if;
    end loop;
    cd := (10 - (s % 10)) % 10;
    candidate := base || cd::text;
    select exists (select 1 from public.produto_variantes where ean = candidate)
        or exists (select 1 from public.produtos where ean = candidate or codigo_barras = candidate)
      into usado;
    exit when not usado;
  end loop;
  return candidate;
end $$;

create or replace function public.auto_fill_variante_ean()
returns trigger
language plpgsql
set search_path to 'public', 'pg_temp'
as $$
begin
  if new.ean is null or btrim(new.ean) = '' then
    new.ean := public.generate_variant_ean13();
  end if;
  return new;
end $$;

drop trigger if exists trg_auto_fill_variante_ean on public.produto_variantes;
create trigger trg_auto_fill_variante_ean
  before insert on public.produto_variantes
  for each row execute function public.auto_fill_variante_ean();

do $$
declare r record;
begin
  for r in select id from public.produto_variantes where ean is null loop
    update public.produto_variantes set ean = public.generate_variant_ean13() where id = r.id;
  end loop;
end $$;

create unique index if not exists produto_variantes_tenant_ean_uidx
  on public.produto_variantes (tenant_id, ean) where ean is not null;

-- Importação de produtos por planilha (formato do relatório de estoque).
-- Uma chamada recebe vários produtos, cada um com suas variações. Cada produto é gravado
-- isoladamente: se um der erro, só ele volta atrás e o erro é devolvido na resposta.
--
-- Regras:
--  * só entra variação com estoque maior que zero (estoque 0 é ignorado; negativo é erro);
--  * produto que já existe (mesmo código de barras, ou mesmo nome+variação quando não há código):
--    atualiza preço, custo, categoria, marca e estoque mínimo; NÃO mexe no estoque;
--  * variação nova de produto que já existe entra com o estoque da planilha;
--  * produto novo entra com o código de barras de cada variação e, por padrão, na fila de etiquetas.
create or replace function public.importar_produtos_planilha(
  _produtos jsonb,
  _etiquetar boolean default true
) returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  _tenant uuid := public.my_tenant_id();
  _uid uuid := auth.uid();
  _loja uuid;
  _p jsonb;
  _v jsonb;
  _pid uuid;
  _vid uuid;
  _cat uuid;
  _nome text;
  _preco int;
  _custo int;
  _marca text;
  _catnome text;
  _sku text;
  _codes text[];
  _cod text;
  _est int;
  _min int;
  _tam text;
  _cor text;
  _novo_produto boolean;
  _ean_prod text;
  _t_prod int := 0;
  _t_var int := 0;
  _t_upd int := 0;
  _t_ign int := 0;
  _c_prod int;
  _c_var int;
  _c_upd int;
  _c_ign int;
  _erros jsonb := '[]'::jsonb;
begin
  if _tenant is null or _uid is null then
    raise exception 'Acesso negado';
  end if;
  perform public.fn_exigir_papel(_tenant, array['admin','gerente']);

  select id into _loja from public.lojas where tenant_id = _tenant
   order by coalesce(is_principal, false) desc limit 1;

  for _p in select * from jsonb_array_elements(coalesce(_produtos, '[]'::jsonb)) loop
    begin
      _c_prod := 0; _c_var := 0; _c_upd := 0; _c_ign := 0;
      _nome := nullif(btrim(_p->>'nome'), '');
      _preco := (_p->>'preco')::int;
      _custo := coalesce((_p->>'custo')::int, 0);
      _marca := nullif(btrim(_p->>'marca'), '');
      _catnome := nullif(btrim(_p->>'categoria'), '');

      if _nome is null then raise exception 'Nome do produto vazio'; end if;
      if _preco is null or _preco <= 0 then raise exception 'Preço de venda inválido'; end if;
      if _custo < 0 then raise exception 'Custo negativo'; end if;

      -- estoque negativo é erro; zero é ignorado (regra da importação)
      if exists (select 1 from jsonb_array_elements(_p->'variantes') x
                  where coalesce((x->>'estoque')::int, 0) < 0) then
        raise exception 'Estoque negativo';
      end if;

      -- regra: produto sem nenhuma variação com estoque maior que zero não entra (nem atualiza)
      if not exists (select 1 from jsonb_array_elements(_p->'variantes') x
                      where coalesce((x->>'estoque')::int, 0) > 0) then
        raise exception 'SEM_ESTOQUE';
      end if;

      _codes := array(select nullif(btrim(x->>'codigo'), '')
                        from jsonb_array_elements(_p->'variantes') x
                       where nullif(btrim(x->>'codigo'), '') is not null);

      -- categoria: acha (sem diferenciar maiúsculas) ou cria
      _cat := null;
      if _catnome is not null then
        select id into _cat from public.categorias
         where tenant_id = _tenant and lower(btrim(nome)) = lower(_catnome) limit 1;
        if _cat is null then
          insert into public.categorias (tenant_id, nome) values (_tenant, _catnome) returning id into _cat;
        end if;
      end if;

      -- 1) produto que já existe
      _pid := null;
      if coalesce(array_length(_codes, 1), 0) > 0 then
        select v.produto_id into _pid from public.produto_variantes v
         where v.tenant_id = _tenant and v.ean = any(_codes) limit 1;
        if _pid is null then
          select p.id into _pid from public.produtos p
           where p.tenant_id = _tenant and (p.ean = any(_codes) or p.codigo_barras = any(_codes)) limit 1;
        end if;
      else
        select p.id into _pid from public.produtos p
         where p.tenant_id = _tenant and coalesce(p.ativo, true)
           and lower(btrim(p.nome)) = lower(_nome) limit 1;
      end if;

      _novo_produto := (_pid is null);

      if _novo_produto then
        -- SKU: o primeiro da planilha que ainda não exista na loja
        _sku := null;
        for _v in select * from jsonb_array_elements(_p->'variantes') loop
          _sku := nullif(btrim(_v->>'sku'), '');
          if _sku is not null and not exists (
            select 1 from public.produtos where tenant_id = _tenant and lower(sku) = lower(_sku)
          ) then exit; end if;
          _sku := null;
        end loop;
        _ean_prod := _codes[1];

        insert into public.produtos (
          tenant_id, loja_id, ativo, nome, sku, ean, codigo_barras,
          preco_venda, preco_custo, categoria_id, marca
        ) values (
          _tenant, _loja, true, _nome, _sku, _ean_prod, _ean_prod,
          _preco, _custo, _cat, _marca
        ) returning id into _pid;
        _c_prod := 1;
      else
        update public.produtos set
          preco_venda  = _preco,
          preco_custo  = _custo,
          categoria_id = coalesce(_cat, categoria_id),
          marca        = coalesce(_marca, marca)
        where id = _pid and tenant_id = _tenant;
        _c_upd := 1;
      end if;

      -- 2) variações
      for _v in select * from jsonb_array_elements(_p->'variantes') loop
        _est := coalesce((_v->>'estoque')::int, 0);
        _min := nullif(_v->>'minimo', '')::int;
        _cod := nullif(btrim(_v->>'codigo'), '');
        _tam := nullif(btrim(_v->>'tamanho'), '');
        _cor := nullif(btrim(_v->>'cor'), '');

        if _est = 0 then
          _c_ign := _c_ign + 1;
          continue;
        end if;

        _vid := null;
        if not _novo_produto then
          if _cod is not null then
            select id into _vid from public.produto_variantes
             where tenant_id = _tenant and ean = _cod limit 1;
            -- produto antigo (uma só variação) identificado pelo código do produto
            if _vid is null and exists (
              select 1 from public.produtos where id = _pid and (ean = _cod or codigo_barras = _cod)
            ) then
              select id into _vid from public.produto_variantes
               where produto_id = _pid and coalesce(ativo, true) order by created_at limit 1;
            end if;
          else
            select id into _vid from public.produto_variantes
             where produto_id = _pid and coalesce(ativo, true)
               and lower(coalesce(tamanho, '')) = lower(coalesce(_tam, ''))
               and lower(coalesce(cor, '')) = lower(coalesce(_cor, '')) limit 1;
          end if;
        end if;

        if _vid is not null then
          if _min is not null then
            update public.produto_variantes set estoque_minimo = _min where id = _vid;
          end if;
          continue;
        end if;

        insert into public.produto_variantes (
          tenant_id, produto_id, nome, cor, tamanho, estoque, estoque_minimo, ativo, ean
        ) values (
          _tenant, _pid,
          coalesce(nullif(concat_ws(' / ', _tam, _cor), ''), 'Padrão'),
          _cor, _tam, _est, coalesce(_min, 0), true, _cod
        ) returning id into _vid;
        _c_var := _c_var + 1;

        if not _etiquetar then
          update public.produto_variantes set etiquetas_pendentes = 0 where id = _vid;
        end if;

        if _loja is not null then
          insert into public.movimentacoes_estoque (
            tenant_id, loja_id, variante_id, tipo, quantidade, motivo, created_by
          ) values (
            _tenant, _loja, _vid, 'entrada', _est, 'Estoque inicial da importação', _uid
          );
        end if;
      end loop;

      -- produto novo sem nenhuma variação com estoque: desfaz (não cadastra produto com estoque zero)
      if _novo_produto and _c_var = 0 then
        raise exception 'SEM_ESTOQUE';
      end if;

      _t_prod := _t_prod + _c_prod;
      _t_var := _t_var + _c_var;
      _t_upd := _t_upd + _c_upd;
      _t_ign := _t_ign + _c_ign;
    exception when others then
      if sqlerrm = 'SEM_ESTOQUE' then
        _t_ign := _t_ign + coalesce(jsonb_array_length(_p->'variantes'), 0);
      else
        _erros := _erros || jsonb_build_array(jsonb_build_object(
          'nome', _p->>'nome',
          'linhas', (select coalesce(jsonb_agg(x->'linha'), '[]'::jsonb) from jsonb_array_elements(_p->'variantes') x),
          'motivo', sqlerrm
        ));
      end if;
    end;
  end loop;

  return jsonb_build_object(
    'produtos_novos', _t_prod,
    'variacoes_novas', _t_var,
    'atualizados', _t_upd,
    'ignorados_sem_estoque', _t_ign,
    'erros', _erros
  );
end;
$$;

revoke all on function public.importar_produtos_planilha(jsonb, boolean) from public, anon;
grant execute on function public.importar_produtos_planilha(jsonb, boolean) to authenticated;

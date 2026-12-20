-- Opções por automação (Editar): respeitar horário permitido / pular quem comprou hoje.
-- Limite diário passa a vir de tenants.settings.envio.limite_dia (padrão 200).
ALTER TABLE public.automacoes ADD COLUMN IF NOT EXISTS opcoes jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.fila_mensagens ADD COLUMN IF NOT EXISTS ignora_horario boolean NOT NULL DEFAULT false;

DO $$
DECLARE d text; n text;
BEGIN
  d := pg_get_functiondef('public.fn_enfileirar_auto(uuid,uuid,uuid,text,text,text,jsonb)'::regprocedure);
  n := replace(d, 'IF v_hoje >= 150 THEN RETURN false; END IF;',
    'IF v_hoje >= coalesce((SELECT (settings->''envio''->>''limite_dia'')::int FROM public.tenants WHERE id = _tenant), 200) THEN RETURN false; END IF;
  IF coalesce((SELECT (opcoes->>''pular_comprou_hoje'')::boolean FROM public.automacoes WHERE id = _auto), false)
     AND EXISTS (SELECT 1 FROM public.vendas v WHERE v.tenant_id = _tenant AND v.cliente_id = _cliente AND v.status NOT IN (''cancelada'',''cancelado'')
                 AND v.created_at >= date_trunc(''day'', now() AT TIME ZONE ''America/Sao_Paulo'') AT TIME ZONE ''America/Sao_Paulo'')
  THEN RETURN false; END IF;');
  n := replace(n, 'INSERT INTO public.fila_mensagens (tenant_id, cliente_id, telefone, mensagem, prioridade, status, agendado_para)
  VALUES (_tenant, _cliente, public.fn_fmt_telefone(c.whatsapp), v_msg, 0, ''pendente'', public.fn_proximo_horario_envio(now()))',
    'INSERT INTO public.fila_mensagens (tenant_id, cliente_id, telefone, mensagem, prioridade, status, agendado_para, ignora_horario)
  VALUES (_tenant, _cliente, public.fn_fmt_telefone(c.whatsapp), v_msg, 0, ''pendente'',
    CASE WHEN coalesce((SELECT (opcoes->>''respeitar_horario'')::boolean FROM public.automacoes WHERE id = _auto), true) THEN public.fn_proximo_horario_envio(now()) ELSE now() END,
    NOT coalesce((SELECT (opcoes->>''respeitar_horario'')::boolean FROM public.automacoes WHERE id = _auto), true))');
  IF n = d OR position('ignora_horario' in n) = 0 OR position('pular_comprou_hoje' in n) = 0 THEN
    RAISE EXCEPTION 'fn_enfileirar_auto: trechos esperados não encontrados';
  END IF;
  EXECUTE n;
END $$;

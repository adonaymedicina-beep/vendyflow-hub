
-- helper: raises if tenant plan does not include feature
CREATE OR REPLACE FUNCTION public.fn_require_feature(_tenant_id uuid, _feature text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _tenant_id IS NULL THEN
    RAISE EXCEPTION 'tenant_id obrigatório para validar plano';
  END IF;
  IF NOT public.check_feature(_tenant_id, _feature) THEN
    RAISE EXCEPTION 'Recurso "%" não disponível no plano atual. Faça upgrade para liberar.', _feature
      USING ERRCODE = 'check_violation';
  END IF;
END;
$$;

-- multi_loja: bloqueia INSERT de loja adicional sem o recurso
CREATE OR REPLACE FUNCTION public.fn_enforce_multi_loja()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _count int;
BEGIN
  SELECT count(*) INTO _count FROM public.lojas WHERE tenant_id = NEW.tenant_id;
  IF _count >= 1 THEN
    PERFORM public.fn_require_feature(NEW.tenant_id, 'multi_loja');
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_enforce_multi_loja ON public.lojas;
CREATE TRIGGER trg_enforce_multi_loja
BEFORE INSERT ON public.lojas
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_multi_loja();

-- fidelidade
CREATE OR REPLACE FUNCTION public.fn_enforce_fidelidade()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.fn_require_feature(NEW.tenant_id, 'fidelidade');
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_enforce_fidelidade_mov ON public.fidelidade_movimentos;
CREATE TRIGGER trg_enforce_fidelidade_mov BEFORE INSERT ON public.fidelidade_movimentos
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_fidelidade();

DROP TRIGGER IF EXISTS trg_enforce_fidelidade_cfg ON public.fidelidade_config;
CREATE TRIGGER trg_enforce_fidelidade_cfg BEFORE INSERT ON public.fidelidade_config
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_fidelidade();

-- malinha
CREATE OR REPLACE FUNCTION public.fn_enforce_malinha()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _tid uuid;
BEGIN
  IF TG_TABLE_NAME = 'malinhas' THEN
    _tid := NEW.tenant_id;
  ELSE
    SELECT tenant_id INTO _tid FROM public.malinhas WHERE id = NEW.malinha_id;
  END IF;
  PERFORM public.fn_require_feature(_tid, 'malinha');
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_enforce_malinhas ON public.malinhas;
CREATE TRIGGER trg_enforce_malinhas BEFORE INSERT ON public.malinhas
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_malinha();
DROP TRIGGER IF EXISTS trg_enforce_malinha_itens ON public.malinha_itens;
CREATE TRIGGER trg_enforce_malinha_itens BEFORE INSERT ON public.malinha_itens
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_malinha();

-- lubot
CREATE OR REPLACE FUNCTION public.fn_enforce_lubot()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.fn_require_feature(NEW.tenant_id, 'lubot_vendas_wpp');
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_enforce_lubot_conv ON public.lubot_conversas;
CREATE TRIGGER trg_enforce_lubot_conv BEFORE INSERT ON public.lubot_conversas
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_lubot();
DROP TRIGGER IF EXISTS trg_enforce_lubot_cfg ON public.lubot_config;
CREATE TRIGGER trg_enforce_lubot_cfg BEFORE INSERT ON public.lubot_config
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_lubot();

-- campanhas / automacoes_marketing
CREATE OR REPLACE FUNCTION public.fn_enforce_campanhas()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.fn_require_feature(NEW.tenant_id, 'campanhas');
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_enforce_campanhas ON public.campanhas;
CREATE TRIGGER trg_enforce_campanhas BEFORE INSERT ON public.campanhas
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_campanhas();
DROP TRIGGER IF EXISTS trg_enforce_automacoes_mkt ON public.automacoes_marketing;
CREATE TRIGGER trg_enforce_automacoes_mkt BEFORE INSERT ON public.automacoes_marketing
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_campanhas();

-- zapi_propria
CREATE OR REPLACE FUNCTION public.fn_enforce_zapi()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.fn_require_feature(NEW.tenant_id, 'zapi_propria');
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS trg_enforce_zapi ON public.configuracoes_zapi;
CREATE TRIGGER trg_enforce_zapi BEFORE INSERT ON public.configuracoes_zapi
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_zapi();

-- ============ FASE 5: LIMITES RESTANTES ============

-- 5.1 Automações: limite por plano
INSERT INTO public.feature_flags(plan, feature, enabled, limit_value) VALUES
  ('trial','automacoes_limit',true,3),
  ('starter','automacoes_limit',true,3),
  ('profissional','automacoes_limit',true,20),
  ('empresarial','automacoes_limit',true,NULL)
ON CONFLICT (plan, feature) DO UPDATE SET enabled=EXCLUDED.enabled, limit_value=EXCLUDED.limit_value;

CREATE OR REPLACE FUNCTION public.fn_enforce_automacoes_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _limit int; _count int;
BEGIN
  _limit := public.get_feature_limit(NEW.tenant_id, 'automacoes_limit');
  IF _limit IS NULL OR _limit < 0 THEN RETURN NEW; END IF;
  SELECT COUNT(*) INTO _count FROM public.automacoes WHERE tenant_id = NEW.tenant_id;
  IF _count >= _limit THEN
    RAISE EXCEPTION 'Limite de automações do plano atingido (%). Faça upgrade.', _limit USING ERRCODE='check_violation';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_enforce_automacoes_limit ON public.automacoes;
CREATE TRIGGER trg_enforce_automacoes_limit BEFORE INSERT ON public.automacoes
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_automacoes_limit();

-- 5.2 Lojas: limite explícito por plano
INSERT INTO public.feature_flags(plan, feature, enabled, limit_value) VALUES
  ('trial','lojas_limit',true,1),
  ('starter','lojas_limit',true,1),
  ('profissional','lojas_limit',true,3),
  ('empresarial','lojas_limit',true,NULL)
ON CONFLICT (plan, feature) DO UPDATE SET enabled=EXCLUDED.enabled, limit_value=EXCLUDED.limit_value;

CREATE OR REPLACE FUNCTION public.fn_enforce_lojas_limit()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _limit int; _count int;
BEGIN
  _limit := public.get_feature_limit(NEW.tenant_id, 'lojas_limit');
  IF _limit IS NULL OR _limit < 0 THEN RETURN NEW; END IF;
  SELECT COUNT(*) INTO _count FROM public.lojas WHERE tenant_id = NEW.tenant_id;
  IF _count >= _limit THEN
    RAISE EXCEPTION 'Limite de lojas do plano atingido (%). Faça upgrade.', _limit USING ERRCODE='check_violation';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_enforce_lojas_limit ON public.lojas;
CREATE TRIGGER trg_enforce_lojas_limit BEFORE INSERT ON public.lojas
FOR EACH ROW EXECUTE FUNCTION public.fn_enforce_lojas_limit();

-- ============ FASE 6: search_path em funções SECURITY DEFINER ============

ALTER FUNCTION public.get_admin_dashboard_metrics() SET search_path = public;
ALTER FUNCTION public.job_limpeza_sistema() SET search_path = public;
ALTER FUNCTION public.check_rate_limit(text,int,int) SET search_path = public;
ALTER FUNCTION public.encrypt_sensitive_data(text) SET search_path = public;
ALTER FUNCTION public.decrypt_sensitive_data(text) SET search_path = public;
ALTER FUNCTION public.fn_processar_aniversariantes_dia() SET search_path = public;
ALTER FUNCTION public.fn_encrypt_zapi_tokens() SET search_path = public;
ALTER FUNCTION public.check_trial_expiry() SET search_path = public;
ALTER FUNCTION public.process_estoque_inteligente() SET search_path = public;
ALTER FUNCTION public.recalculate_crm_rfv() SET search_path = public;
ALTER FUNCTION public.check_payment_due() SET search_path = public;
ALTER FUNCTION public.auto_cancel_tenants() SET search_path = public;
ALTER FUNCTION public.log_audit_action(uuid,text,text,text,jsonb) SET search_path = public;
ALTER FUNCTION public.fn_processar_comissao_venda() SET search_path = public;
ALTER FUNCTION public.purge_canceled_data() SET search_path = public;
ALTER FUNCTION public.is_superadmin() SET search_path = public;
ALTER FUNCTION public.update_updated_at_column() SET search_path = public;
ALTER FUNCTION public.get_feature_limit(uuid,text) SET search_path = public;
ALTER FUNCTION public.seed_default_impostos(uuid) SET search_path = public;
ALTER FUNCTION public.my_role() SET search_path = public;
ALTER FUNCTION public.get_active_tenant_count() SET search_path = public;
ALTER FUNCTION public.check_feature(uuid,text) SET search_path = public;
ALTER FUNCTION public.fn_gerar_contas_receber_venda() SET search_path = public;
ALTER FUNCTION public.fn_agendar_automacao_pos_venda() SET search_path = public;
ALTER FUNCTION public.fn_atualizar_saldo_credito() SET search_path = public;
ALTER FUNCTION public.process_tenant_lifecycle() SET search_path = public;
ALTER FUNCTION public.set_updated_at() SET search_path = public;
ALTER FUNCTION public.handle_updated_at_crm() SET search_path = public;
ALTER FUNCTION public.generate_referral_code() SET search_path = public;
ALTER FUNCTION public.generate_ean13() SET search_path = public;
ALTER FUNCTION public.fn_atualizar_nivel_cliente() SET search_path = public;
ALTER FUNCTION public.check_nps_detrator() SET search_path = public;
ALTER FUNCTION public.fn_processar_fidelidade_venda() SET search_path = public;
ALTER FUNCTION public.fn_notify_waitlist_on_cancel() SET search_path = public;

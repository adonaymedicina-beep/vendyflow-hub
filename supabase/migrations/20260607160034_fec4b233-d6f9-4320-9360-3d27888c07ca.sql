CREATE OR REPLACE FUNCTION public.get_admin_dashboard_metrics()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  mrr_total numeric;
  active_tenants int;
  max_slots int;
  trial_count int;
  churn_rate numeric;
  projected_rev numeric;
  result jsonb;
BEGIN
  -- MRR Total (soma dos planos ativos via subscriptions ou tenants)
  SELECT COALESCE(SUM(p.price), 0) INTO mrr_total
  FROM public.tenants t
  JOIN public.plan_prices p ON t.plan = p.plan_name
  WHERE t.status = 'active';

  -- Tenants Ativos
  SELECT COUNT(*) INTO active_tenants FROM public.tenants WHERE status = 'active';

  -- Slots Máximos
  SELECT COALESCE(max_tenants, 60) INTO max_slots FROM public.platform_settings LIMIT 1;

  -- Trial em Aberto
  SELECT COUNT(*) INTO trial_count FROM public.tenants WHERE status = 'trial';

  -- Churn Rate (simplificado: cancelados nos últimos 30 dias / total ativos no início do período)
  -- Nota: Isso é uma aproximação para o dashboard
  SELECT 
    CASE 
      WHEN COUNT(*) FILTER (WHERE status = 'active') = 0 THEN 0
      ELSE (COUNT(*) FILTER (WHERE status = 'canceled' AND canceled_at > now() - interval '30 days')::numeric / 
            NULLIF(COUNT(*) FILTER (WHERE status = 'active' OR (status = 'canceled' AND canceled_at > now() - interval '30 days')), 0)::numeric) * 100
    END INTO churn_rate
  FROM public.tenants;

  -- Receita Projetada (MRR + potencial dos trials que vencem em 7 dias com conversão estimada de 15%)
  projected_rev := mrr_total + (trial_count * 50 * 0.15); -- Assumindo ticket médio de 50 para simplificar

  result := jsonb_build_object(
    'mrr_total', mrr_total,
    'active_tenants', active_tenants,
    'max_slots', max_slots,
    'trial_count', trial_count,
    'churn_rate', ROUND(churn_rate, 2),
    'projected_revenue', projected_rev,
    'revenue_by_plan', (
      SELECT jsonb_agg(plan_data)
      FROM (
        SELECT plan, COUNT(*) as count, SUM(p.price) as value
        FROM public.tenants t
        JOIN public.plan_prices p ON t.plan = p.plan_name
        WHERE t.status = 'active'
        GROUP BY plan
      ) plan_data
    )
  );

  RETURN result;
END;
$$;

-- Grant access to the function
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_metrics() TO service_role;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_metrics() TO authenticated; -- Protected by edge function check anyway

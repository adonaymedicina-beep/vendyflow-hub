-- Trial passa a ter as MESMAS features do Starter
DELETE FROM public.feature_flags WHERE plan = 'trial';

INSERT INTO public.feature_flags (plan, feature, enabled, limit_value)
SELECT 'trial', feature, enabled, limit_value
FROM public.feature_flags
WHERE plan = 'starter';

ALTER TABLE public.onboarding_steps DROP CONSTRAINT IF EXISTS onboarding_steps_step_check;
ALTER TABLE public.onboarding_steps ADD CONSTRAINT onboarding_steps_step_check
  CHECK (step = ANY (ARRAY['store_data','first_product','payment','pdv_tour','team','whatsapp','choose_plan']));

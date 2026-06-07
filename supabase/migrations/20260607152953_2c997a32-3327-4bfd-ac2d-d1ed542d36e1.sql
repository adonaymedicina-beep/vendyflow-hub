-- Financial records per store
ALTER TABLE public.lancamentos_financeiros ADD COLUMN IF NOT EXISTS loja_id UUID REFERENCES public.lojas(id);

-- Update existing records with principal store if possible
DO $$
DECLARE
    main_loja_id UUID;
BEGIN
    SELECT id INTO main_loja_id FROM public.lojas WHERE is_principal = true LIMIT 1;
    
    IF main_loja_id IS NOT NULL THEN
        UPDATE public.lancamentos_financeiros SET loja_id = main_loja_id WHERE loja_id IS NULL;
    END IF;
END $$;

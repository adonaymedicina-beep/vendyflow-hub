REVOKE ALL ON FUNCTION public.cancelar_venda_completo(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancelar_venda_completo(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.cancelar_venda_completo(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.cancelar_venda_completo(uuid) TO service_role;

REVOKE ALL ON FUNCTION public.gerar_folha_pagamento(uuid, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.gerar_folha_pagamento(uuid, integer, integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.gerar_folha_pagamento(uuid, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.gerar_folha_pagamento(uuid, integer, integer) TO service_role;
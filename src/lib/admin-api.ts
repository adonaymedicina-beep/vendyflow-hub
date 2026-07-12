/**
 * VENDY360-DOC — API do Admin
 * Arquivo: src/lib/admin-api.ts
 *
 * Cliente para o painel super admin.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { supabase } from "@/integrations/supabase/client";

export async function callAdminApi(action: string, payload: any = {}) {
  const { data, error } = await supabase.functions.invoke("platform-admin", {
    body: { action, payload },
  });

  if (error) {
    console.error(`Error calling admin api (${action}):`, error);
    throw error;
  }

  return data;
}

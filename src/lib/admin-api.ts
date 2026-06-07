import { supabase } from "@/integrations/supabase/client";

export async function callAdminApi(action: string, payload: any = {}) {
  const { data, error } = await supabase.functions.invoke('platform-admin', {
    body: { action, payload }
  });

  if (error) {
    console.error(`Error calling admin api (${action}):`, error);
    throw error;
  }

  return data;
}

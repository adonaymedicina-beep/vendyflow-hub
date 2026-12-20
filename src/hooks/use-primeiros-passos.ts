/**
 * Primeiro uso — estado dos 6 passos, calculado sozinho a partir dos dados reais.
 */
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

export type PassoId = "loja" | "clientes" | "produtos" | "pix" | "whatsapp" | "meta";

export interface Passo {
  id: PassoId;
  titulo: string;
  desc: string;
  feito: boolean;
}

export function usePrimeirosPassos() {
  const { tenantId } = useTenant();
  return useQuery({
    queryKey: ["primeiros-passos", tenantId],
    enabled: !!tenantId,
    queryFn: async (): Promise<Passo[]> => {
      const cnt = async (tabela: string) => {
        const { count } = await (supabase as any)
          .from(tabela)
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenantId!);
        return count ?? 0;
      };
      const [lojaRes, nClientes, nProdutos, tenantRes, zap, nMetas] = await Promise.all([
        supabase
          .from("lojas")
          .select("endereco, telefone_contato")
          .eq("tenant_id", tenantId!)
          .order("is_principal", { ascending: false })
          .limit(1)
          .maybeSingle(),
        cnt("clientes"),
        cnt("produtos"),
        supabase.from("tenants").select("settings").eq("id", tenantId!).maybeSingle(),
        (supabase.rpc as any)("fn_tenant_tem_whatsapp", { _tenant: tenantId }),
        cnt("metas"),
      ]);
      const end: any = lojaRes.data?.endereco;
      const lojaOk =
        !!(end && (end.cidade || end.logradouro || end.rua)) || !!lojaRes.data?.telefone_contato;
      const pix = String((tenantRes.data?.settings as any)?.pix?.chave ?? "").trim();
      return [
        { id: "loja", titulo: "Dados da loja", desc: "Nome, endereço e logo", feito: lojaOk },
        {
          id: "clientes",
          titulo: "Importar clientes",
          desc: nClientes ? `${nClientes} clientes cadastradas` : "Traga sua lista de clientes",
          feito: nClientes > 0,
        },
        {
          id: "produtos",
          titulo: "Cadastrar produtos",
          desc: nProdutos ? `${nProdutos} produtos cadastrados` : "As peças que você vende",
          feito: nProdutos > 0,
        },
        {
          id: "pix",
          titulo: "Adicionar chave PIX",
          desc: "Para cobrar no PDV com QR Code",
          feito: pix.length > 0,
        },
        {
          id: "whatsapp",
          titulo: "Conectar o WhatsApp",
          desc: "Para mensagens automáticas e relatórios",
          feito: zap?.data === true,
        },
        {
          id: "meta",
          titulo: "Definir a meta do mês",
          desc: "Para acompanhar o ritmo no dia a dia",
          feito: nMetas > 0,
        },
      ];
    },
  });
}

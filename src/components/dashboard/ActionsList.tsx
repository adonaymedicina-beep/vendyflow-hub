import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

export function ActionsList() {
  const { tenantId } = useTenant();

  const { data: acoes = [], isLoading } = useQuery({
    queryKey: ["dashboard-acoes", tenantId],
    enabled: !!tenantId,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: 120 * 1000,
    queryFn: async () => {
      const resultado: {
        emoji: string;
        bg: string;
        title: string;
        desc: string;
        link: string;
        href: string;
        isEmpty?: boolean;
      }[] = [];

      const corte45 = new Date(Date.now() - 45 * 86400000).toISOString();
      const { count: inativos } = await supabase
        .from("clientes")
        .select("id", { count: "exact", head: true })
        .eq("tenant_id", tenantId!)
        .lt("ultima_compra", corte45);

      if ((inativos ?? 0) > 0) {
        resultado.push({
          emoji: "👥",
          bg: "#FFF7ED",
          title: `${inativos} cliente${(inativos ?? 0) > 1 ? "s" : ""} sem comprar`,
          desc: "há mais de 45 dias",
          link: "Criar campanha →",
          href: "/app/campanhas",
        });
      }

      const { count: ruptura } = await supabase
        .from("produto_variantes")
        .select("id", { count: "exact", head: true })
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .lte("estoque", 3)
        .gte("estoque", 0);

      if ((ruptura ?? 0) > 0) {
        resultado.push({
          emoji: "📦",
          bg: "#FEF2F2",
          title: `${ruptura} produto${(ruptura ?? 0) > 1 ? "s" : ""} com estoque crítico`,
          desc: "Abaixo de 3 unidades",
          link: "Ver estoque →",
          href: "/app/estoque-inteligente",
        });
      }

      // R-02: enum 'vencido' é fonte da verdade
      const { count: inadimplentes } = await supabase
        .from("crediario_parcelas")
        .select("id", { count: "exact", head: true })
        .eq("tenant_id", tenantId!)
        .eq("status", "vencido");

      if ((inadimplentes ?? 0) > 0) {
        resultado.push({
          emoji: "💳",
          bg: "#FEF2F2",
          title: `${inadimplentes} parcela${(inadimplentes ?? 0) > 1 ? "s" : ""} vencida${(inadimplentes ?? 0) > 1 ? "s" : ""}`,
          desc: "Crediário em atraso",
          link: "Cobrar agora →",
          href: "/app/financeiro/crediario",
        });
      }

      if (resultado.length === 0) {
        resultado.push({
          emoji: "",
          bg: "transparent",
          title: "Tudo em ordem",
          desc: "Nenhuma ação urgente no momento",
          link: "Ver CRM →",
          href: "/app/crm",
          isEmpty: true,
        });
      }

      return resultado;
    },
  });

  return (
    <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-4 flex flex-col">
      <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mb-3">
        Ações necessárias
      </div>
      <div className="flex flex-col gap-3 flex-1">
        {isLoading ? (
          <div className="text-[11px] text-[#9CA3AF] py-2">Carregando...</div>
        ) : (
          acoes.map((it, i) => (
            <div key={i} className="flex items-start gap-2.5">
              {!it.isEmpty && (
                <div
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-[14px] shrink-0"
                  style={{ background: it.bg }}
                >
                  {it.emoji}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-[12px] font-bold text-[#0D1117]">{it.title}</div>
                <div className="text-[10.5px] text-[#6B7280]">{it.desc}</div>
                <Link to={it.href} className="text-[11px] font-bold text-[#1A56DB] hover:underline">
                  {it.link}
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
      <Link
        to="/app/crm"
        search={{ tipo: undefined, cliente_id: undefined }}
        className="mt-3 text-center text-[11.5px] font-bold text-[#1A56DB] hover:underline"
      >
        Ver todas as ações →
      </Link>
    </div>
  );
}

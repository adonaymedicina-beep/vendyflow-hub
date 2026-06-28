import { IconMessageCircle, IconUsers } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

export function InactiveClients() {
  const { tenantId } = useTenant();

  const { data: inativos = [], isLoading } = useQuery({
    queryKey: ["dashboard-clientes-inativos", tenantId],
    enabled: !!tenantId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const corte = new Date(Date.now() - 45 * 86400000).toISOString();
      const { data } = await supabase
        .from("clientes")
        .select("id, nome, ultima_compra")
        .eq("tenant_id", tenantId!)
        .lt("ultima_compra", corte)
        .order("ultima_compra", { ascending: true })
        .limit(5);
      return data ?? [];
    },
  });

  return (
    <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-4 flex flex-col">
      <div className="text-xs font-semibold uppercase tracking-wider text-[#6B7280] mb-3">
        Clientes inativos
      </div>

      <div className="flex items-center gap-2.5 mb-3">
        <div className="h-8 w-8 rounded-lg bg-[#EBF5FF] flex items-center justify-center">
          <IconUsers className="text-[#1A56DB]" size={16} />
        </div>
        <div>
          <div className="text-[24px] font-extrabold text-[#0D1117] leading-none">
            {isLoading ? "—" : inativos.length}
          </div>
          <div className="text-[10.5px] text-[#6B7280] mt-0.5">há mais de 45 dias</div>
        </div>
      </div>

      <div className="flex-1">
        {isLoading ? (
          <div className="py-4 text-center text-xs text-[#9CA3AF]">Carregando...</div>
        ) : inativos.length === 0 ? (
          <div className="py-4 text-center text-xs text-[#9CA3AF]">
            Nenhum cliente inativo no momento
          </div>
        ) : (
          inativos.map((c: any) => (
            <div
              key={c.id}
              className="flex items-center justify-between py-2 border-b border-[#F3F4F6] last:border-b-0"
            >
              <div className="min-w-0">
                <div className="text-[12px] font-semibold text-[#0D1117] truncate">{c.nome}</div>
                <div className="text-xs text-[#6B7280]">
                  Última compra:{" "}
                  {c.ultima_compra
                    ? new Date(c.ultima_compra).toLocaleDateString("pt-BR")
                    : "—"}
                </div>
              </div>
              <button className="h-6 w-6 rounded-md flex items-center justify-center text-[#1A56DB] hover:bg-[#EBF5FF]">
                <IconMessageCircle className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      <IconLink
        to="/app/crm"
        className="mt-3 text-center text-[11.5px] font-semibold text-[#1A56DB] hover:underline"
      >
        Ver todos →
      </IconLink>
    </div>
  );
}

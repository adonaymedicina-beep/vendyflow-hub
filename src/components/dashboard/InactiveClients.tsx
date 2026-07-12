import { MessageCircle, Users } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

export function InactiveClients() {
  const { tenantId } = useTenant();

  const { data: inativos = [], isLoading } = useQuery({
    queryKey: ["dashboard-clientes-inativos", tenantId],
    enabled: !!tenantId,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
    refetchInterval: 120 * 1000,
    queryFn: async () => {
      const corte = new Date(Date.now() - 45 * 86400000).toISOString();
      const { data } = await supabase
        .from("clientes")
        .select("id, nome, ultima_compra, whatsapp")
        .eq("tenant_id", tenantId!)
        .lt("ultima_compra", corte)
        .order("ultima_compra", { ascending: true })
        .limit(5);
      return data ?? [];
    },
  });

  return (
    <div className="rounded-[14px] border border-[#E5E7EB] bg-white p-4 flex flex-col">
      <div className="text-[10px] font-bold uppercase tracking-wider text-[#6B7280] mb-3">
        Clientes inativos
      </div>

      <div className="flex items-center gap-2.5 mb-3">
        <div className="h-8 w-8 rounded-lg bg-[#EBF5FF] flex items-center justify-center">
          <Users className="h-4 w-4 text-[#1A56DB]" />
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
          <div className="py-4 text-center text-[11px] text-[#9CA3AF]">Carregando...</div>
        ) : inativos.length === 0 ? (
          <div className="py-4 text-center text-[11px] text-[#9CA3AF]">
            Nenhum cliente inativo no momento
          </div>
        ) : (
          inativos.map((c: any) => (
            <div
              key={c.id}
              className="flex items-center justify-between py-2 border-b border-[#F3F4F6] last:border-b-0"
            >
              <div className="min-w-0">
                <div className="text-[12px] font-bold text-[#0D1117] truncate">{c.nome}</div>
                <div className="text-[10px] text-[#6B7280]">
                  Última compra:{" "}
                  {c.ultima_compra ? new Date(c.ultima_compra).toLocaleDateString("pt-BR") : "—"}
                </div>
              </div>
              <button
                type="button"
                title={
                  c.whatsapp
                    ? `Reativar via WhatsApp: ${c.whatsapp}`
                    : "Cliente sem WhatsApp cadastrado"
                }
                disabled={!c.whatsapp}
                onClick={() => {
                  const digits = String(c.whatsapp || "").replace(/\D/g, "");
                  if (!digits) {
                    toast.error("Cliente sem WhatsApp cadastrado.");
                    return;
                  }
                  const numero = digits.length <= 11 ? `55${digits}` : digits;
                  const texto = encodeURIComponent(
                    `Olá ${c.nome?.split(" ")[0] || ""}! Sentimos sua falta por aqui. Que tal dar uma passada para conferir as novidades?`,
                  );
                  window.open(
                    `https://wa.me/${numero}?text=${texto}`,
                    "_blank",
                    "noopener,noreferrer",
                  );
                }}
                className="h-6 w-6 rounded-md flex items-center justify-center text-[#1A56DB] hover:bg-[#EBF5FF] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <MessageCircle className="h-3.5 w-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      <Link
        to="/app/crm"
        search={{ tipo: undefined, cliente_id: undefined }}
        className="mt-3 text-center text-[11.5px] font-bold text-[#1A56DB] hover:underline"
      >
        Ver todos →
      </Link>
    </div>
  );
}

import { Link } from "@tanstack/react-router";
import { Bell, Search } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

/** Barra do topo (desktop): busca rápida (Ctrl K) e sino de alertas. */
export function TopBar() {
  const { tenantId } = useTenant();
  const { data: abertos = 0 } = useQuery({
    queryKey: ["alertas-abertos", tenantId],
    enabled: !!tenantId,
    refetchInterval: 120000,
    queryFn: async () => {
      const { count } = await supabase
        .from("alertas_cliente")
        .select("id", { count: "exact", head: true })
        .eq("tenant_id", tenantId!)
        .eq("resolvido", false);
      return count ?? 0;
    },
  });
  const abrirBusca = () =>
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true }));
  return (
    <div className="hidden lg:flex justify-end items-center gap-3 mb-4">
      <button
        type="button"
        onClick={abrirBusca}
        className="flex items-center gap-2 h-9 min-w-[300px] px-3 rounded-lg border border-[#E4E7EC] bg-white text-[13px] text-[#667085] hover:border-[#D0D5DD]"
      >
        <Search className="w-[15px] h-[15px]" />
        <span className="flex-1 text-left">Buscar cliente, produto ou venda</span>
        <span className="text-xs border border-[#E4E7EC] rounded px-1.5">Ctrl K</span>
      </button>
      <Link
        to="/app/alertas"
        aria-label="Alertas"
        className="relative w-9 h-9 rounded-lg border border-[#E4E7EC] bg-white flex items-center justify-center text-[#344054] hover:border-[#D0D5DD]"
      >
        <Bell className="w-[17px] h-[17px]" />
        {abertos > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#1A56DB] text-white text-[11px] font-semibold flex items-center justify-center">
            {abertos > 99 ? "99+" : abertos}
          </span>
        )}
      </Link>
    </div>
  );
}

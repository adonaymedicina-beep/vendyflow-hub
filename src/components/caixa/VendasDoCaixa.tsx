/**
 * Vendas do caixa com detalhe: quem comprou, o que comprou, como pagou.
 * Usado no caixa aberto (lista do turno) e no histórico (por dia).
 */
import * as React from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { cn } from "@/lib/utils";
import {
  descreverItens,
  descreverPagamentos,
  resumirVendas,
  type VendaCaixa,
} from "@/lib/caixa-vendas";

const rs = (cents: number) =>
  `R$ ${((cents || 0) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const horaDe = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/** Campos para buscar junto com cada venda do caixa. */
export const SELECT_VENDA_CAIXA =
  "id, total, subtotal, desconto, status, created_at, cliente_id, vendedor_id, clientes(nome, created_at), pagamentos_venda(forma_pagamento, valor, parcelas, status), itens_venda(quantidade, total, produtos(nome), produto_variantes(tamanho, cor))";

export function useVendedorasCaixa() {
  const { tenantId } = useTenant();
  return useQuery({
    queryKey: ["caixa-vendedoras", tenantId],
    enabled: !!tenantId,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data } = await supabase
        .from("funcionarios")
        .select("id, nome")
        .eq("tenant_id", tenantId!);
      return (data ?? []) as { id: string; nome: string }[];
    },
  });
}

/** Vendas de um ou mais caixas (todas as sessões de um dia). */
export function useVendasDosCaixas(sessaoIds: string[], enabled = true) {
  const { tenantId } = useTenant();
  const chave = [...sessaoIds].sort().join(",");
  return useQuery({
    queryKey: ["caixa-vendas-detalhe", tenantId, chave],
    enabled: enabled && !!tenantId && sessaoIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("vendas")
        .select(SELECT_VENDA_CAIXA)
        .eq("tenant_id", tenantId!)
        .in("sessao_id", sessaoIds)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as VendaCaixa[];
    },
  });
}

export function ResumoVendasCaixa({ vendas }: { vendas: VendaCaixa[] }) {
  const r = React.useMemo(() => resumirVendas(vendas), [vendas]);
  const cards: [string, string, string?][] = [
    ["Vendas", String(r.qtd), r.canceladas ? `${r.canceladas} cancelada(s)` : undefined],
    ["Total vendido", rs(r.total)],
    [
      "Clientes que compraram",
      String(r.clientesDistintas),
      r.clientesNovas ? `${r.clientesNovas} nova(s)` : undefined,
    ],
    ["Sem cliente", String(r.semCliente), "cliente avulso"],
    ["Ticket médio", rs(r.ticket)],
  ];
  return (
    <div data-testid="resumo-vendas-caixa" className="space-y-2">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[#E4E7EC] bg-[#E4E7EC] sm:grid-cols-3 lg:grid-cols-5">
        {cards.map(([l, v, sub]) => (
          <div key={l} className="min-w-0 bg-white px-3 py-2.5">
            <div className="text-xs text-[#475467]">{l}</div>
            <div className="truncate text-[15px] font-semibold text-[#101828]">{v}</div>
            {sub && <div className="truncate text-[11px] text-[#667085]">{sub}</div>}
          </div>
        ))}
      </div>
      {r.porForma.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#475467]">
          {r.porForma.map((f) => (
            <span key={f.forma}>
              {f.forma}: <b className="font-semibold text-[#101828]">{rs(f.valor)}</b>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function LinhaVendaCaixa({
  v,
  vendedoras,
  mostrarData,
  onCancelar,
}: {
  v: VendaCaixa;
  vendedoras: { id: string; nome: string }[];
  mostrarData?: boolean;
  onCancelar?: (id: string) => void;
}) {
  const cancelada = v.status === "cancelada";
  const vendedora = vendedoras.find((f) => f.id === v.vendedor_id)?.nome;
  const itens = descreverItens(v.itens_venda);
  const pagto = descreverPagamentos(v.pagamentos_venda, rs);
  return (
    <div className="flex items-start gap-4 py-3 text-sm" data-testid="linha-venda-caixa">
      <span className="w-12 shrink-0 pt-0.5 tabular-nums text-[#667085]">
        {mostrarData
          ? new Date(v.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })
          : horaDe(v.created_at)}
        {mostrarData && <div className="text-xs">{horaDe(v.created_at)}</div>}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 font-semibold">
          {v.cliente_id ? (
            <Link
              to="/app/crm/cliente/$id"
              params={{ id: v.cliente_id }}
              className="text-[#1A56DB] hover:underline"
            >
              {v.clientes?.nome || "Cliente"}
            </Link>
          ) : (
            <span className="text-[#101828]">Cliente avulso</span>
          )}
          <span className="text-xs font-normal text-[#667085]">
            Venda #{String(v.id).slice(0, 6)}
          </span>
          {cancelada && (
            <span className="rounded-full bg-[#FEF3F2] px-2 py-0.5 text-xs font-medium text-[#B42318]">
              Cancelada
            </span>
          )}
        </div>
        {itens && <div className="mt-0.5 text-[13px] text-[#344054]">{itens}</div>}
        <div className="mt-0.5 text-xs text-[#667085]">
          {[
            pagto,
            vendedora ? `Vendedora: ${vendedora}` : "",
            (v.desconto ?? 0) > 0 ? `desconto ${rs(v.desconto ?? 0)}` : "",
          ]
            .filter(Boolean)
            .join(" · ")}
        </div>
      </div>
      <span
        className={cn(
          "shrink-0 font-semibold tabular-nums",
          cancelada && "text-[#98A2B3] line-through",
        )}
      >
        {rs(v.total)}
      </span>
      {onCancelar && (
        <button
          type="button"
          disabled={cancelada}
          onClick={() => onCancelar(v.id)}
          className="shrink-0 rounded-md px-2.5 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-30"
        >
          Cancelar
        </button>
      )}
    </div>
  );
}

/** Painel do histórico: resumo + todas as vendas dos caixas do dia. */
export function PainelVendasDoDia({ sessaoIds }: { sessaoIds: string[] }) {
  const { data: vendas = [], isLoading, error } = useVendasDosCaixas(sessaoIds);
  const { data: vendedoras = [] } = useVendedorasCaixa();
  return (
    <div className="rounded-[14px] border bg-white p-4" data-testid="painel-vendas-dia">
      {isLoading ? (
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
        </div>
      ) : error ? (
        <p className="py-4 text-center text-sm text-red-600">
          Não foi possível carregar as vendas.
        </p>
      ) : vendas.length === 0 ? (
        <p className="py-4 text-center text-sm text-[#667085]">Nenhuma venda neste dia.</p>
      ) : (
        <div className="space-y-3">
          <ResumoVendasCaixa vendas={vendas} />
          <div className="divide-y divide-[#EAECF0] border-t border-[#EAECF0]">
            {vendas.map((v) => (
              <LinhaVendaCaixa key={v.id} v={v} vendedoras={vendedoras} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

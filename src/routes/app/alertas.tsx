/**
 * VENDY360-DOC — Central de Alertas
 * Arquivo: src/routes/app/alertas.tsx
 *
 * Notificações operacionais (estoque baixo, vencimentos, metas).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { IconCircleCheck } from "@tabler/icons-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { PageHeader, V2Card } from "@/components/layout/v2";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/app/alertas")({
  component: AlertasPage,
});

type AlertaCliente = {
  id: string;
  titulo: string;
  mensagem: string | null;
  created_at: string;
  cliente_id: string;
  clientes: { nome: string | null; telefone: string | null; ultima_compra: string | null } | null;
};

type VarianteRuptura = {
  id: string;
  nome: string;
  estoque: number;
  produto_id: string;
  produtos: { nome: string | null } | null;
};

type ParcelaVencida = {
  id: string;
  valor: number;
  data_vencimento: string;
  cliente_id: string;
  clientes: { nome: string | null; telefone: string | null } | null;
};

function AlertasPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const inativos = useQuery({
    queryKey: ["alertas-inativos", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("alertas_cliente")
        .select(
          "id, titulo, mensagem, created_at, cliente_id, clientes(nome, telefone, ultima_compra)",
        )
        .eq("tenant_id", tenantId)
        .eq("resolvido", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as AlertaCliente[];
    },
    enabled: !!tenantId,
  });

  const ruptura = useQuery({
    queryKey: ["alertas-ruptura", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("produto_variantes")
        .select("id, nome, estoque, produto_id, produtos(nome)")
        .eq("tenant_id", tenantId)
        .eq("ativo", true)
        .eq("estoque", 0)
        .limit(100);

      if (error) throw error;
      return (data ?? []) as unknown as VarianteRuptura[];
    },
    enabled: !!tenantId,
  });

  const vencidas = useQuery({
    queryKey: ["alertas-vencidas", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      // R-02: enum 'vencido' é fonte da verdade (trigger + cron diário mantêm consistente)
      const { data, error } = await supabase
        .from("crediario_parcelas")
        .select("id, valor, data_vencimento, cliente_id, clientes(nome, telefone)")
        .eq("tenant_id", tenantId)
        .eq("status", "vencido")
        .order("data_vencimento", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as ParcelaVencida[];
    },
    enabled: !!tenantId,
  });

  // Limite de notas fiscais: 80% atenção / 100% crítico
  const fiscalLimite = useQuery({
    queryKey: ["alertas-fiscal-limite", tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data } = await supabase
        .from("configuracoes_fiscais")
        .select("ativo, limite_notas_mes, notas_emitidas_mes_atual")
        .eq("tenant_id", tenantId)
        .maybeSingle();
      if (!data || !data.ativo || !data.limite_notas_mes) return null;
      const usadas = data.notas_emitidas_mes_atual ?? 0;
      const limite = data.limite_notas_mes;
      const pct = (usadas / limite) * 100;
      if (pct < 80) return null;
      return { usadas, limite, pct, critico: pct >= 100 };
    },
    enabled: !!tenantId,
  });

  const resolver = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("alertas_cliente")
        .update({ resolvido: true, resolvido_em: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Alerta resolvido");
      qc.invalidateQueries({ queryKey: ["alertas-inativos", tenantId] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao resolver"),
  });

  const totalInativos = inativos.data?.length ?? 0;
  const totalRuptura = ruptura.data?.length ?? 0;
  const totalVencidas = vencidas.data?.length ?? 0;
  const totalFiscal = fiscalLimite.data ? 1 : 0;
  const totalAlertas = totalInativos + totalRuptura + totalVencidas + totalFiscal;

  function whatsapp(telefone: string | null | undefined) {
    if (!telefone) return toast.error("Cliente sem telefone");
    const num = telefone.replace(/\D/g, "");
    window.open(`https://wa.me/55${num}`, "_blank");
  }

  type Item = {
    key: string;
    area: "Estoque" | "Clientes" | "Dinheiro" | "Fiscal";
    titulo: string;
    detalhe: string;
    quando: string;
    acao: string;
    onClick: () => void;
  };
  const tempo = (iso: string) => {
    const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
    if (dias <= 0) return "hoje";
    if (dias === 1) return "ontem";
    return `há ${dias} dias`;
  };
  const brl = (n: number) =>
    (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  const itens: Item[] = [
    ...(ruptura.data ?? []).map((v) => ({
      key: "r" + v.id,
      area: "Estoque" as const,
      titulo: `${v.produtos?.nome ?? "Produto"}${v.nome ? " · " + v.nome : ""}: sem estoque`,
      detalhe: "A peça acabou. Reponha antes de perder venda.",
      quando: "agora",
      acao: "Repor",
      onClick: () => navigate({ to: "/app/compras" }),
    })),
    ...(inativos.data ?? []).map((a) => ({
      key: "i" + a.id,
      area: "Clientes" as const,
      titulo: a.titulo,
      detalhe: a.mensagem ?? `${a.clientes?.nome ?? "Cliente"} não compra há um tempo.`,
      quando: tempo(a.created_at),
      acao: "Chamar",
      onClick: () => whatsapp(a.clientes?.telefone),
    })),
    ...(vencidas.data ?? []).map((p) => ({
      key: "v" + p.id,
      area: "Dinheiro" as const,
      titulo: `Parcela vencida de ${p.clientes?.nome ?? "cliente"}`,
      detalhe: `${brl(p.valor)} venceu em ${new Date(p.data_vencimento + "T12:00:00").toLocaleDateString("pt-BR")}.`,
      quando: tempo(p.data_vencimento),
      acao: "Cobrar",
      onClick: () => whatsapp(p.clientes?.telefone),
    })),
    ...(fiscalLimite.data
      ? [
          {
            key: "f",
            area: "Fiscal" as const,
            titulo: fiscalLimite.data.critico
              ? "Limite de notas fiscais atingido"
              : "Limite de notas fiscais quase no fim",
            detalhe: `${fiscalLimite.data.usadas} de ${fiscalLimite.data.limite} notas usadas neste mês.`,
            quando: "este mês",
            acao: "Ver fiscal",
            onClick: () => navigate({ to: "/app/configuracoes/fiscal" }),
          },
        ]
      : []),
  ];
  const areas = ["Estoque", "Clientes", "Dinheiro", "Equipe", "Sistema", "Fiscal"] as const;
  const [filtro, setFiltro] = useState<"Todos" | (typeof areas)[number]>("Todos");
  const visiveis = itens.filter((i) => filtro === "Todos" || i.area === filtro);
  const tom: Record<string, string> = {
    Estoque: "bg-[#FEF0C7] text-[#93370D]",
    Clientes: "bg-[#EEF3FF] text-[#1A44B4]",
    Dinheiro: "bg-[#FEE4E2] text-[#B42318]",
    Fiscal: "bg-[#F2F4F7] text-[#344054]",
    Equipe: "bg-[#ECFDF3] text-[#067647]",
    Sistema: "bg-[#F4F3FF] text-[#5925DC]",
  };
  const carregando = inativos.isLoading || ruptura.isLoading || vencidas.isLoading;
  const marcarLidos = async () => {
    const ids = (inativos.data ?? []).map((a) => a.id);
    if (!ids.length)
      return toast.info("Nada para marcar: só alertas de clientes podem ser dispensados.");
    for (const id of ids) await resolver.mutateAsync(id);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Alertas"
        sub="Tudo que pede atenção, em ordem de urgência."
        actions={
          <Button
            variant="outline"
            className="h-10 rounded-lg"
            onClick={() => navigate({ to: "/app/configuracoes" })}
          >
            Configurar avisos
          </Button>
        }
      />

      <div className="flex flex-wrap gap-2">
        {(["Todos", ...areas] as const).map((f) => {
          const n = f === "Todos" ? itens.length : itens.filter((i) => i.area === f).length;
          return (
            <button
              key={f}
              onClick={() => setFiltro(f)}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${
                filtro === f
                  ? "border-[#101828] bg-[#101828] text-white"
                  : "border-[#D0D5DD] bg-white text-[#344054]"
              }`}
            >
              {f} {n > 0 && n}
            </button>
          );
        })}
      </div>

      <V2Card
        title="Precisam de você"
        right={
          <button className="text-[13px] text-[#667085] hover:underline" onClick={marcarLidos}>
            Marcar tudo como lido
          </button>
        }
      >
        {carregando ? (
          <p className="py-6 text-center text-sm text-[#667085]">Carregando…</p>
        ) : visiveis.length === 0 ? (
          <div className="flex items-center gap-3 py-4 text-sm text-[#475467]">
            <IconCircleCheck stroke={1.5} className="h-8 w-8 text-emerald-500" />
            Nada pendente aqui. Quando algo pedir sua atenção, aparece nesta lista.
          </div>
        ) : (
          <div>
            {visiveis.map((i) => (
              <div
                key={i.key}
                className="flex items-start gap-3 border-b border-[#EAECF0] py-3 last:border-0"
              >
                <span
                  className={`mt-0.5 shrink-0 rounded px-2 py-0.5 text-[11px] font-medium ${tom[i.area]}`}
                >
                  {i.area}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-[#101828]">{i.titulo}</div>
                  <div className="text-[13px] text-[#667085]">{i.detalhe}</div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1 text-[12px] text-[#667085] sm:flex-row sm:items-center sm:gap-4">
                  <span>{i.quando}</span>
                  <button
                    onClick={i.onClick}
                    className="font-medium text-[#1A56DB] hover:underline"
                  >
                    {i.acao}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </V2Card>

      <div className="rounded-xl bg-[#EEF3FF] px-4 py-3 text-[13px] text-[#1A44B4]">
        O sino do topo mostra a quantidade. Cada alerta leva direto para a tela onde se resolve, e
        alguns somem sozinhos quando o problema acaba.
      </div>
    </div>
  );
}

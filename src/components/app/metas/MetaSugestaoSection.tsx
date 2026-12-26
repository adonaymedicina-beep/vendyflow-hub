/**
 * VENDY360 — Simulador de meta (Sugestão de meta)
 * src/components/app/metas/MetaSugestaoSection.tsx
 *
 * Slider de margem de lucro → calcula meta mensal sugerida usando os
 * custos cadastrados. Botão "Usar como meta do mês" faz upsert em `metas`.
 */

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useMetaSugestao } from "@/hooks/use-meta-sugestao";
import { useMargemProdutos } from "@/hooks/use-margem-produtos";
import { calcularMeta } from "@/lib/meta-sugerida";
import { Link } from "@tanstack/react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { IconShieldCheck, IconTargetArrow, IconAlertTriangle } from "@tabler/icons-react";
import { toast } from "sonner";

const fmtBRL = (v: number) =>
  (v || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

const toYMD = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

interface Props {
  mesRef: Date;
  lojaId: string | null;
  somaMetasIndividuais: number;
  /** Meta geral do mês já cadastrada (reais), ou null se não houver. */
  metaCadastrada?: number | null;
}

export function MetaSugestaoSection({
  mesRef,
  lojaId,
  somaMetasIndividuais,
  metaCadastrada = null,
}: Props) {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const sug = useMetaSugestao();
  const mp = useMargemProdutos();
  const [margem, setMargem] = useState<number>(sug.margem_lucro);
  const debounceRef = useRef<number | null>(null);
  const initedRef = useRef(false);

  // Sincroniza margem inicial ao carregar
  useEffect(() => {
    if (!initedRef.current && !sug.isLoading) {
      setMargem(sug.margem_lucro);
      initedRef.current = true;
    }
  }, [sug.isLoading, sug.margem_lucro]);

  const diasNoMes = new Date(mesRef.getFullYear(), mesRef.getMonth() + 1, 0).getDate();
  const calc = calcularMeta({
    fixos: sug.custoFixoMensal,
    variaveisPct: sug.custoVariavelPercentual,
    lucroPct: margem,
    margemProdutos: mp.margem,
    diasNoMes,
  });
  const impossivel = !calc.ok;
  const metaSugerida = calc.ok ? calc.meta : 0;
  const metaDia = calc.ok ? calc.metaDia : 0;
  const lucroEstimado = calc.ok ? calc.lucro : 0;
  const equilibrio = calc.ok ? calc.equilibrio : (calc.equilibrio ?? 0);

  const handleSlider = (v: number[]) => {
    const nv = v[0];
    setMargem(nv);
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      sug.salvar.mutate({ margem_lucro: nv });
    }, 500);
  };

  const usarComoMeta = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("Sem tenant");
      if (impossivel || metaSugerida <= 0) throw new Error("Meta inválida.");
      const primeiroDia = new Date(mesRef.getFullYear(), mesRef.getMonth(), 1);
      const ultimoDia = new Date(mesRef.getFullYear(), mesRef.getMonth() + 1, 0);
      const di = toYMD(primeiroDia);
      const df = toYMD(ultimoDia);

      // Procurar meta geral ativa do mês para este escopo
      let q = supabase
        .from("metas" as any)
        .select("id")
        .eq("tenant_id", tenantId)
        .eq("tipo_periodo", "mes")
        .eq("ativo", true)
        .is("vendedora_id", null)
        .eq("data_inicio", di);
      if (lojaId) q = q.eq("loja_id", lojaId);
      else q = q.is("loja_id", null);
      const { data: existentes, error: e1 } = await q;
      if (e1) throw e1;

      const payload = {
        tenant_id: tenantId,
        loja_id: lojaId,
        vendedora_id: null,
        tipo_periodo: "mes",
        valor_meta: Number(metaSugerida.toFixed(2)),
        data_inicio: di,
        data_fim: df,
        ativo: true,
      };
      if ((existentes ?? []).length > 0) {
        const id = (existentes as any[])[0].id;
        const { error } = await supabase
          .from("metas" as any)
          .update(payload)
          .eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("metas" as any).insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Meta do mês atualizada");
      qc.invalidateQueries({ queryKey: ["metas-desempenho"] });
      qc.invalidateQueries({ queryKey: ["metas-lista"] });
      qc.invalidateQueries({ queryKey: ["goal-progress"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao salvar meta"),
  });

  const temMeta = metaCadastrada !== null && metaCadastrada > 0;
  const igual = calc.ok && temMeta && Math.abs((metaCadastrada as number) - metaSugerida) < 1;
  const metaAbaixoMinimo = calc.ok && temMeta && (metaCadastrada as number) < equilibrio - 1;

  const alertaIndividuais = somaMetasIndividuais > 0 && somaMetasIndividuais < equilibrio;

  return (
    <Card className="border border-[#E5E7EB] rounded-[12px] shadow-none">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <div
            className="h-8 w-8 rounded-[8px] flex items-center justify-center"
            style={{ background: "#EEF3FF", color: "#1A56DB" }}
          >
            <IconTargetArrow size={16} stroke={1.5} />
          </div>
          <div>
            <div className="text-sm font-semibold text-[#0D1117]">Sugestão de meta</div>
            <div className="text-xs text-[#6B7280]">
              Escolha o lucro que deseja e veja quanto precisa vender por mês
            </div>
          </div>
        </div>

        {metaAbaixoMinimo && (
          <div
            className="rounded-[12px] p-3 flex flex-wrap items-center gap-3 justify-between"
            style={{ background: "#FDECEC", border: "0.5px solid #F2B8B5" }}
            data-testid="meta-abaixo-minimo"
          >
            <div className="flex items-start gap-2">
              <IconAlertTriangle
                size={18}
                stroke={1.5}
                style={{ color: "#B42318", marginTop: 1 }}
              />
              <div className="text-xs" style={{ color: "#7A1810" }}>
                <span className="font-semibold">
                  Sua meta ({fmtBRL(metaCadastrada as number)}) está abaixo do mínimo para não ter
                  prejuízo ({fmtBRL(equilibrio)}).
                </span>{" "}
                Com essa meta a loja fecha o mês no vermelho.
              </div>
            </div>
            <Button
              className="h-8 text-xs font-semibold text-white"
              style={{ background: "#B42318" }}
              disabled={usarComoMeta.isPending}
              onClick={() => usarComoMeta.mutate()}
            >
              Corrigir para {fmtBRL(metaSugerida)}
            </Button>
          </div>
        )}

        {/* Faixa de resumo de custos */}
        <div
          className="rounded-[12px] p-3 grid grid-cols-1 sm:grid-cols-3 gap-3"
          style={{ background: "#F8F8FB" }}
        >
          <ResumoCusto label="Custos fixos" value={fmtBRL(sug.custoFixoMensal)} />
          <ResumoCusto
            label="Custos por venda"
            value={`${sug.custoVariavelPercentual.toFixed(1)}%`}
          />
          <ResumoCusto
            label={
              mp.origem === "vendas"
                ? "Margem das suas vendas (90 dias)"
                : "Margem dos produtos cadastrados"
            }
            value={
              mp.margem === null
                ? "—"
                : mp.origem === "vendas"
                  ? `${(mp.margem * 100).toFixed(0)}%`
                  : `${(mp.margem * 100).toFixed(0)}% (${mp.qtd} ${mp.qtd === 1 ? "produto" : "produtos"}, poucas vendas ainda)`
            }
          />
        </div>

        {/* Slider margem */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#0D1117]">Lucro desejado</label>
            <span className="text-sm font-semibold" style={{ color: "#1A56DB" }}>
              {margem}%
            </span>
          </div>
          <Slider value={[margem]} min={0} max={70} step={1} onValueChange={handleSlider} />
          <div className="text-xs text-[#6B7280]">
            Arraste para definir quanto quer que sobre de lucro em cada venda
          </div>
        </div>

        {/* Card resultado */}
        {calc.ok ? (
          <>
            <div
              className="rounded-[12px] p-4"
              style={{ border: "0.5px solid #1A56DB", background: "#EEF3FF" }}
            >
              <div className="text-xs text-[#1A44B4]">
                {igual
                  ? `Meta do mês — lucro de ${margem}%`
                  : `Sugestão: para lucrar ${margem}%, venda por mês`}
              </div>
              <div className="text-2xl font-semibold text-[#0D1117] mt-1">
                {fmtBRL(metaSugerida)}
              </div>
              <div className="text-xs text-[#6B7280] mt-1">
                {fmtBRL(metaDia)}/dia · lucro de {fmtBRL(lucroEstimado)}/mês
              </div>
            </div>
            {temMeta && !igual && !metaAbaixoMinimo && (
              <div
                className="rounded-[12px] p-3 flex items-start gap-2"
                style={{ background: "#FAEEDA" }}
                data-testid="meta-diferente"
              >
                <IconAlertTriangle
                  size={16}
                  stroke={1.5}
                  style={{ color: "#854F0B", marginTop: 1 }}
                />
                <div className="text-xs" style={{ color: "#854F0B" }}>
                  <span className="font-semibold">
                    Sua meta cadastrada é {fmtBRL(metaCadastrada as number)}.
                  </span>{" "}
                  {metaAbaixoMinimo
                    ? "Ela está abaixo do mínimo para não ter prejuízo. "
                    : "Ela é diferente da sugestão acima. "}
                  Clique em "Atualizar meta do mês" para usar {fmtBRL(metaSugerida)}.
                </div>
              </div>
            )}
            {igual && (
              <div className="text-xs font-medium" style={{ color: "#0F6E56" }}>
                ✓ Esta é a meta cadastrada do mês
              </div>
            )}
            <div
              className="rounded-[12px] p-3 flex items-start gap-2"
              style={{ background: "#E1F5EE" }}
            >
              <IconShieldCheck size={18} stroke={1.5} style={{ color: "#0F6E56", marginTop: 1 }} />
              <div>
                <div className="text-xs font-semibold" style={{ color: "#085041" }}>
                  Mínimo para não ter prejuízo: {fmtBRL(equilibrio)}
                </div>
                <div className="text-xs" style={{ color: "#085041" }}>
                  Abaixo desse faturamento no mês, a loja opera no vermelho
                </div>
              </div>
            </div>
          </>
        ) : (
          <div
            className="rounded-[12px] p-4"
            style={{ border: "0.5px solid #F5D9A3", background: "#FFF4E0" }}
            data-testid="meta-sem-calculo"
          >
            <div className="text-sm font-semibold" style={{ color: "#6B3A00" }}>
              {calc.motivo === "sem_margem" && "Falta o preço de compra dos produtos"}
              {calc.motivo === "sem_fixos" && "Falta cadastrar os custos fixos"}
              {calc.motivo === "impossivel" && "Esse lucro não cabe nas vendas"}
            </div>
            <div className="text-xs mt-1" style={{ color: "#6B3A00" }}>
              {calc.motivo === "sem_margem" && (
                <>
                  Para calcular a meta, preencha o custo (preço de compra) nos produtos.{" "}
                  <Link to="/app/produtos" className="font-medium underline">
                    Abrir produtos
                  </Link>
                </>
              )}
              {calc.motivo === "sem_fixos" && (
                <>
                  <Link to="/app/financeiro/custos" className="font-medium underline">
                    Abrir custos e taxas
                  </Link>
                </>
              )}
              {calc.motivo === "impossivel" &&
                "A margem dos produtos, depois dos custos por venda, não cobre esse lucro. Reduza o lucro desejado."}
            </div>
          </div>
        )}

        {alertaIndividuais && (
          <div
            className="rounded-[12px] p-3 flex items-start gap-2"
            style={{ background: "#FAEEDA" }}
          >
            <IconAlertTriangle size={16} stroke={1.5} style={{ color: "#854F0B", marginTop: 1 }} />
            <div className="text-xs" style={{ color: "#854F0B" }}>
              As metas individuais somam menos que o mínimo para não ter prejuízo
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <Button
            className="h-9 text-xs font-semibold text-white"
            style={{ background: "#1A56DB" }}
            disabled={!calc.ok || igual || usarComoMeta.isPending}
            onClick={() => usarComoMeta.mutate()}
          >
            {usarComoMeta.isPending
              ? "Salvando..."
              : temMeta
                ? "Atualizar meta do mês"
                : "Usar como meta do mês"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function ResumoCusto({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-[#6B7280]">{label}</div>
      <div className="text-sm font-semibold text-[#0D1117] mt-0.5">{value}</div>
    </div>
  );
}

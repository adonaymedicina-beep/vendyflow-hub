/**
 * VENDY360-DOC — PDV — Etapa Carrinho
 * Arquivo: src/components/app/pos/stages/CarrinhoStage.tsx
 *
 * Itens selecionados, ajustes de quantidade, descontos e cálculo do total.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React, { useEffect, useState } from "react";
import {
  Plus,
  Minus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Receipt,
  Ticket,
  Users,
  X,
  Package,
  Check,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useMyRole } from "@/hooks/use-role";
import { toast } from "sonner";
import type { CupomAplicado } from "../PosWizard";


interface CarrinhoStageProps {
  cart: any[];
  setCart: (cart: any[]) => void;
  descontoVenda: { tipo: "percent" | "reais"; valor: number };
  setDescontoVenda: (d: { tipo: "percent" | "reais"; valor: number }) => void;
  observacao: string;
  setObservacao: (v: string) => void;
  vendedoresSelecionados: any[];
  setVendedoresSelecionados: (v: any[]) => void;
  vendedoresDisponiveis: any[];
  subtotal: number;
  totalVenda: number;
  descontoVendaCents: number;
  cupomAplicado: CupomAplicado | null;
  setCupomAplicado: (c: CupomAplicado | null) => void;
  descontoCupomCents: number;
  onContinue: () => void;
  onBack: () => void;
  loading?: boolean;
}

const brl = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

export const CarrinhoStage: React.FC<CarrinhoStageProps> = ({
  cart,
  setCart,
  descontoVenda,
  setDescontoVenda,
  observacao,
  setObservacao,
  vendedoresSelecionados,
  setVendedoresSelecionados,
  vendedoresDisponiveis,
  subtotal,
  totalVenda,
  descontoVendaCents,
  cupomAplicado,
  setCupomAplicado,
  descontoCupomCents,
  onContinue,
  onBack,
  loading,
}) => {
  const { tenantId } = useTenant();
  const { role } = useMyRole();
  const [cupom, setCupom] = useState("");
  const [aplicandoCupom, setAplicandoCupom] = useState(false);
  const [showVendedorPicker, setShowVendedorPicker] = useState(false);
  const [descontoTetoPct, setDescontoTetoPct] = useState<number | null>(null);

  // V-XX: carrega teto de desconto manual do cargo do operador (role_discount_limits).
  useEffect(() => {
    let cancel = false;
    (async () => {
      if (!tenantId || !role) {
        setDescontoTetoPct(null);
        return;
      }
      const { data } = await supabase
        .from("role_discount_limits")
        .select("desconto_max_percentual")
        .eq("tenant_id", tenantId)
        .eq("role", role)
        .maybeSingle();
      if (!cancel)
        setDescontoTetoPct(
          data ? Number((data as any).desconto_max_percentual) : null,
        );
    })();
    return () => {
      cancel = true;
    };
  }, [tenantId, role]);

  // % efetivo do desconto manual sobre o subtotal.
  const descontoManualPctEfetivo =
    subtotal > 0 ? (descontoVendaCents / subtotal) * 100 : 0;
  const descontoAcimaDoTeto =
    descontoTetoPct !== null &&
    descontoManualPctEfetivo > descontoTetoPct + 0.0001;


  const aplicarCupom = async () => {
    const code = cupom.trim().toUpperCase();
    if (!code) {
      toast.error("Informe o código do cupom");
      return;
    }
    if (!tenantId) return;
    setAplicandoCupom(true);
    try {
      const { data, error } = await supabase
        .from("cupons")
        .select(
          "id, codigo, discount_type, discount_value, validity_date, usage_limit, usage_count, status, min_purchase",
        )
        .eq("tenant_id", tenantId)
        .eq("codigo", code)
        .maybeSingle();
      if (error) throw error;
      if (!data) {
        toast.error("Cupom inválido");
        return;
      }
      if ((data as any).status !== "ativo") {
        toast.error("Cupom inválido");
        return;
      }
      const validade = (data as any).validity_date;
      if (validade && new Date(validade) < new Date(new Date().toDateString())) {
        toast.error("Cupom expirado");
        return;
      }
      const limite = (data as any).usage_limit;
      const usos = (data as any).usage_count ?? 0;
      if (limite != null && usos >= limite) {
        toast.error("Limite de uso atingido");
        return;
      }
      const min = (data as any).min_purchase;
      if (min && subtotal < Number(min) * 100) {
        toast.error(`Compra mínima de R$ ${Number(min).toFixed(2)} para usar este cupom`);
        return;
      }
      setCupomAplicado({
        id: (data as any).id,
        codigo: (data as any).codigo,
        discount_type: (data as any).discount_type,
        discount_value: Number((data as any).discount_value),
      });
      toast.success(`Cupom ${code} aplicado!`);
    } catch (e: any) {
      console.error(e);
      toast.error("Erro ao validar cupom");
    } finally {
      setAplicandoCupom(false);
    }
  };

  const removerCupom = () => {
    setCupomAplicado(null);
    setCupom("");
  };

  // Usa cálculos do wizard (já incluem cupom)
  const subtotalLocal = subtotal;
  const totalLocal = totalVenda;

  const ajustarQtd = (variante_id: string, delta: number) => {
    setCart(
      cart.map((item) => {
        if (item.variante_id === variante_id) {
          const nova = item.quantidade + delta;
          return { ...item, quantidade: Math.max(1, Math.min(nova, item.estoque || 999)) };
        }
        return item;
      }),
    );
  };

  const removerItem = (variante_id: string) =>
    setCart(cart.filter((i) => i.variante_id !== variante_id));

  const setDescontoItem = (variante_id: string, tipo: "percent" | "reais", valor: number) => {
    setCart(
      cart.map((i) =>
        i.variante_id === variante_id ? { ...i, desconto_tipo: tipo, desconto_valor: valor } : i,
      ),
    );
  };

  const calcTotalItem = (i: any) => {
    const bruto = i.preco_unitario * i.quantidade;
    const desc =
      i.desconto_tipo === "percent"
        ? (bruto * (i.desconto_valor || 0)) / 100
        : (i.desconto_valor || 0) * 100;
    return Math.max(0, bruto - desc);
  };

  const toggleVendedor = (v: any) => {
    if (vendedoresSelecionados.find((x) => x.id === v.id)) {
      setVendedoresSelecionados(vendedoresSelecionados.filter((x) => x.id !== v.id));
    } else {
      const totalAtual = vendedoresSelecionados.reduce((a, x) => a + (x.participacao || 0), 0);
      setVendedoresSelecionados([
        ...vendedoresSelecionados,
        { ...v, participacao: Math.max(0, 100 - totalAtual) },
      ]);
    }
  };

  return (
    <div className="h-full flex flex-col gap-3 min-h-0 overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-3 flex-1 min-h-0">
        {/* LEFT - Tabela de itens */}
        <div className="bg-white rounded-3xl border border-slate-100 p-4 flex flex-col min-h-0">
          <div className="flex items-center gap-2 mb-0.5">
            <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center font-black text-xs">
              3
            </div>
            <h2 className="text-base font-black text-slate-900">Carrinho</h2>
          </div>
          <p className="text-xs font-semibold text-slate-400 ml-8 mb-3">
            Revise os itens e finalize seu pedido
          </p>

          <div className="rounded-2xl border border-slate-100 overflow-hidden flex-1 flex flex-col min-h-0">
            <div className="grid grid-cols-[2fr_1fr_1fr_1.2fr_1fr_auto] gap-2 px-3 py-2 bg-slate-50/50 text-[9px] font-black uppercase tracking-widest text-slate-400">
              <span>Produto</span>
              <span className="text-center">Qtd</span>
              <span className="text-center">Unit.</span>
              <span className="text-center">Desconto</span>
              <span className="text-right">Total</span>
              <span></span>
            </div>

            <ScrollArea className="flex-1">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center text-center gap-3 py-10 px-4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300">
                    <Package className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-sm font-black text-slate-900">Nenhum produto adicionado</p>
                    <p className="text-[11px] font-semibold text-slate-400 mt-0.5">
                      Volte para a etapa de produtos e selecione ao menos um item para continuar.
                    </p>
                  </div>
                  <Button
                    onClick={onBack}
                    className="h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-black text-[11px] gap-2"
                  >
                    <Plus className="w-3.5 h-3.5" /> Adicionar produtos
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-slate-50">
                  {cart.map((item) => (
                    <div
                      key={item.variante_id}
                      className="grid grid-cols-[2fr_1fr_1fr_1.2fr_1fr_auto] gap-2 px-3 py-2.5 items-center"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-9 h-9 rounded-lg bg-slate-50 flex items-center justify-center text-slate-300 shrink-0">
                          <Package className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-black text-xs text-slate-900 uppercase truncate">
                            {item.nome}
                          </p>
                          <p className="text-[9px] font-bold text-slate-400">
                            SKU: {item.sku || "—"}
                          </p>
                          {item.categoria && (
                            <span className="inline-block mt-0.5 text-[8px] font-black text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-md">
                              {item.categoria}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => ajustarQtd(item.variante_id, -1)}
                          className="w-6 h-6 rounded-md bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-500"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-black">
                          {item.quantidade}
                        </span>
                        <button
                          onClick={() => ajustarQtd(item.variante_id, 1)}
                          className="w-6 h-6 rounded-md bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-500"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <p className="text-center text-xs font-black text-slate-900">
                        {brl(item.preco_unitario)}
                      </p>

                      <div className="flex items-center gap-1">
                        <div className="flex bg-slate-50 rounded-md p-0.5">
                          <button
                            onClick={() =>
                              setDescontoItem(item.variante_id, "percent", item.desconto_valor || 0)
                            }
                            className={cn(
                              "px-1.5 py-0.5 rounded text-[9px] font-black",
                              item.desconto_tipo === "percent"
                                ? "bg-blue-600 text-white"
                                : "text-slate-500",
                            )}
                          >
                            %
                          </button>
                          <button
                            onClick={() =>
                              setDescontoItem(item.variante_id, "reais", item.desconto_valor || 0)
                            }
                            className={cn(
                              "px-1.5 py-0.5 rounded text-[9px] font-black",
                              item.desconto_tipo === "reais"
                                ? "bg-blue-600 text-white"
                                : "text-slate-500",
                            )}
                          >
                            R$
                          </button>
                        </div>
                        <Input
                          type="number"
                          value={item.desconto_valor || 0}
                          onChange={(e) =>
                            setDescontoItem(
                              item.variante_id,
                              item.desconto_tipo,
                              parseFloat(e.target.value) || 0,
                            )
                          }
                          className="h-7 text-center text-[11px] font-black border-slate-100 bg-white rounded-md"
                        />
                      </div>

                      <p className="text-right text-xs font-black text-blue-600">
                        {brl(calcTotalItem(item))}
                      </p>

                      <button
                        onClick={() => removerItem(item.variante_id)}
                        className="text-slate-300 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>

          <Button
            variant="outline"
            onClick={onBack}
            className="mt-3 h-9 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/30 text-blue-600 font-black text-[11px] gap-2 w-fit"
          >
            <Plus className="w-3.5 h-3.5" /> Adicionar mais produtos
          </Button>

          <div className="mt-3 flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-slate-400 mr-1">
              <Users className="w-3 h-3" /> Vendedor
            </div>
            {vendedoresSelecionados.map((v) => (
              <span
                key={v.id}
                className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-600 rounded-full px-2.5 py-0.5 text-[10px] font-black"
              >
                {v.nome}
                <button
                  onClick={() => toggleVendedor(v)}
                  className="text-blue-400 hover:text-blue-700"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <button
              onClick={() => setShowVendedorPicker(!showVendedorPicker)}
              className="inline-flex items-center gap-1.5 border border-dashed border-blue-200 text-blue-600 rounded-full px-2.5 py-0.5 text-[10px] font-black hover:bg-blue-50"
            >
              <Plus className="w-3 h-3" /> Adicionar
            </button>
            {showVendedorPicker && (
              <div className="w-full mt-2 flex flex-wrap gap-1.5">
                {vendedoresDisponiveis.map((v) => {
                  const sel = vendedoresSelecionados.find((x) => x.id === v.id);
                  return (
                    <button
                      key={v.id}
                      onClick={() => toggleVendedor(v)}
                      className={cn(
                        "text-[11px] font-black px-2.5 py-1 rounded-full border",
                        sel
                          ? "border-blue-600 bg-blue-50 text-blue-600"
                          : "border-slate-100 hover:border-slate-200 text-slate-700",
                      )}
                    >
                      {v.nome}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT - Resumo */}
        <div className="flex flex-col gap-3 min-h-0">
          <div className="bg-white rounded-3xl border border-slate-100 p-4">
            <div className="flex items-center gap-2 mb-3">
              <Receipt className="w-4 h-4 text-blue-600" />
              <h3 className="font-black text-sm text-slate-900">Resumo financeiro</h3>
            </div>

            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500">Subtotal</span>
              <span className="text-xs font-black text-slate-900">{brl(subtotalLocal)}</span>
            </div>

            <div className="rounded-2xl border border-slate-100 p-3 mb-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-[11px] font-black text-slate-600">Desconto da venda</span>
                <div className="flex items-center gap-2">
                  <div className="flex bg-slate-50 rounded-md p-0.5">
                    <button
                      onClick={() => setDescontoVenda({ ...descontoVenda, tipo: "percent" })}
                      className={cn(
                        "px-1.5 py-0.5 rounded text-[9px] font-black",
                        descontoVenda.tipo === "percent"
                          ? "bg-blue-600 text-white"
                          : "text-slate-500",
                      )}
                    >
                      %
                    </button>
                    <button
                      onClick={() => setDescontoVenda({ ...descontoVenda, tipo: "reais" })}
                      className={cn(
                        "px-1.5 py-0.5 rounded text-[9px] font-black",
                        descontoVenda.tipo === "reais"
                          ? "bg-blue-600 text-white"
                          : "text-slate-500",
                      )}
                    >
                      R$
                    </button>
                  </div>
                  <Input
                    type="number"
                    value={descontoVenda.valor}
                    onChange={(e) =>
                      setDescontoVenda({ ...descontoVenda, valor: parseFloat(e.target.value) || 0 })
                    }
                    className="h-7 w-16 text-center text-[11px] font-black border-slate-100 bg-slate-50 rounded-md"
                  />
                </div>
              </div>
              {descontoAcimaDoTeto && (
                <p className="mt-2 text-[10px] font-black text-red-600">
                  Acima do limite do seu cargo ({descontoTetoPct?.toFixed(2)}%).
                  Aplicado: {descontoManualPctEfetivo.toFixed(2)}%.
                </p>
              )}
            </div>


            <div className="rounded-2xl border border-slate-100 p-3 mb-3">
              <div className="flex items-center gap-2 mb-1.5">
                <Ticket className="w-3.5 h-3.5 text-blue-600" />
                <span className="text-[11px] font-black text-slate-600">Cupom de desconto</span>
              </div>
              {cupomAplicado ? (
                <div className="flex items-center justify-between gap-2 bg-emerald-50 border border-emerald-100 rounded-lg px-2.5 py-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="text-[11px] font-black text-emerald-700 truncate">
                      {cupomAplicado.codigo} · −{brl(descontoCupomCents)}
                    </span>
                  </div>
                  <button
                    onClick={removerCupom}
                    className="text-emerald-600 hover:text-emerald-800"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    value={cupom}
                    onChange={(e) => setCupom(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") aplicarCupom();
                    }}
                    placeholder="Código do cupom (opcional)"
                    className="h-8 bg-slate-50 border-none rounded-lg text-[11px] font-semibold"
                  />
                  <Button
                    onClick={aplicarCupom}
                    disabled={aplicandoCupom}
                    className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-black text-[11px]"
                  >
                    {aplicandoCupom ? <Loader2 className="w-3 h-3 animate-spin" /> : "Aplicar"}
                  </Button>
                </div>
              )}
            </div>

            <div className="border-t border-slate-100 pt-3 flex items-center justify-between">
              <span className="text-sm font-black text-slate-900">Total final</span>
              <span className="text-xl font-black text-blue-600">{brl(totalLocal)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between bg-white rounded-3xl border border-slate-100 px-4 py-2.5">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={onBack}
            className="h-9 rounded-xl font-black text-[11px] gap-2"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Voltar
          </Button>
          <div>
            <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">
              {cart.length} {cart.length === 1 ? "item" : "itens"}
            </p>
            <p className="text-base font-black text-blue-600">{brl(totalLocal)}</p>
          </div>
        </div>
        <Button
          disabled={cart.length === 0 || loading || descontoAcimaDoTeto}
          onClick={() => {
            if (descontoAcimaDoTeto) {
              toast.error(
                `Desconto acima do limite do seu cargo (${descontoTetoPct?.toFixed(2)}%)`,
              );
              return;
            }
            onContinue();
          }}

          className="h-9 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 font-black text-[11px] uppercase tracking-widest gap-2 shadow-lg shadow-blue-600/20"
        >
          {loading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Finalizando...
            </>
          ) : (
            <>
              Finalizar venda · {brl(totalLocal)} <ChevronRight className="w-3.5 h-3.5" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

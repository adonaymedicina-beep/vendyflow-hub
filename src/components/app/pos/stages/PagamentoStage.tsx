/**
 * VENDY360-DOC — PDV — Etapa Pagamento
 * Arquivo: src/components/app/pos/stages/PagamentoStage.tsx
 *
 * - Permite selecionar maquininha para PIX/Débito/Crédito.
 * - Para Crédito, permite escolher número de parcelas.
 * - Resolve a taxa aplicável (por maquininha + método + parcelas) e mostra
 *   valor líquido estimado. Snapshot definitivo é gravado no banco pela
 *   RPC finalizar_venda.
 */

import React, { useMemo, useState, useEffect } from "react";
import {
  QrCode,
  Banknote,
  CreditCard,
  Store,
  Repeat,
  Layers,
  ChevronRight,
  ChevronLeft,
  Check,
  Receipt,
  MessageSquare,
  Plus,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { PixPanel } from "@/components/app/pos/PixPanel";

interface Taxa {
  id: string;
  nome_maquininha: string;
  metodo: string; // pix | debito | credito_vista | credito_parcelado
  parcelas: number | null;
  taxa_porcentagem: number;
  taxa_fixa_centavos: number | null;
}

interface PagamentoStageProps {
  totalVenda: number;
  pagamentos: any[];
  setPagamentos: (pagamentos: any[]) => void;
  onContinue: () => void;
  onBack: () => void;
  cliente: any | null;
  taxas: Taxa[];
  saldoCliente?: number;
  loading?: boolean;
  /** Forma já escolhida na tela do PDV (opcional). */
  formaInicial?: string;
}

const brl = (cents: number) =>
  `R$ ${(cents / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`;

const formas = [
  { key: "pix", label: "PIX", icon: QrCode },
  { key: "dinheiro", label: "Dinheiro", icon: Banknote },
  { key: "credito", label: "Cartão Crédito", icon: CreditCard },
  { key: "debito", label: "Cartão Débito", icon: CreditCard },
  { key: "credito_loja", label: "Crédito Loja", icon: Store },
  { key: "saldo_troca", label: "Saldo (Troca)", icon: Repeat },
  { key: "multiplas", label: "Mais de uma forma", icon: Layers },
];
const formasSimples = formas.filter((f) => f.key !== "multiplas");

const FORMAS_COM_TAXA = new Set(["pix", "debito", "credito"]);

// Método canônico em maquininhas_taxas para cada forma+parcelas
function metodoDe(forma: string, parcelas: number): string | null {
  if (forma === "pix") return "pix";
  if (forma === "debito") return "debito";
  if (forma === "credito") return parcelas > 1 ? "credito_parcelado" : "credito_vista";
  return null;
}

// Resolve a menor faixa de taxa aplicável (>= parcelas para crédito parcelado)
function resolverTaxa(
  taxas: Taxa[],
  maquininha: string | null,
  forma: string,
  parcelas: number,
): Taxa | null {
  if (!maquininha) return null;
  const metodo = metodoDe(forma, parcelas);
  if (!metodo) return null;
  const candidatas = taxas.filter(
    (t) =>
      t.nome_maquininha === maquininha &&
      t.metodo === metodo &&
      (metodo !== "credito_parcelado" || (t.parcelas ?? 1) >= parcelas),
  );
  if (candidatas.length === 0) return null;
  candidatas.sort((a, b) => (a.parcelas ?? 1) - (b.parcelas ?? 1));
  return candidatas[0];
}

function calcTaxaValor(taxa: Taxa | null, valor: number): number {
  if (!taxa) return 0;
  return (
    Math.floor((valor * Number(taxa.taxa_porcentagem || 0)) / 100) + (taxa.taxa_fixa_centavos || 0)
  );
}

export const PagamentoStage: React.FC<PagamentoStageProps> = ({
  totalVenda,
  pagamentos,
  setPagamentos,
  onContinue,
  onBack,
  cliente,
  taxas,
  saldoCliente = 0,
  loading,
  formaInicial,
}) => {
  const [forma, setForma] = useState<string>(
    formaInicial && formasSimples.some((f) => f.key === formaInicial) ? formaInicial : "dinheiro",
  );
  const [maquininha, setMaquininha] = useState<string>("");
  const [parcelas, setParcelas] = useState<number>(1);
  const [multi, setMulti] = useState<any[]>([
    { forma_pagamento: "dinheiro", valor: totalVenda, parcelas: 1 },
  ]);
  const [obsOpen, setObsOpen] = useState(false);
  const [obs, setObs] = useState("");
  // Valor recebido em dinheiro (centavos). undefined = paga exato / não informado.
  const [valorRecebido, setValorRecebido] = useState<number | undefined>(undefined);

  // Lista distinta de maquininhas ativas para o tenant
  const maquininhas = useMemo(() => {
    const set = new Set<string>();
    (taxas || []).forEach((t) => t.nome_maquininha && set.add(t.nome_maquininha));
    return Array.from(set);
  }, [taxas]);

  // Auto-seleciona a primeira maquininha quando a forma passa a exigir taxa
  useEffect(() => {
    if (FORMAS_COM_TAXA.has(forma) && !maquininha && maquininhas.length > 0) {
      setMaquininha(maquininhas[0]);
    }
    if (forma !== "credito") setParcelas(1);
    if (forma !== "dinheiro") setValorRecebido(undefined);
  }, [forma, maquininhas, maquininha]);

  // Troco calculado em tempo real (só para dinheiro em forma única).
  const trocoAtual =
    forma === "dinheiro" && valorRecebido != null && valorRecebido >= totalVenda
      ? valorRecebido - totalVenda
      : 0;
  const valorRecebidoInvalido =
    forma === "dinheiro" && valorRecebido != null && valorRecebido < totalVenda;

  // Constrói o pagamento único e envia ao wizard
  useEffect(() => {
    if (forma === "multiplas") return;
    const taxaResolvida = FORMAS_COM_TAXA.has(forma)
      ? resolverTaxa(taxas, maquininha || null, forma, parcelas)
      : null;
    const taxa_valor = calcTaxaValor(taxaResolvida, totalVenda);
    const temTroco = forma === "dinheiro" && valorRecebido != null && valorRecebido >= totalVenda;
    setPagamentos([
      {
        forma_pagamento: forma,
        valor: totalVenda,
        parcelas: forma === "credito" ? parcelas : 1,
        taxa_valor,
        maquininha_nome: taxaResolvida?.nome_maquininha ?? null,
        taxa_porcentagem_aplicada: taxaResolvida?.taxa_porcentagem ?? null,
        taxa_fixa_aplicada_centavos: taxaResolvida?.taxa_fixa_centavos ?? null,
        valor_recebido: temTroco ? valorRecebido : undefined,
        troco: temTroco ? (valorRecebido as number) - totalVenda : 0,
      },
    ]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [forma, maquininha, parcelas, totalVenda, valorRecebido]);

  const setarFormaUnica = (key: string) => {
    setForma(key);
    if (key === "multiplas") {
      // Começa pela forma que já estava escolhida, com o valor total — a pessoa reduz e adiciona outra.
      const atual = formasSimples.some((f) => f.key === forma) ? forma : "dinheiro";
      const init = [
        {
          forma_pagamento: atual,
          valor: totalVenda,
          parcelas: atual === "credito" ? parcelas : 1,
          maquininha_nome: FORMAS_COM_TAXA.has(atual) ? maquininha || maquininhas[0] || null : null,
        },
      ];
      setMulti(init);
      setPagamentos(recomputarMulti(init, taxas));
    }
  };

  const recomputarMulti = (linhas: any[], taxasArr: Taxa[]) =>
    linhas.map((p) => {
      const f = p.forma_pagamento;
      const parc = f === "credito" ? Math.max(1, Number(p.parcelas || 1)) : 1;
      const t = FORMAS_COM_TAXA.has(f)
        ? resolverTaxa(taxasArr, p.maquininha_nome || null, f, parc)
        : null;
      return {
        ...p,
        parcelas: parc,
        taxa_valor: calcTaxaValor(t, Number(p.valor) || 0),
        maquininha_nome: t?.nome_maquininha ?? p.maquininha_nome ?? null,
        taxa_porcentagem_aplicada: t?.taxa_porcentagem ?? null,
        taxa_fixa_aplicada_centavos: t?.taxa_fixa_centavos ?? null,
      };
    });

  const updateMulti = (next: any[]) => {
    const recomputed = recomputarMulti(next, taxas);
    setMulti(recomputed);
    setPagamentos(recomputed);
  };

  const addLinha = () => {
    const totalAtual = multi.reduce((s, p) => s + (Number(p.valor) || 0), 0);
    const restante = Math.max(0, totalVenda - totalAtual);
    updateMulti([
      ...multi,
      {
        forma_pagamento: "pix",
        valor: restante,
        parcelas: 1,
        maquininha_nome: maquininhas[0] || null,
      },
    ]);
  };
  const removerLinha = (idx: number) => updateMulti(multi.filter((_, i) => i !== idx));
  const alterarLinha = (idx: number, patch: any) => {
    updateMulti(multi.map((p, i) => (i === idx ? { ...p, ...patch } : p)));
  };

  const totalPago =
    forma === "multiplas" ? multi.reduce((s, p) => s + (Number(p.valor) || 0), 0) : totalVenda;
  const diferenca = totalVenda - totalPago;
  const formaSelecionada = formas.find((f) => f.key === forma) || formas[1];

  // Snapshot atual para exibir taxa + líquido
  const taxaAtual = FORMAS_COM_TAXA.has(forma)
    ? resolverTaxa(taxas, maquininha || null, forma, parcelas)
    : null;
  const taxaAtualValor = calcTaxaValor(taxaAtual, totalVenda);
  const liquidoAtual = Math.max(0, totalVenda - taxaAtualValor);

  const totalTaxaMulti =
    forma === "multiplas"
      ? multi.reduce((s, p) => s + (Number(p.taxa_valor) || 0), 0)
      : taxaAtualValor;

  const formasSaldo = ["credito_loja", "credito_carteira", "saldo_troca"];
  const usoSaldo = (pagamentos || [])
    .filter((p: any) => formasSaldo.includes(p.forma_pagamento))
    .reduce((s: number, p: any) => s + (Number(p.valor) || 0), 0);
  const precisaCliente = usoSaldo > 0 && !cliente?.id;
  const saldoInsuficiente = usoSaldo > 0 && !!cliente?.id && usoSaldo > saldoCliente;
  const saldoInvalido = precisaCliente || saldoInsuficiente;

  const semMaquininhas = maquininhas.length === 0;
  const precisaMaquininha = FORMAS_COM_TAXA.has(forma) && !semMaquininhas && !maquininha;

  return (
    <div className="h-full flex flex-col gap-4">
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-4 flex-1 min-h-0 overflow-auto">
        {/* LEFT - Métodos */}
        <div className="bg-white rounded-3xl border border-slate-100 p-6 flex flex-col">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-black text-sm">
              4
            </div>
            <h2 className="text-xl font-black text-slate-900">Pagamento</h2>
          </div>
          <p className="text-sm font-semibold text-slate-400 ml-11 mb-6">
            Escolha a forma de pagamento e finalize sua compra.
          </p>

          <p className="text-sm font-black text-slate-700 mb-3">Formas de pagamento</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {formas.slice(0, 4).map((o) => (
              <FormaCard
                key={o.key}
                active={forma === o.key}
                onClick={() => setarFormaUnica(o.key)}
                icon={o.icon}
                label={o.label}
              />
            ))}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
            {formas.slice(4).map((o) => (
              <FormaCard
                key={o.key}
                active={forma === o.key}
                onClick={() => setarFormaUnica(o.key)}
                icon={o.icon}
                label={o.label}
              />
            ))}
          </div>

          {/* Maquininha + parcelas para forma única */}
          {forma !== "multiplas" && FORMAS_COM_TAXA.has(forma) && (
            <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/50 mb-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                    Maquininha
                  </p>
                  <select
                    value={maquininha}
                    onChange={(e) => setMaquininha(e.target.value)}
                    disabled={semMaquininhas}
                    className="h-10 w-full rounded-lg border border-slate-100 bg-white text-xs font-bold text-slate-700 px-2 disabled:bg-slate-100"
                  >
                    {semMaquininhas && <option value="">Nenhuma maquininha cadastrada</option>}
                    {!semMaquininhas && !maquininha && <option value="">Selecione…</option>}
                    {maquininhas.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                {forma === "credito" && (
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                      Parcelas
                    </p>
                    <select
                      value={parcelas}
                      onChange={(e) => setParcelas(Number(e.target.value))}
                      className="h-10 w-full rounded-lg border border-slate-100 bg-white text-xs font-bold text-slate-700 px-2"
                    >
                      {Array.from({ length: 18 }).map((_, i) => (
                        <option key={i + 1} value={i + 1}>
                          {i + 1}x
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              {!semMaquininhas && !taxaAtual && maquininha && (
                <p className="mt-2 text-[11px] font-bold text-amber-700">
                  Sem taxa cadastrada para {maquininha} em {metodoDe(forma, parcelas)}. Taxa será
                  registrada como zero.
                </p>
              )}
              {taxaAtual && (
                <div className="mt-3 grid grid-cols-3 gap-2 text-[11px] font-bold">
                  <div>
                    <p className="text-slate-500 uppercase tracking-widest text-[10px]">Taxa</p>
                    <p className="text-slate-900">
                      {Number(taxaAtual.taxa_porcentagem).toFixed(2)}%
                      {taxaAtual.taxa_fixa_centavos
                        ? ` + ${brl(taxaAtual.taxa_fixa_centavos)}`
                        : ""}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500 uppercase tracking-widest text-[10px]">Custo</p>
                    <p className="text-red-600">− {brl(taxaAtualValor)}</p>
                  </div>
                  <div>
                    <p className="text-slate-500 uppercase tracking-widest text-[10px]">Líquido</p>
                    <p className="text-emerald-600">{brl(liquidoAtual)}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {forma === "pix" && <PixPanel valorCentavos={totalVenda} />}

          {forma !== "multiplas" && (
            <button
              type="button"
              onClick={() => setarFormaUnica("multiplas")}
              className="mb-4 inline-flex items-center gap-2 text-xs font-black text-blue-600 hover:text-blue-700 w-fit"
            >
              <Plus className="w-4 h-4" /> Pagar com mais de uma forma (ex.: parte no PIX, parte no
              cartão)
            </button>
          )}

          {/* Valor recebido + troco — apenas para dinheiro em forma única */}
          {forma === "dinheiro" && (
            <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/50 mb-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                    Valor recebido (opcional)
                  </p>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={valorRecebido != null ? (valorRecebido / 100).toString() : ""}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === "" || raw == null) {
                        setValorRecebido(undefined);
                        return;
                      }
                      const cents = Math.round(parseFloat(raw) * 100);
                      setValorRecebido(Number.isFinite(cents) ? cents : undefined);
                    }}
                    placeholder={(totalVenda / 100).toFixed(2)}
                    className="h-10 rounded-lg text-sm font-bold"
                  />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">
                    Troco
                  </p>
                  <div
                    className={cn(
                      "h-10 flex items-center justify-end px-3 rounded-lg border font-black text-lg tabular-nums",
                      trocoAtual > 0
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-100 bg-white text-slate-400",
                    )}
                  >
                    {brl(trocoAtual)}
                  </div>
                </div>
              </div>
              {valorRecebidoInvalido && (
                <p className="mt-2 text-[11px] font-bold text-red-600">
                  Valor recebido menor que o total ({brl(totalVenda)}). Ajuste ou deixe em branco
                  para pagar o valor exato.
                </p>
              )}
              {!valorRecebidoInvalido && (
                <p className="mt-2 text-[11px] font-bold text-slate-400">
                  Deixe em branco quando o cliente pagar o valor exato. O troco só entra em
                  dinheiro.
                </p>
              )}
            </div>
          )}

          {forma === "multiplas" && (
            <div className="border border-slate-100 rounded-2xl p-4 bg-slate-50/50">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-black text-slate-700">Dividir pagamento</p>
                <Button
                  size="sm"
                  onClick={addLinha}
                  className="h-8 rounded-lg bg-blue-600 hover:bg-blue-700 text-xs font-black gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Adicionar
                </Button>
              </div>

              <div className="space-y-2">
                {multi.map((p, idx) => {
                  const podeTaxa = FORMAS_COM_TAXA.has(p.forma_pagamento);
                  const linhaTaxa = podeTaxa
                    ? resolverTaxa(
                        taxas,
                        p.maquininha_nome || null,
                        p.forma_pagamento,
                        Number(p.parcelas || 1),
                      )
                    : null;
                  return (
                    <div
                      key={idx}
                      className="rounded-xl p-2 bg-white border border-slate-100 space-y-2"
                    >
                      <div className="grid grid-cols-[1fr_130px_auto_auto] gap-2 items-center">
                        <select
                          value={p.forma_pagamento}
                          onChange={(e) => alterarLinha(idx, { forma_pagamento: e.target.value })}
                          className="h-10 rounded-lg border border-slate-100 bg-white text-xs font-bold text-slate-700 px-2"
                        >
                          {formasSimples.map((f) => (
                            <option key={f.key} value={f.key}>
                              {f.label}
                            </option>
                          ))}
                        </select>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={(Number(p.valor) || 0) / 100}
                          onChange={(e) =>
                            alterarLinha(idx, {
                              valor: Math.round(parseFloat(e.target.value || "0") * 100),
                            })
                          }
                          className="h-10 rounded-lg text-xs font-bold text-right"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            alterarLinha(idx, {
                              valor: Math.max(0, (Number(p.valor) || 0) + diferenca),
                            })
                          }
                          disabled={diferenca === 0}
                          title="Preencher com o valor que falta"
                          className="h-10 px-2 rounded-lg border border-slate-200 text-[11px] font-bold text-blue-600 hover:bg-blue-50 disabled:opacity-30 disabled:hover:bg-transparent"
                        >
                          Restante
                        </button>
                        <button
                          onClick={() => removerLinha(idx)}
                          disabled={multi.length === 1}
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-30"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      {podeTaxa && (
                        <div className="grid grid-cols-[1fr_100px_auto] gap-2 items-center">
                          <select
                            value={p.maquininha_nome || ""}
                            onChange={(e) => alterarLinha(idx, { maquininha_nome: e.target.value })}
                            className="h-9 rounded-lg border border-slate-100 bg-white text-[11px] font-bold text-slate-700 px-2"
                          >
                            {semMaquininhas && <option value="">Nenhuma maquininha</option>}
                            {!semMaquininhas && <option value="">Maquininha…</option>}
                            {maquininhas.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                          {p.forma_pagamento === "credito" ? (
                            <select
                              value={p.parcelas || 1}
                              onChange={(e) =>
                                alterarLinha(idx, { parcelas: Number(e.target.value) })
                              }
                              className="h-9 rounded-lg border border-slate-100 bg-white text-[11px] font-bold text-slate-700 px-2"
                            >
                              {Array.from({ length: 18 }).map((_, i) => (
                                <option key={i + 1} value={i + 1}>
                                  {i + 1}x
                                </option>
                              ))}
                            </select>
                          ) : (
                            <div />
                          )}
                          <div className="text-[11px] font-bold text-right whitespace-nowrap">
                            {linhaTaxa ? (
                              <>
                                <span className="text-red-600">
                                  − {brl(Number(p.taxa_valor) || 0)}
                                </span>{" "}
                                <span className="text-slate-400">
                                  ({Number(linhaTaxa.taxa_porcentagem).toFixed(2)}%)
                                </span>
                              </>
                            ) : (
                              <span className="text-slate-400">sem taxa</span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center justify-between text-xs font-black">
                <span className="text-slate-500">Total informado</span>
                <span className="text-slate-900">{brl(totalPago)}</span>
              </div>
              <div
                className={cn(
                  "flex items-center justify-between text-xs font-black mt-1",
                  diferenca === 0 ? "text-emerald-600" : "text-amber-600",
                )}
              >
                <span>
                  {diferenca === 0 ? "Pagamento completo" : diferenca > 0 ? "Falta" : "Excedente"}
                </span>
                <span>{brl(Math.abs(diferenca))}</span>
              </div>
              {(() => {
                const pixTotal = multi
                  .filter((p) => p.forma_pagamento === "pix")
                  .reduce((a, p) => a + (Number(p.valor) || 0), 0);
                return pixTotal > 0 ? (
                  <div className="mt-3">
                    <PixPanel valorCentavos={pixTotal} />
                  </div>
                ) : null;
              })()}
            </div>
          )}

          <button
            onClick={() => setObsOpen(!obsOpen)}
            className="mt-4 inline-flex items-center gap-2 text-xs font-black text-blue-600 hover:text-blue-700 w-fit"
          >
            <MessageSquare className="w-4 h-4" /> Adicionar observação (opcional)
          </button>
          {obsOpen && (
            <Input
              value={obs}
              onChange={(e) => setObs(e.target.value)}
              placeholder="Observação do pagamento..."
              className="mt-2 h-11 bg-slate-50 border-slate-100 rounded-lg text-sm font-semibold"
            />
          )}
        </div>

        {/* RIGHT - Resumo */}
        <div className="flex flex-col gap-4">
          <div className="bg-white rounded-3xl border border-slate-100 p-6">
            <div className="flex items-center gap-2 mb-5">
              <Receipt className="w-5 h-5 text-blue-600" />
              <h3 className="font-black text-slate-900">Resumo da venda</h3>
            </div>

            <div className="bg-blue-50 rounded-2xl p-5 text-center mb-5">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-1">
                Total a pagar
              </p>
              <p className="text-4xl font-black text-blue-600">{brl(totalVenda)}</p>
            </div>

            <p className="text-xs font-black text-slate-700 border-b border-slate-100 pb-2 mb-3">
              Detalhes do pagamento
            </p>
            <div className="space-y-2 mb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Forma selecionada
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="w-2 h-2 rounded-full bg-blue-600"></span>
                  <span className="text-sm font-black text-slate-900">
                    {formaSelecionada.label}
                  </span>
                </div>
                {forma === "multiplas" && (
                  <ul className="mt-2 space-y-1">
                    {multi.map((p, i) => (
                      <li key={i} className="flex justify-between text-xs font-bold text-slate-600">
                        <span>
                          {formas.find((f) => f.key === p.forma_pagamento)?.label}
                          {p.forma_pagamento === "credito" && Number(p.parcelas) > 1
                            ? ` ${p.parcelas}x`
                            : ""}
                        </span>
                        <span>{brl(Number(p.valor) || 0)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              {totalTaxaMulti > 0 && (
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-slate-500 font-bold">Taxa estimada</span>
                  <span className="text-red-600 font-black">− {brl(totalTaxaMulti)}</span>
                </div>
              )}
              {totalTaxaMulti > 0 && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-bold">Líquido estimado</span>
                  <span className="text-emerald-600 font-black">
                    {brl(Math.max(0, totalVenda - totalTaxaMulti))}
                  </span>
                </div>
              )}
              {trocoAtual > 0 && (
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-bold">Troco</span>
                  <span className="text-emerald-600 font-black">{brl(trocoAtual)}</span>
                </div>
              )}
            </div>

            {precisaMaquininha && (
              <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
                Selecione a maquininha usada nesta cobrança.
              </div>
            )}
            {saldoInvalido && (
              <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800">
                {precisaCliente
                  ? "Selecione um cliente para usar Crédito da Loja ou Saldo de Troca."
                  : `Saldo insuficiente. Disponível: ${brl(saldoCliente)} — solicitado: ${brl(usoSaldo)}.`}
              </div>
            )}
            <Button
              disabled={
                loading ||
                saldoInvalido ||
                precisaMaquininha ||
                valorRecebidoInvalido ||
                (forma === "multiplas" && diferenca !== 0)
              }
              onClick={onContinue}
              className="w-full h-14 rounded-xl bg-blue-600 hover:bg-blue-700 font-black text-sm shadow-lg shadow-blue-600/20 gap-2"
            >
              {loading ? (
                "Processando..."
              ) : (
                <>
                  Finalizar venda <ChevronRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between bg-white rounded-3xl border border-slate-100 p-4">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={onBack}
            className="h-12 rounded-xl font-black text-xs gap-2"
          >
            <ChevronLeft className="w-4 h-4" /> Voltar
          </Button>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total</p>
            <p className="text-lg font-black text-blue-600">{brl(totalVenda)}</p>
          </div>
        </div>
        <Button
          onClick={onContinue}
          disabled={
            loading ||
            saldoInvalido ||
            precisaMaquininha ||
            valorRecebidoInvalido ||
            (forma === "multiplas" && diferenca !== 0)
          }
          className="h-12 px-8 rounded-xl bg-blue-600 hover:bg-blue-700 font-black text-xs uppercase tracking-widest gap-2 shadow-lg shadow-blue-600/20"
        >
          <Check className="w-4 h-4" /> Finalizar venda · {brl(totalVenda)}{" "}
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
};

const FormaCard: React.FC<{ active: boolean; onClick: () => void; icon: any; label: string }> = ({
  active,
  onClick,
  icon: Icon,
  label,
}) => (
  <button
    onClick={onClick}
    className={cn(
      "relative h-24 rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all",
      active
        ? "border-blue-600 bg-blue-50/50 shadow-sm"
        : "border-slate-100 bg-white hover:border-slate-200",
    )}
  >
    <Icon className={cn("w-6 h-6", active ? "text-blue-600" : "text-slate-500")} />
    <span className={cn("text-xs font-black", active ? "text-blue-600" : "text-slate-700")}>
      {label}
    </span>
    {active && (
      <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center">
        <Check className="w-3 h-3" />
      </span>
    )}
  </button>
);

/**
 * Painel "Preço sugerido" do cadastro de produto. A senhora informa só o preço
 * de compra; o preço vem dos custos fixos, da meta do mês e do lucro desejado.
 * Nunca troca o preço sozinho: só preenche quando clicar em "Usar sugestão".
 */
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { usePrecoSugeridoBase } from "@/hooks/use-preco-sugerido";
import { calcularPrecoSugerido } from "@/lib/preco-sugerido";

const BRL = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const P = (v: number) => `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;

export function PrecoSugerido({
  custo,
  precoAtual,
  onUsar,
}: {
  /** Preço de compra digitado, em reais. */
  custo: number;
  /** Preço de venda atual do formulário, em reais. */
  precoAtual: number;
  onUsar: (preco: number) => void;
}) {
  const b = usePrecoSugeridoBase();
  const [lucroTxt, setLucroTxt] = useState(String(b.lucroPct));
  const [aberto, setAberto] = useState(false);
  useEffect(() => setLucroTxt(String(b.lucroPct).replace(".", ",")), [b.lucroPct]);

  const r = calcularPrecoSugerido({
    custo,
    fixos: b.fixos,
    meta: b.meta,
    variaveisPct: b.variaveisPct,
    lucroPct: b.lucroPct,
  });

  const caixa =
    "mt-3 rounded-lg border border-[#C7D7FE] bg-[#EEF3FF] px-3 py-2.5 text-[13px] text-[#1A44B4]";

  if (b.carregando) return null;
  if (!r.ok) {
    const msg = {
      sem_custo: "Digite o preço de compra para ver o preço sugerido.",
      sem_meta: "Para sugerir o preço, cadastre a meta de venda do mês da loja.",
      sem_fixos: "Para sugerir o preço, cadastre os custos fixos da loja.",
      percentuais_altos:
        "Os custos por venda e o lucro desejado somam quase 100% da venda e não deixam espaço para o custo do produto. Diminua o lucro desejado ou os custos por venda.",
    }[r.motivo];
    return (
      <div className={caixa} data-testid="preco-sugerido-aviso">
        {msg}{" "}
        {r.motivo === "sem_meta" && (
          <Link to="/app/metas" className="font-medium underline">
            Cadastrar meta
          </Link>
        )}
        {r.motivo === "sem_fixos" && (
          <Link to="/app/financeiro/custos" className="font-medium underline">
            Abrir custos
          </Link>
        )}
      </div>
    );
  }

  const igual = Math.abs(precoAtual - r.preco) < 0.005;
  return (
    <div className={caixa} data-testid="preco-sugerido">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-[12px]">Preço sugerido</div>
          <div className="text-[22px] font-semibold tabular-nums text-[#101828]">
            {BRL(r.preco)}
          </div>
        </div>
        <button
          type="button"
          disabled={igual}
          onClick={() => onUsar(r.preco)}
          className="h-10 rounded-lg bg-[#1A56DB] px-4 text-[14px] font-medium text-white disabled:opacity-50"
        >
          {igual ? "Em uso" : "Usar sugestão"}
        </button>
      </div>
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className="mt-1.5 text-[13px] underline"
        aria-expanded={aberto}
      >
        {aberto ? "Esconder como calculei" : "Ver como calculei"}
      </button>
      {r.metaAjustada && (
        <div
          className="mt-2 rounded-md bg-[#FFF4E0] px-2 py-1.5 text-[12px] text-[#6B3A00]"
          data-testid="meta-ajustada"
        >
          A meta cadastrada ({BRL(b.meta)}) é baixa demais: os custos fixos viram{" "}
          {P((b.fixos / b.meta) * 100)} de cada venda e quase não sobra para o custo do produto.
          Calculei com {BRL(r.metaUsada)}, o mínimo para um preço viável.{" "}
          <Link to="/app/metas" className="font-medium underline">
            Corrigir a meta
          </Link>
        </div>
      )}
      {aberto && (
        <div className="mt-2 space-y-1 text-[13px] text-[#344054]">
          <div className="flex justify-between">
            <span>
              Custos fixos ({BRL(b.fixos)}) ÷ meta do mês ({BRL(r.metaUsada)})
            </span>
            <b className="tabular-nums">{P(r.fixosPct)}</b>
          </div>
          <div className="flex justify-between">
            <span>Custos por venda (comissão, cartão, impostos)</span>
            <b className="tabular-nums">{P(b.variaveisPct)}</b>
          </div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="lucro-desejado">Lucro desejado</label>
            <span className="flex items-center gap-1">
              <input
                id="lucro-desejado"
                value={lucroTxt}
                inputMode="decimal"
                onChange={(e) => setLucroTxt(e.target.value)}
                onBlur={async () => {
                  const v = Number(lucroTxt.replace(",", "."));
                  if (!Number.isFinite(v) || v < 0 || v > 90) {
                    setLucroTxt(String(b.lucroPct).replace(".", ","));
                    return toast.error("Informe um lucro entre 0% e 90%");
                  }
                  if (v !== b.lucroPct) {
                    try {
                      await b.salvarLucro(v);
                      toast.success("Lucro desejado salvo");
                    } catch {
                      toast.error("Não foi possível salvar o lucro desejado");
                    }
                  }
                }}
                className="h-8 w-16 rounded-md border border-[#D0D5DD] bg-white px-2 text-right tabular-nums"
              />
              %
            </span>
          </div>
          <div className="flex justify-between border-t border-[#C7D7FE] pt-1">
            <span>
              Preço de compra {BRL(custo)} ÷{" "}
              {(1 - r.somaPct / 100).toLocaleString("pt-BR", { maximumFractionDigits: 3 })}
            </span>
            <b className="tabular-nums">{BRL(r.precoExato)}</b>
          </div>
          <div className="text-[12px] text-[#475467]">
            Arredondado para o preço de vitrine (termina em 9,90).
          </div>
          {b.repetidos > 0 && (
            <div className="rounded-md bg-[#FFF4E0] px-2 py-1.5 text-[12px] text-[#6B3A00]">
              Há {b.repetidos}{" "}
              {b.repetidos === 1 ? "custo fixo repetido" : "custos fixos repetidos"} na tela de
              custos. Isso deixa o preço sugerido mais alto do que o necessário.{" "}
              <Link to="/app/financeiro/custos" className="font-medium underline">
                Revisar
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

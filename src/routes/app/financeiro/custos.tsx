/**
 * VENDY360-DOC — Rota /app/financeiro/custos
 * Arquivo: src/routes/app/financeiro/custos.tsx
 *
 * Custos e taxas da loja (layout aprovado no protótipo, PC e celular):
 * 4 números no topo, abas (Fixos, Por venda, Mercadoria, Maquininhas),
 * tabela editável com salvamento automático ao sair do campo,
 * aviso de custos repetidos (só sinaliza, nunca apaga sozinho).
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCustos, type Custo, type CustoTipo } from "@/hooks/use-custos";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";

export const Route = createFileRoute("/app/financeiro/custos")({
  component: CustosPage,
});

const BRL = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const PCT = (v: number) =>
  `${v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
const num2 = (v: number) =>
  v.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  });
const parseNum = (s: string) => {
  const n = parseFloat(String(s).replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

type Aba = "fixos" | "var" | "merc" | "taxas";
type CustoExt = Custo & { dia_vencimento?: number | null; pago_em?: string | null };

const PRIMARY = "#1A56DB";
const inputCls =
  "h-11 lg:h-9 rounded-[10px] lg:rounded-lg border border-[#D0D5DD] bg-white px-2.5 text-[15px] lg:text-[14px] tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A56DB]";

function useMesAtual() {
  return useMemo(() => {
    const d = new Date();
    const ym = d.toISOString().slice(0, 7);
    const nome = d.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const [a, m] = ym.split("-").map(Number);
    const prox = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, "0")}`;
    return {
      ym,
      inicio: `${ym}-01`,
      fim: `${prox}-01`,
      rotulo: nome.charAt(0).toUpperCase() + nome.slice(1).replace(" de ", " de "),
      hoje: d.getDate(),
    };
  }, []);
}

function ValorInput({
  valor,
  onSave,
  label,
  sufixo,
  prefixo,
  largura,
}: {
  valor: number;
  onSave: (v: number) => void;
  label: string;
  sufixo?: string;
  prefixo?: string;
  largura?: string;
}) {
  const [txt, setTxt] = useState(num2(valor));
  const [foco, setFoco] = useState(false);
  useEffect(() => {
    if (!foco) setTxt(num2(valor));
  }, [valor, foco]);
  return (
    <label className="flex items-center gap-1.5 text-[14px]">
      {prefixo && <span className="text-[#667085]">{prefixo}</span>}
      <input
        value={txt}
        inputMode="decimal"
        aria-label={label}
        onFocus={() => setFoco(true)}
        onChange={(e) => setTxt(e.target.value)}
        onBlur={() => {
          setFoco(false);
          const v = parseNum(txt);
          setTxt(num2(v));
          if (v !== Number(valor)) onSave(v);
        }}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className={`${inputCls} ${largura ?? "w-full lg:max-w-[130px]"}`}
      />
      {sufixo && <span className="text-[#667085]">{sufixo}</span>}
    </label>
  );
}

function DiaInput({
  dia,
  onSave,
  nome,
}: {
  dia?: number | null;
  onSave: (d: number | null) => void;
  nome: string;
}) {
  const [txt, setTxt] = useState(dia ? String(dia).padStart(2, "0") : "");
  useEffect(() => setTxt(dia ? String(dia).padStart(2, "0") : ""), [dia]);
  return (
    <label className="flex items-center gap-1.5 text-[13px] lg:text-[14px] text-[#344054]">
      <span className="whitespace-nowrap text-[#667085] lg:text-[#344054]">
        <span className="lg:hidden">vence dia</span>
        <span className="hidden lg:inline">dia</span>
      </span>
      <input
        value={txt}
        inputMode="numeric"
        maxLength={2}
        placeholder="—"
        aria-label={`Dia do vencimento de ${nome}`}
        onChange={(e) => setTxt(e.target.value.replace(/\D/g, ""))}
        onBlur={() => {
          const v = parseInt(txt, 10);
          const novo = v >= 1 && v <= 31 ? v : null;
          setTxt(novo ? String(novo).padStart(2, "0") : "");
          if (novo !== (dia ?? null)) onSave(novo);
        }}
        onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        className="h-11 w-14 rounded-[10px] border border-[#D0D5DD] bg-white px-1 text-center text-[15px] lg:h-9 lg:w-12 lg:rounded-lg lg:text-[14px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A56DB]"
      />
    </label>
  );
}

function Menu({
  nome,
  onRenomear,
  onDuplicar,
  onRemover,
}: {
  nome: string;
  onRenomear: () => void;
  onDuplicar: () => void;
  onRemover: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Mais ações de ${nome}`}
          className="h-11 w-11 lg:h-8 lg:w-8 rounded-lg text-[18px] text-[#5A6472] hover:bg-[#F2F4F7] focus-visible:outline-2 focus-visible:outline-[#1A56DB]"
        >
          ⋯
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onRenomear}>Renomear</DropdownMenuItem>
        <DropdownMenuItem onSelect={onDuplicar}>Duplicar</DropdownMenuItem>
        <DropdownMenuItem onSelect={onRemover} className="text-red-600">
          Remover
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Nome({
  c,
  editando,
  onFim,
  onSave,
  repetido,
}: {
  c: Custo;
  editando: boolean;
  onFim: () => void;
  onSave: (n: string) => void;
  repetido: boolean;
}) {
  const [txt, setTxt] = useState(c.nome);
  useEffect(() => setTxt(c.nome), [c.nome]);
  if (editando) {
    return (
      <input
        autoFocus
        value={txt}
        aria-label="Nome do custo"
        onChange={(e) => setTxt(e.target.value)}
        onBlur={() => {
          const n = txt.trim();
          if (n.length >= 2 && n !== c.nome) onSave(n);
          onFim();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") {
            setTxt(c.nome);
            onFim();
          }
        }}
        className={`${inputCls} w-full`}
      />
    );
  }
  return (
    <span className="min-w-0 truncate text-[15px] lg:text-[14px] font-medium">
      {c.nome}
      {repetido && (
        <span className="ml-2 rounded-full bg-[#FFF4E0] px-2 py-0.5 text-[11px] font-medium text-[#8A4B00]">
          repetido
        </span>
      )}
    </span>
  );
}

function CustosPage() {
  const { custos, grouped, isLoading, criarCompleto, atualizar, remover } = useCustos();
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const mes = useMesAtual();
  const [aba, setAba] = useState<Aba>("fixos");
  const [revisando, setRevisando] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [removerAlvo, setRemoverAlvo] = useState<Custo | null>(null);
  const [novoAberto, setNovoAberto] = useState(false);
  const [salvoEm, setSalvoEm] = useState<number | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: ["custos", tenantId] });
  const marcarSalvo = () => setSalvoEm(Date.now());
  useEffect(() => {
    if (!salvoEm) return;
    const t = setTimeout(() => setSalvoEm(null), 2500);
    return () => clearTimeout(t);
  }, [salvoEm]);

  const patch = async (id: string, campos: Record<string, unknown>) => {
    const { error } = await supabase
      .from("custos")
      .update(campos as never)
      .eq("id", id);
    if (error) return toast.error(error.message);
    marcarSalvo();
    refresh();
  };
  const salvarValor = async (id: string, valor: number) => {
    try {
      await atualizar.mutateAsync({ id, valor });
      marcarSalvo();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar");
    }
  };
  const salvarNome = async (id: string, nome: string) => {
    try {
      await atualizar.mutateAsync({ id, nome });
      marcarSalvo();
    } catch {
      toast.error("Não foi possível renomear: já existe um custo com esse nome");
    }
  };
  const duplicar = async (c: Custo) => {
    try {
      let nome = `${c.nome} (cópia)`;
      let n = 2;
      while (custos.some((x) => x.tipo === c.tipo && x.nome === nome))
        nome = `${c.nome} (cópia ${n++})`;
      await criarCompleto.mutateAsync({
        nome,
        tipo: c.tipo,
        valor: Number(c.valor || 0),
        dia_vencimento: (c as CustoExt).dia_vencimento ?? null,
      });
      toast.success("Custo duplicado");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao duplicar");
    }
  };
  const confirmarRemocao = async () => {
    if (!removerAlvo) return;
    const alvo = removerAlvo;
    setRemoverAlvo(null);
    try {
      await remover.mutateAsync(alvo.id);
      toast.success(`"${alvo.nome}" removido`, {
        action: {
          label: "Desfazer",
          onClick: async () => {
            const { error } = await supabase
              .from("custos")
              .update({ ativo: true })
              .eq("id", alvo.id);
            if (error) toast.error(error.message);
            else refresh();
          },
        },
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao remover");
    }
  };

  // ---------- números do topo ----------
  const fixos = grouped.fixo as CustoExt[];
  const pagaNoMes = (c: CustoExt) => (c.pago_em ?? "").slice(0, 7) === mes.ym;
  const totFixo = fixos.reduce((s, c) => s + Number(c.valor || 0), 0);
  const totPago = fixos.filter(pagaNoMes).reduce((s, c) => s + Number(c.valor || 0), 0);
  const totAPagar = totFixo - totPago;
  const varPct = grouped.variavel.reduce((s, c) => s + Number(c.valor || 0), 0);
  const proximo = useMemo(() => {
    const abertos = fixos.filter((c) => !pagaNoMes(c) && Number(c.valor) > 0 && c.dia_vencimento);
    if (!abertos.length) return null;
    const ord = [...abertos].sort((a, b) => (a.dia_vencimento ?? 0) - (b.dia_vencimento ?? 0));
    return ord.find((c) => (c.dia_vencimento ?? 0) >= mes.hoje) ?? ord[0];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixos, mes.hoje, mes.ym]);

  // ---------- repetidos (só sinaliza) ----------
  const repetidos = useMemo(() => {
    const porNome = new Map<string, Custo[]>();
    for (const c of fixos) {
      const k = norm(c.nome);
      porNome.set(k, [...(porNome.get(k) ?? []), c]);
    }
    const grupos = [...porNome.values()].filter((g) => g.length > 1);
    return {
      ids: new Set(grupos.flat().map((c) => c.id)),
      nomes: grupos.map((g) => g[0].nome.trim().replace(/^./, (m) => m.toUpperCase())),
    };
  }, [fixos]);
  const listaFixos = revisando
    ? [...fixos]
        .filter((c) => repetidos.ids.has(c.id))
        .sort((a, b) => norm(a.nome).localeCompare(norm(b.nome)))
    : fixos;
  useEffect(() => {
    if (revisando && repetidos.ids.size === 0) setRevisando(false);
  }, [revisando, repetidos.ids.size]);

  // ---------- margem (para "vender para cobrir") ----------
  const { data: margemMedia } = useQuery({
    queryKey: ["custos-margem", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select("preco_custo,preco_venda")
        .eq("tenant_id", tenantId!)
        .limit(2000);
      if (error) throw error;
      const ms = (data ?? [])
        .filter((p) => Number(p.preco_venda) > 0 && Number(p.preco_custo) > 0)
        .map((p) => 1 - Number(p.preco_custo) / Number(p.preco_venda));
      return ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : null;
    },
  });
  const contribuicao = margemMedia != null ? margemMedia - varPct / 100 : null;
  const equilibrio = contribuicao && contribuicao > 0 ? totFixo / contribuicao : null;

  // ---------- compras do mês (automático) ----------
  const { data: comprasMes } = useQuery({
    queryKey: ["custos-compras-mes", tenantId, mes.ym],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("compras")
        .select("valor_total_cents")
        .eq("tenant_id", tenantId!)
        .gte("data_compra", mes.inicio)
        .lt("data_compra", mes.fim);
      if (error) throw error;
      const rows = data ?? [];
      return {
        qtd: rows.length,
        total: rows.reduce((s, r) => s + Number(r.valor_total_cents || 0), 0) / 100,
      };
    },
  });

  // ---------- taxas das maquininhas ----------
  const { data: taxasMaq = [] } = useQuery({
    queryKey: ["custos-taxas-resumo", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("financeiro_taxas_maquininhas")
        .select("metodo,parcelas,taxa_porcentagem,nome_maquininha,ativo")
        .eq("tenant_id", tenantId!)
        .eq("ativo", true)
        .order("nome_maquininha")
        .limit(60);
      if (error) throw error;
      return data ?? [];
    },
  });
  const taxaDe = (metodo: string) => {
    const t = taxasMaq.find((x) => x.metodo === metodo);
    return t ? PCT(Number(t.taxa_porcentagem)) : "—";
  };
  const taxaParcelado = () => {
    const v = taxasMaq
      .filter(
        (x) => x.metodo === "credito_parcelado" && (x.parcelas ?? 0) >= 2 && (x.parcelas ?? 0) <= 6,
      )
      .map((x) => Number(x.taxa_porcentagem));
    if (!v.length) return "—";
    const mn = Math.min(...v);
    const mx = Math.max(...v);
    return mn === mx ? PCT(mn) : `${PCT(mn)} a ${PCT(mx)}`;
  };

  const abas: { id: Aba; longo: string; curto: string }[] = [
    { id: "fixos", longo: "Fixos", curto: "Fixos" },
    { id: "var", longo: "Por venda (%)", curto: "Por venda" },
    { id: "merc", longo: "Mercadoria", curto: "Mercadoria" },
    { id: "taxas", longo: "Taxas das maquininhas", curto: "Maquininhas" },
  ];

  const cartao = "rounded-xl border border-[#E4E7EC] bg-white";

  return (
    <div className="flex flex-col gap-3.5 lg:gap-[18px]">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] lg:text-[24px] font-semibold text-[#101828]">
            Custos e taxas
          </h1>
          <p className="mt-1 text-[13px] lg:text-[14px] text-[#5A6472]">
            <span className="hidden lg:inline">
              O que a loja gasta por mês e quanto cada forma de pagamento custa. {mes.rotulo}.
            </span>
            <span className="lg:hidden">{mes.rotulo}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNovoAberto(true)}
          className="h-11 lg:h-10 rounded-[10px] lg:rounded-lg px-3.5 lg:px-4 text-[14px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A56DB]"
          style={{ background: PRIMARY }}
        >
          <span className="lg:hidden">+ Novo</span>
          <span className="hidden lg:inline">+ Novo custo</span>
        </button>
      </div>

      {/* 4 números */}
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4 lg:gap-3">
        <div className={`${cartao} p-3 lg:p-4`}>
          <div className="text-[12px] lg:text-[13px] text-[#5A6472]">
            <span className="lg:hidden">Fixos no mês</span>
            <span className="hidden lg:inline">Custos fixos no mês</span>
          </div>
          <div className="mt-0.5 text-[19px] lg:mt-1 lg:text-[26px] font-semibold tabular-nums">
            {BRL(totFixo)}
          </div>
          <div className="mt-0.5 hidden text-[12px] text-[#5A6472] lg:block">
            {fixos.length} itens
          </div>
        </div>
        <div className={`${cartao} p-3 lg:p-4`}>
          <div className="text-[12px] lg:text-[13px] text-[#5A6472]">Já pago</div>
          <div className="mt-0.5 text-[19px] lg:mt-1 lg:text-[26px] font-semibold tabular-nums text-[#067647]">
            {BRL(totPago)}
          </div>
          <div className="mt-0.5 hidden text-[12px] text-[#5A6472] lg:block">
            {totFixo > 0 ? Math.round((totPago / totFixo) * 100) : 0}% do mês
          </div>
        </div>
        <div className={`${cartao} p-3 lg:p-4`}>
          <div className="text-[12px] lg:text-[13px] text-[#5A6472]">A pagar</div>
          <div className="mt-0.5 text-[19px] lg:mt-1 lg:text-[26px] font-semibold tabular-nums text-[#8A4B00]">
            {BRL(totAPagar)}
          </div>
          <div className="mt-0.5 hidden text-[12px] text-[#5A6472] lg:block">
            {proximo
              ? `próximo: ${proximo.nome.trim()}, dia ${proximo.dia_vencimento}`
              : "sem vencimentos definidos"}
          </div>
        </div>
        <div className={`${cartao} p-3 lg:p-4`}>
          <div className="text-[12px] lg:text-[13px] text-[#5A6472]">
            <span className="lg:hidden">Vender para cobrir</span>
            <span className="hidden lg:inline">Vender por mês para cobrir tudo</span>
          </div>
          <div className="mt-0.5 text-[19px] lg:mt-1 lg:text-[26px] font-semibold tabular-nums">
            {equilibrio ? BRL(Math.round(equilibrio / 10) * 10) : "—"}
          </div>
          <div className="mt-0.5 hidden text-[12px] text-[#5A6472] lg:block">
            {contribuicao && contribuicao > 0
              ? `considerando margem de ${Math.round(contribuicao * 100)}%`
              : "cadastre o custo dos produtos"}
          </div>
        </div>
      </div>

      {/* Aviso de repetidos */}
      {repetidos.ids.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[#F5D9A3] bg-[#FFF4E0] px-3 py-2.5 lg:px-3.5">
          <span className="text-[13px] lg:text-[14px] leading-snug text-[#6B3A00]">
            {repetidos.nomes.length}{" "}
            {repetidos.nomes.length === 1 ? "custo parece repetido" : "custos parecem repetidos"}:{" "}
            {repetidos.nomes.join(", ")}. Eles podem estar inflando o total.
          </span>
          <button
            type="button"
            onClick={() => {
              setAba("fixos");
              setRevisando((v) => !v);
            }}
            className="h-9 rounded-lg border border-[#C98A2B] bg-white px-3.5 text-[13px] font-medium text-[#6B3A00] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A56DB]"
          >
            {revisando ? "Mostrar todos" : "Revisar repetidos"}
          </button>
        </div>
      )}

      {/* Abas */}
      <div className="flex gap-2 overflow-x-auto pb-0.5 lg:flex-wrap lg:gap-1.5" role="tablist">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={aba === a.id}
            onClick={() => setAba(a.id)}
            className={`h-11 lg:h-[38px] flex-none rounded-[22px] lg:rounded-lg px-4 text-[14px] font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A56DB] ${
              aba === a.id
                ? "border-0 bg-[#1A56DB] text-white"
                : "border border-[#D0D5DD] bg-white text-[#344054]"
            }`}
          >
            <span className="lg:hidden">{a.curto}</span>
            <span className="hidden lg:inline">{a.longo}</span>
          </button>
        ))}
      </div>

      {isLoading && (
        <div className={`${cartao} p-8 text-center text-[13px] text-[#667085]`}>
          Carregando custos…
        </div>
      )}

      {/* FIXOS */}
      {!isLoading && aba === "fixos" && (
        <>
          {/* PC: tabela */}
          <div className={`${cartao} hidden overflow-hidden lg:block`}>
            <div className="grid grid-cols-[minmax(0,2.2fr)_minmax(0,1.2fr)_minmax(0,0.9fr)_minmax(0,1fr)_40px] gap-3 border-b border-[#E4E7EC] bg-[#FAFBFC] px-5 py-2.5 text-[12px] text-[#5A6472]">
              <span>Despesa</span>
              <span>Valor mensal</span>
              <span>Vence</span>
              <span>Estado</span>
              <span />
            </div>
            {listaFixos.length === 0 && (
              <div className="px-5 py-8 text-center text-[14px] text-[#667085]">
                Nenhum custo fixo ainda. Use “+ Novo custo”.
              </div>
            )}
            {listaFixos.map((c) => {
              const paga = pagaNoMes(c);
              return (
                <div
                  key={c.id}
                  className="grid grid-cols-[minmax(0,2.2fr)_minmax(0,1.2fr)_minmax(0,0.9fr)_minmax(0,1fr)_40px] items-center gap-3 border-b border-[#EEF0F3] px-5 py-2.5"
                >
                  <Nome
                    c={c}
                    editando={editandoId === c.id}
                    onFim={() => setEditandoId(null)}
                    onSave={(n) => salvarNome(c.id, n)}
                    repetido={repetidos.ids.has(c.id)}
                  />
                  <ValorInput
                    valor={Number(c.valor || 0)}
                    label={`Valor mensal de ${c.nome}`}
                    prefixo="R$"
                    onSave={(v) => salvarValor(c.id, v)}
                  />
                  <DiaInput
                    dia={c.dia_vencimento}
                    nome={c.nome}
                    onSave={(d) => patch(c.id, { dia_vencimento: d })}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      patch(c.id, { pago_em: paga ? null : new Date().toISOString().slice(0, 10) })
                    }
                    aria-label={`${paga ? "Marcar como a pagar" : "Marcar como paga"}: ${c.nome}`}
                    className={`h-[30px] w-fit rounded-full px-3 text-[13px] font-medium ${
                      paga ? "bg-[#E7F6EC] text-[#067647]" : "bg-[#FFF4E0] text-[#8A4B00]"
                    }`}
                  >
                    {paga ? "Paga" : "A pagar"}
                  </button>
                  <Menu
                    nome={c.nome}
                    onRenomear={() => setEditandoId(c.id)}
                    onDuplicar={() => duplicar(c)}
                    onRemover={() => setRemoverAlvo(c)}
                  />
                </div>
              );
            })}
            <div className="flex items-center justify-between bg-[#FAFBFC] px-5 py-3 text-[14px]">
              <span className="text-[#5A6472]" aria-live="polite">
                {salvoEm ? "✓ Salvo" : "Alterações são salvas ao sair do campo"}
              </span>
              <span className="font-semibold tabular-nums">
                Total {BRL(listaFixos.reduce((s, c) => s + Number(c.valor || 0), 0))}
              </span>
            </div>
          </div>

          {/* Celular: cartões */}
          <div className="flex flex-col gap-2.5 lg:hidden">
            {listaFixos.length === 0 && (
              <div className={`${cartao} p-6 text-center text-[14px] text-[#667085]`}>
                Nenhum custo fixo ainda. Toque em “+ Novo”.
              </div>
            )}
            {listaFixos.map((c) => {
              const paga = pagaNoMes(c);
              return (
                <div key={c.id} className={`${cartao} flex flex-col gap-2 px-3.5 py-3`}>
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <Nome
                        c={c}
                        editando={editandoId === c.id}
                        onFim={() => setEditandoId(null)}
                        onSave={(n) => salvarNome(c.id, n)}
                        repetido={repetidos.ids.has(c.id)}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        patch(c.id, {
                          pago_em: paga ? null : new Date().toISOString().slice(0, 10),
                        })
                      }
                      aria-label={`${paga ? "Marcar como a pagar" : "Marcar como paga"}: ${c.nome}`}
                      className={`h-11 min-w-[76px] rounded-[22px] px-3 text-[13px] font-medium ${
                        paga ? "bg-[#E7F6EC] text-[#067647]" : "bg-[#FFF4E0] text-[#8A4B00]"
                      }`}
                    >
                      {paga ? "Paga" : "A pagar"}
                    </button>
                    <Menu
                      nome={c.nome}
                      onRenomear={() => setEditandoId(c.id)}
                      onDuplicar={() => duplicar(c)}
                      onRemover={() => setRemoverAlvo(c)}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <ValorInput
                      valor={Number(c.valor || 0)}
                      label={`Valor mensal de ${c.nome}`}
                      prefixo="R$"
                      largura="w-[104px]"
                      onSave={(v) => salvarValor(c.id, v)}
                    />
                    <DiaInput
                      dia={c.dia_vencimento}
                      nome={c.nome}
                      onSave={(d) => patch(c.id, { dia_vencimento: d })}
                    />
                  </div>
                </div>
              );
            })}
            <div className="flex justify-between px-0.5 py-1 text-[14px]">
              <span className="text-[#5A6472]" aria-live="polite">
                {salvoEm ? "✓ Salvo" : "Total fixos"}
              </span>
              <span className="font-semibold tabular-nums">
                {BRL(listaFixos.reduce((s, c) => s + Number(c.valor || 0), 0))}
              </span>
            </div>
          </div>
        </>
      )}

      {/* POR VENDA (%) */}
      {!isLoading && aba === "var" && (
        <div className={`${cartao} p-4 lg:p-5`}>
          <p className="mb-3.5 text-[13px] lg:text-[14px] text-[#5A6472]">
            Porcentagens que saem de cada venda. Entram no cálculo do lucro do PDV.
          </p>
          <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-3 lg:gap-3.5">
            {grouped.variavel.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-[10px] border border-[#E4E7EC] p-3.5 lg:flex-col lg:items-start lg:justify-start"
              >
                <div className="min-w-0 flex-1 text-[15px] font-medium lg:flex-none lg:text-[13px] lg:font-normal lg:text-[#5A6472]">
                  {editandoId === c.id ? (
                    <Nome
                      c={c}
                      editando
                      onFim={() => setEditandoId(null)}
                      onSave={(n) => salvarNome(c.id, n)}
                      repetido={false}
                    />
                  ) : (
                    c.nome
                  )}
                </div>
                <div className="flex items-center gap-1 lg:w-full lg:justify-between">
                  <ValorInput
                    valor={Number(c.valor || 0)}
                    label={`${c.nome} em porcentagem`}
                    sufixo="%"
                    largura="w-20 lg:max-w-[90px]"
                    onSave={(v) => salvarValor(c.id, Math.min(v, 100))}
                  />
                  <Menu
                    nome={c.nome}
                    onRenomear={() => setEditandoId(c.id)}
                    onDuplicar={() => duplicar(c)}
                    onRemover={() => setRemoverAlvo(c)}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-3.5 flex justify-between border-t border-[#EEF0F3] pt-3 text-[14px]">
            <span className="text-[#5A6472]">Total sobre cada venda</span>
            <span className="font-semibold tabular-nums">{PCT(varPct)}</span>
          </div>
        </div>
      )}

      {/* MERCADORIA */}
      {!isLoading && aba === "merc" && (
        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2 lg:gap-3.5">
          <div className={`${cartao} p-3.5 lg:p-5`}>
            <div className="text-[12px] lg:text-[13px] text-[#5A6472]">
              Compras do mês (automático)
            </div>
            <div className="mt-0.5 text-[22px] lg:mt-1 lg:text-[26px] font-semibold tabular-nums">
              {BRL(comprasMes?.total ?? 0)}
            </div>
            <p className="mt-1.5 text-[13px] text-[#5A6472]">
              {comprasMes?.qtd ?? 0}{" "}
              {(comprasMes?.qtd ?? 0) === 1 ? "compra registrada" : "compras registradas"} em{" "}
              {mes.rotulo.split(" ")[0].toLowerCase()}, vindas de Compras.
            </p>
            <Link
              to="/app/compras"
              className="mt-2.5 inline-block text-[14px] text-[#1A44B4] hover:underline"
            >
              Ver compras
            </Link>
          </div>
          <div className={`${cartao} p-3.5 lg:p-5`}>
            <div className="text-[12px] lg:text-[13px] text-[#5A6472]">Complemento manual</div>
            {grouped.cmv.length === 0 && (
              <div className="mt-2 flex items-center gap-1.5 text-[14px]">
                <span className="text-[#667085]">R$ 0,00</span>
              </div>
            )}
            <div className="mt-2 flex flex-col gap-2">
              {grouped.cmv.map((c) => (
                <div key={c.id} className="flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    {grouped.cmv.length > 1 || editandoId === c.id ? (
                      <div className="mb-1">
                        <Nome
                          c={c}
                          editando={editandoId === c.id}
                          onFim={() => setEditandoId(null)}
                          onSave={(n) => salvarNome(c.id, n)}
                          repetido={false}
                        />
                      </div>
                    ) : null}
                    <ValorInput
                      valor={Number(c.valor || 0)}
                      label={`Complemento manual: ${c.nome}`}
                      prefixo="R$"
                      largura="w-[140px] lg:max-w-[160px]"
                      onSave={(v) => salvarValor(c.id, v)}
                    />
                  </div>
                  <Menu
                    nome={c.nome}
                    onRenomear={() => setEditandoId(c.id)}
                    onDuplicar={() => duplicar(c)}
                    onRemover={() => setRemoverAlvo(c)}
                  />
                </div>
              ))}
            </div>
            <p className="mt-2 text-[13px] text-[#5A6472]">
              Use só para gastos que não passaram pelas Compras, como frete avulso.
            </p>
            <button
              type="button"
              onClick={() => setNovoAberto(true)}
              className="mt-2 text-[14px] text-[#1A44B4] hover:underline"
            >
              + Adicionar complemento
            </button>
          </div>
        </div>
      )}

      {/* TAXAS */}
      {!isLoading && aba === "taxas" && (
        <div className={`${cartao} overflow-hidden`}>
          <div className="hidden grid-cols-[minmax(0,2fr)_minmax(0,1fr)] border-b border-[#E4E7EC] bg-[#FAFBFC] px-5 py-2.5 text-[12px] text-[#5A6472] lg:grid">
            <span>Forma de pagamento</span>
            <span>Taxa</span>
          </div>
          {[
            ["Débito", taxaDe("debito")],
            ["Crédito à vista", taxaDe("credito_vista")],
            ["Crédito de 2 a 6x", taxaParcelado()],
            ["PIX", taxaDe("pix")],
          ].map(([k, v]) => (
            <div
              key={k}
              className="flex items-center justify-between border-b border-[#EEF0F3] px-3.5 py-3.5 text-[15px] lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:px-5 lg:py-3 lg:text-[14px]"
            >
              <span>{k}</span>
              <span className="font-semibold tabular-nums">{v}</span>
            </div>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#EEF3FF] px-3.5 py-3 text-[13px] text-[#1A44B4] lg:px-5">
            <span>O PDV usa essas taxas para mostrar o lucro de cada venda.</span>
            <Link to="/app/financeiro/taxas" className="font-medium hover:underline">
              Editar taxas
            </Link>
          </div>
        </div>
      )}

      <NovoCustoDialog
        aberto={novoAberto}
        onOpenChange={setNovoAberto}
        abaAtual={aba}
        custos={custos}
        onCriar={async (v) => {
          await criarCompleto.mutateAsync(v);
          toast.success("Custo adicionado");
          marcarSalvo();
        }}
      />

      <AlertDialog open={!!removerAlvo} onOpenChange={(o) => !o && setRemoverAlvo(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover “{removerAlvo?.nome}”?</AlertDialogTitle>
            <AlertDialogDescription>
              O custo sai dos totais deste mês. Depois de remover, a senhora tem alguns segundos
              para desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmarRemocao}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function NovoCustoDialog({
  aberto,
  onOpenChange,
  abaAtual,
  custos,
  onCriar,
}: {
  aberto: boolean;
  onOpenChange: (o: boolean) => void;
  abaAtual: Aba;
  custos: Custo[];
  onCriar: (v: {
    nome: string;
    tipo: CustoTipo;
    valor: number;
    dia_vencimento: number | null;
  }) => Promise<void>;
}) {
  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<CustoTipo>("fixo");
  const [valor, setValor] = useState("");
  const [dia, setDia] = useState("");
  const [salvando, setSalvando] = useState(false);
  useEffect(() => {
    if (aberto) {
      setNome("");
      setValor("");
      setDia("");
      setTipo(abaAtual === "var" ? "variavel" : abaAtual === "merc" ? "cmv" : "fixo");
    }
  }, [aberto, abaAtual]);

  const repetido = custos.some(
    (c) => c.tipo === tipo && norm(c.nome) === norm(nome) && nome.trim(),
  );
  const opcoes: [CustoTipo, string][] = [
    ["fixo", "Fixo (R$ por mês)"],
    ["variavel", "Por venda (%)"],
    ["cmv", "Complemento de mercadoria"],
  ];

  const salvar = async () => {
    if (nome.trim().length < 2) return toast.error("Informe o nome do custo");
    if (repetido) return toast.error("Já existe um custo com esse nome");
    const d = parseInt(dia, 10);
    setSalvando(true);
    try {
      await onCriar({
        nome,
        tipo,
        valor: tipo === "variavel" ? Math.min(parseNum(valor), 100) : parseNum(valor),
        dia_vencimento: tipo === "fixo" && d >= 1 && d <= 31 ? d : null,
      });
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao adicionar");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo custo</DialogTitle>
          <DialogDescription>
            Preencha o básico. O custo só é criado quando a senhora salvar.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Tipo de custo">
            {opcoes.map(([t, l]) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={tipo === t}
                onClick={() => setTipo(t)}
                className={`h-10 rounded-lg px-3 text-[13px] font-medium ${
                  tipo === t
                    ? "bg-[#1A56DB] text-white"
                    : "border border-[#D0D5DD] bg-white text-[#344054]"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1 text-[13px] text-[#5A6472]">
            Nome
            <Input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Contador"
              autoFocus
            />
            {repetido && (
              <span className="text-[12px] text-[#B42318]">Já existe um custo com esse nome.</span>
            )}
          </label>
          <div className="flex gap-3">
            <label className="flex flex-1 flex-col gap-1 text-[13px] text-[#5A6472]">
              {tipo === "variavel" ? "Porcentagem (%)" : "Valor mensal (R$)"}
              <Input
                value={valor}
                inputMode="decimal"
                onChange={(e) => setValor(e.target.value)}
                placeholder="0,00"
              />
            </label>
            {tipo === "fixo" && (
              <label className="flex w-28 flex-col gap-1 text-[13px] text-[#5A6472]">
                Vence dia
                <Input
                  value={dia}
                  inputMode="numeric"
                  maxLength={2}
                  onChange={(e) => setDia(e.target.value.replace(/\D/g, ""))}
                  placeholder="opcional"
                />
              </label>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            onClick={salvar}
            disabled={salvando}
            className="text-white"
            style={{ background: PRIMARY }}
          >
            Salvar custo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

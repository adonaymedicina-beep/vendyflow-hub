/**
 * VENDY360-DOC — Histórico de Estoque
 * Arquivo: src/routes/app/estoque/historico.tsx
 *
 * Lista, por dia, produtos cadastrados e movimentações de estoque do tenant,
 * mostrando quem fez cada ação. Só carrega dados após o usuário aplicar filtros.
 */

import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import {
  IconFilter,
  IconX,
  IconPackage,
  IconArrowsExchange,
  IconChevronRight,
  IconPlus,
  IconArrowDown,
  IconArrowUp,
  IconAdjustments,
  IconSearch,
  IconCalendar,
  IconChevronDown,
} from "@tabler/icons-react";

import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import {
  useHistoricoEstoque,
  useAutoresHistorico,
  type ProdutoCadastradoRow,
  type MovimentacaoRow,
} from "@/hooks/useHistoricoEstoque";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/app/estoque/historico")({
  component: HistoricoEstoquePage,
});

const PRIMARY = "#4F3EF5";
const PRIMARY_BG = "#EEEDFE";
const TEXT_DARK = "#3C3489";
const SUCCESS = "#0F6E56";
const SUCCESS_BG = "#E7F4F0";

type DiaEvento =
  | { kind: "cadastro"; data: string; row: ProdutoCadastradoRow }
  | { kind: "movimentacao"; data: string; row: MovimentacaoRow };

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function HistoricoEstoquePage() {
  const { tenantId } = useTenant();

  // Estado dos filtros (não aplicados)
  const hoje = new Date();
  const primeiroDia = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  const [range, setRange] = useState<DateRange | undefined>({ from: primeiroDia, to: hoje });
  const [lojaId, setLojaId] = useState<string>("todas");
  const [autorId, setAutorId] = useState<string>("todos");
  const [termoBusca, setTermoBusca] = useState("");

  // Filtros aplicados (versão congelada usada na query)
  const [aplicados, setAplicados] = useState<{
    dataInicio: string;
    dataFim: string;
    lojaId: string | null;
    autorId: string | null;
    termoBusca: string;
    filtrosAplicados: boolean;
  }>({
    dataInicio: "",
    dataFim: "",
    lojaId: null,
    autorId: null,
    termoBusca: "",
    filtrosAplicados: false,
  });

  // Lojas do tenant
  const { data: lojas = [] } = useQuery({
    queryKey: ["historico-lojas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("lojas")
        .select("id, nome")
        .eq("tenant_id", tenantId!)
        .eq("ativa", true);
      return data ?? [];
    },
  });

  const { data: autores = [] } = useAutoresHistorico();
  const { data, isFetching } = useHistoricoEstoque(aplicados);

  const rangeLabel =
    range?.from && range?.to
      ? `${format(range.from, "dd MMM", { locale: ptBR })} - ${format(range.to, "dd MMM", { locale: ptBR })}`
      : range?.from
        ? format(range.from, "dd 'de' MMMM", { locale: ptBR })
        : "Selecionar período";

  function aplicar() {
    if (!range?.from || !range?.to) return;
    setAplicados({
      dataInicio: toISODate(range.from),
      dataFim: toISODate(range.to),
      lojaId: lojaId === "todas" ? null : lojaId,
      autorId: autorId === "todos" ? null : autorId,
      termoBusca: termoBusca.trim(),
      filtrosAplicados: true,
    });
  }

  function limpar() {
    setRange({ from: primeiroDia, to: hoje });
    setLojaId("todas");
    setAutorId("todos");
    setTermoBusca("");
    setAplicados({
      dataInicio: "",
      dataFim: "",
      lojaId: null,
      autorId: null,
      termoBusca: "",
      filtrosAplicados: false,
    });
  }

  // Agrupamento por dia
  const diasOrdenados = useMemo(() => {
    if (!data)
      return [] as Array<{
        chave: string;
        dataRef: Date;
        eventos: DiaEvento[];
        cadastros: number;
        movs: number;
      }>;

    const mapa = new Map<string, DiaEvento[]>();
    const push = (ev: DiaEvento) => {
      const chave = ev.data.slice(0, 10);
      const lista = mapa.get(chave) ?? [];
      lista.push(ev);
      mapa.set(chave, lista);
    };
    data.produtos.forEach((row) => push({ kind: "cadastro", data: row.created_at, row }));
    data.movimentacoes.forEach((row) => push({ kind: "movimentacao", data: row.created_at, row }));

    return Array.from(mapa.entries())
      .map(([chave, eventos]) => {
        eventos.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime());
        return {
          chave,
          dataRef: new Date(`${chave}T12:00:00`),
          eventos,
          cadastros: eventos.filter((e) => e.kind === "cadastro").length,
          movs: eventos.filter((e) => e.kind === "movimentacao").length,
        };
      })
      .sort((a, b) => b.dataRef.getTime() - a.dataRef.getTime());
  }, [data]);

  return (
    <div className="p-4 md:p-6 space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-[20px] font-semibold text-[#0D1117] leading-tight">
          Histórico de Estoque
        </h1>
        <p className="text-[13px] text-[#6B7280] mt-0.5">
          Filtre para ver produtos cadastrados e movimentações de estoque, por dia e por quem fez
        </p>
      </div>

      {/* Card de filtros */}
      <div className="bg-white border border-[#E5E7EB] rounded-[14px] p-4 md:p-5 space-y-3">
        {/* Linha 1 — período */}
        <div>
          <label className="text-[12px] font-semibold text-[#3C3489] block mb-1.5">Período</label>
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex items-center gap-2 border border-[#E5E7EB] bg-white rounded-full px-3 h-9 text-[12px] font-semibold text-[#0D1117] hover:bg-[#F9FAFB]"
              >
                <IconCalendar size={14} stroke={1.75} color={PRIMARY} />
                {rangeLabel}
                <IconChevronDown size={14} stroke={1.75} color="#6B7280" />
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="range"
                selected={range}
                onSelect={(next) => {
                  if (!next?.from) {
                    setRange(undefined);
                    return;
                  }
                  const from = new Date(next.from);
                  from.setHours(0, 0, 0, 0);
                  const to = new Date(next.to ?? next.from);
                  to.setHours(23, 59, 59, 999);
                  setRange({ from, to });
                }}
                numberOfMonths={typeof window !== "undefined" && window.innerWidth < 768 ? 1 : 2}
                locale={ptBR}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* Linha 2 — grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          {lojas.length > 1 && (
            <div className="md:col-span-3">
              <label className="text-[12px] font-semibold text-[#3C3489] block mb-1.5">Loja</label>
              <Select value={lojaId} onValueChange={setLojaId}>
                <SelectTrigger className="h-9 rounded-[10px] border-[#E5E7EB] bg-white text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todas">Todas as lojas</SelectItem>
                  {lojas.map((l: any) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className={cn("md:col-span-3", lojas.length <= 1 && "md:col-span-4")}>
            <label className="text-[12px] font-semibold text-[#3C3489] block mb-1.5">
              Quem fez
            </label>
            <Select value={autorId} onValueChange={setAutorId}>
              <SelectTrigger className="h-9 rounded-[10px] border-[#E5E7EB] bg-white text-[13px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                {autores.map((a) => (
                  <SelectItem key={a.id!} value={a.id!}>
                    {a.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className={cn("md:col-span-6", lojas.length <= 1 && "md:col-span-8")}>
            <label className="text-[12px] font-semibold text-[#3C3489] block mb-1.5">
              Produto, SKU ou código de barras
            </label>
            <div className="relative">
              <IconSearch
                size={14}
                stroke={1.75}
                color="#9CA3AF"
                className="absolute left-3 top-1/2 -translate-y-1/2"
              />
              <Input
                value={termoBusca}
                onChange={(e) => setTermoBusca(e.target.value)}
                placeholder="Digite o nome, SKU ou código de barras..."
                className="pl-8 h-9 rounded-[10px] border-[#E5E7EB] bg-white text-[13px]"
              />
            </div>
          </div>
        </div>

        {/* Ações */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={limpar}
            className="flex items-center gap-1.5 h-9 px-3 rounded-[10px] border border-[#E5E7EB] bg-white text-[13px] font-semibold text-[#0D1117] hover:bg-[#F9FAFB]"
          >
            <IconX size={14} stroke={1.75} />
            Limpar
          </button>
          <button
            type="button"
            onClick={aplicar}
            disabled={!range?.from || !range?.to}
            className="flex items-center gap-1.5 h-9 px-4 rounded-[10px] text-[13px] font-semibold text-white disabled:opacity-60"
            style={{ backgroundColor: PRIMARY }}
          >
            <IconFilter size={14} stroke={1.75} />
            Filtrar
          </button>
        </div>
      </div>

      {/* Empty state inicial */}
      {!aplicados.filtrosAplicados && (
        <div className="bg-white border border-[#E5E7EB] rounded-[14px] p-10 flex flex-col items-center text-center">
          <div
            className="w-14 h-14 rounded-[14px] flex items-center justify-center mb-3"
            style={{ backgroundColor: PRIMARY_BG }}
          >
            <IconFilter size={26} stroke={1.75} color={PRIMARY} />
          </div>
          <div className="text-[15px] font-semibold text-[#0D1117]">
            Selecione os filtros e clique em Filtrar
          </div>
          <div className="text-[12px] text-[#6B7280] mt-1 max-w-md">
            As informações de cadastros e movimentações aparecem aqui depois que você aplicar um
            filtro.
          </div>
        </div>
      )}

      {/* Resultados */}
      {aplicados.filtrosAplicados && (
        <ResultadosSection
          diasOrdenados={diasOrdenados}
          totais={data?.totais ?? { produtos: 0, movimentacoes: 0 }}
          isFetching={isFetching}
        />
      )}
    </div>
  );
}

/* ============================================================
 * RESULTADOS
 * ============================================================ */

function ResultadosSection({
  diasOrdenados,
  totais,
  isFetching,
}: {
  diasOrdenados: Array<{
    chave: string;
    dataRef: Date;
    eventos: DiaEvento[];
    cadastros: number;
    movs: number;
  }>;
  totais: { produtos: number; movimentacoes: number };
  isFetching: boolean;
}) {
  if (isFetching && diasOrdenados.length === 0) {
    return (
      <div className="bg-white border border-[#E5E7EB] rounded-[14px] p-10 text-center text-[13px] text-[#6B7280]">
        Carregando...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <KpiCard
          label="Produtos cadastrados"
          value={totais.produtos}
          icon={<IconPackage size={20} stroke={1.75} color={PRIMARY} />}
        />
        <KpiCard
          label="Movimentações de estoque"
          value={totais.movimentacoes}
          icon={<IconArrowsExchange size={20} stroke={1.75} color={PRIMARY} />}
        />
      </div>

      {/* Lista por dia */}
      {diasOrdenados.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-[14px] p-10 flex flex-col items-center text-center">
          <div
            className="w-14 h-14 rounded-[14px] flex items-center justify-center mb-3"
            style={{ backgroundColor: PRIMARY_BG }}
          >
            <IconSearch size={26} stroke={1.75} color={PRIMARY} />
          </div>
          <div className="text-[13px] text-[#6B7280]">
            Nenhum registro encontrado para os filtros selecionados.
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {diasOrdenados.map((dia, idx) => (
            <DiaCard key={dia.chave} dia={dia} defaultOpen={idx === 0} />
          ))}
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return (
    <div className="bg-white border border-[#E5E7EB] rounded-[14px] p-4 flex items-center gap-3">
      <div
        className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0"
        style={{ backgroundColor: PRIMARY_BG }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-[12px] text-[#6B7280]">{label}</div>
        <div className="text-[22px] font-semibold text-[#0D1117] leading-tight">{value}</div>
      </div>
    </div>
  );
}

function DiaCard({
  dia,
  defaultOpen,
}: {
  dia: { chave: string; dataRef: Date; eventos: DiaEvento[]; cadastros: number; movs: number };
  defaultOpen: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const dataExtenso = format(dia.dataRef, "d 'de' MMMM", { locale: ptBR });
  const diaSemana = format(dia.dataRef, "EEEE", { locale: ptBR });

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-[14px] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 hover:bg-[#F9FAFB]"
      >
        <div className="flex items-center gap-3 min-w-0">
          <IconChevronRight
            size={18}
            stroke={1.75}
            color="#6B7280"
            className={cn("transition-transform", open && "rotate-90")}
          />
          <div className="text-left min-w-0">
            <div className="text-[14px] font-semibold text-[#0D1117] capitalize">{dataExtenso}</div>
            <div className="text-[12px] text-[#6B7280] capitalize">{diaSemana}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap justify-end">
          <span
            className="inline-flex items-center gap-1 h-6 px-2 rounded-full text-[12px] font-semibold"
            style={{ backgroundColor: PRIMARY_BG, color: PRIMARY }}
          >
            <IconPlus size={12} stroke={2} />
            {dia.cadastros} cadastros
          </span>
          <span
            className="inline-flex items-center gap-1 h-6 px-2 rounded-full text-[12px] font-semibold"
            style={{ backgroundColor: SUCCESS_BG, color: SUCCESS }}
          >
            <IconArrowsExchange size={12} stroke={2} />
            {dia.movs} movimentações
          </span>
        </div>
      </button>
      {open && (
        <div className="border-t border-[#E5E7EB] divide-y divide-[#F1F2F4]">
          {dia.eventos.map((ev, i) => (
            <EventoLinha key={i} evento={ev} />
          ))}
        </div>
      )}
    </div>
  );
}

function EventoLinha({ evento }: { evento: DiaEvento }) {
  if (evento.kind === "cadastro") {
    const p = evento.row;
    const hora = format(new Date(p.created_at), "HH:mm", { locale: ptBR });
    return (
      <div className="flex items-center gap-3 px-4 py-3">
        <Thumb kind="cadastro" />
        <div className="flex-1 min-w-0">
          <div className="text-[14px] font-medium text-[#0D1117] truncate">{p.nome}</div>
          <div className="text-[12px] text-[#6B7280] truncate">
            SKU {p.sku || "—"} · {p.codigo_barras || "—"} · {p.categoria || "Sem categoria"}
          </div>
        </div>
        <TipoTag tipo="cadastro" />
        <AutorInline
          nome={p.autor.nome}
          iniciais={p.autor.iniciais}
          hora={hora}
          temAutor={!!p.autor.id}
        />
      </div>
    );
  }

  const m = evento.row;
  const hora = format(new Date(m.created_at), "HH:mm", { locale: ptBR });
  const tipoLower = String(m.tipo || "").toLowerCase();
  const kind: "entrada" | "saida" | "ajuste" =
    tipoLower === "entrada" ? "entrada" : tipoLower === "saida" ? "saida" : "ajuste";

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <Thumb kind={kind} />
      <div className="flex-1 min-w-0">
        <div className="text-[14px] font-medium text-[#0D1117] truncate">
          {m.produto.nome || "Produto"}
        </div>
        <div className="text-[12px] text-[#6B7280] truncate">
          SKU {m.produto.sku || "—"} · {m.produto.codigo_barras || "—"} ·{" "}
          {m.produto.categoria || (m.motivo ?? m.tipo)}
        </div>
      </div>
      <TipoTag tipo={kind} qtd={m.quantidade} />
      <AutorInline
        nome={m.autor.nome}
        iniciais={m.autor.iniciais}
        hora={hora}
        temAutor={!!m.autor.id}
      />
    </div>
  );
}

function Thumb({ kind }: { kind: "cadastro" | "entrada" | "saida" | "ajuste" }) {
  const Icon =
    kind === "cadastro"
      ? IconPackage
      : kind === "entrada"
        ? IconArrowDown
        : kind === "saida"
          ? IconArrowUp
          : IconAdjustments;
  return (
    <div
      className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0"
      style={{ backgroundColor: PRIMARY_BG }}
    >
      <Icon size={20} stroke={1.75} color={PRIMARY} />
    </div>
  );
}

function TipoTag({
  tipo,
  qtd,
}: {
  tipo: "cadastro" | "entrada" | "saida" | "ajuste";
  qtd?: number;
}) {
  if (tipo === "cadastro") {
    return (
      <span
        className="inline-flex items-center h-6 px-2 rounded-full text-[12px] font-semibold shrink-0"
        style={{ backgroundColor: PRIMARY_BG, color: PRIMARY }}
      >
        Cadastro
      </span>
    );
  }
  if (tipo === "entrada") {
    return (
      <span
        className="inline-flex items-center h-6 px-2 rounded-full text-[12px] font-semibold shrink-0"
        style={{ backgroundColor: SUCCESS_BG, color: SUCCESS }}
      >
        Entrada +{qtd ?? 0}
      </span>
    );
  }
  if (tipo === "saida") {
    return (
      <span
        className="inline-flex items-center h-6 px-2 rounded-full text-[12px] font-semibold shrink-0"
        style={{ backgroundColor: "#FDECEC", color: "#B42318" }}
      >
        Saída −{qtd ?? 0}
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center h-6 px-2 rounded-full text-[12px] font-semibold shrink-0"
      style={{ backgroundColor: "#FEF3D7", color: "#B54708" }}
    >
      Ajuste ±{qtd ?? 0}
    </span>
  );
}

function AutorInline({
  nome,
  iniciais,
  hora,
  temAutor,
}: {
  nome: string;
  iniciais: string;
  hora: string;
  temAutor: boolean;
}) {
  if (!temAutor) {
    return (
      <div className="hidden sm:flex flex-col items-end shrink-0 min-w-[70px]">
        <span className="text-[13px] text-[#0D1117]">—</span>
        <span className="text-[12px] text-[#6B7280]">{hora}</span>
      </div>
    );
  }
  return (
    <div className="hidden sm:flex items-center gap-2 shrink-0">
      <div className="flex flex-col items-end">
        <span className="text-[13px] text-[#0D1117] max-w-[140px] truncate">{nome}</span>
        <span className="text-[12px] text-[#6B7280]">{hora}</span>
      </div>
      <div
        className="w-7 h-7 rounded-full flex items-center justify-center text-[12px] font-semibold"
        style={{ backgroundColor: PRIMARY_BG, color: TEXT_DARK }}
      >
        {iniciais}
      </div>
    </div>
  );
}

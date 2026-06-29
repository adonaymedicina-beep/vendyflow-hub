/**
 * VENDY360-DOC — Metas
 * Arquivo: src/routes/app/metas/index.tsx
 *
 * Definição e acompanhamento de metas por vendedor/loja, com pace,
 * funcionamento semanal e calculadora de meta baseada em custos.
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Target, Plus, RefreshCw, Settings2, Calendar, Trash2, Calculator, TrendingUp, Trophy, Sparkles } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/metas/")({ component: MetasPage });

const fmt = (c: number) => `R$ ${((c || 0) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
const fmtR = (r: number) => `R$ ${(r || 0).toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
const meses = ["Jan","Fev","Mar","Abr","Mai","Jun","Jul","Ago","Set","Out","Nov","Dez"];
const diasSemanaCurto = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
const hoje = new Date();

// ── Cálculos puros ──────────────────────────────────────────────
function getDiasPonderados(ano: number, mes: number, funcionamento: { dia_semana: number; peso: number }[]) {
  const diasNoMes = new Date(ano, mes, 0).getDate();
  let totalPeso = 0;
  const dias: { dia: number; diaSemana: number; peso: number }[] = [];
  for (let d = 1; d <= diasNoMes; d++) {
    const diaSemana = new Date(ano, mes - 1, d).getDay();
    const conf = funcionamento.find((f) => f.dia_semana === diaSemana);
    const peso = conf ? Number(conf.peso) : 1.0;
    totalPeso += peso;
    dias.push({ dia: d, diaSemana, peso });
  }
  return { dias, totalPeso };
}

function getMetaPorSemanas(metaMensal: number, dias: { dia: number; peso: number }[]) {
  const semanas: { dia: number; peso: number }[][] = [[], [], [], []];
  dias.forEach((d) => {
    const idx = Math.min(3, Math.floor((d.dia - 1) / 7));
    semanas[idx].push(d);
  });
  const pesoTotalMes = dias.reduce((a, d) => a + d.peso, 0) || 1;
  return semanas.map((s) => {
    const pesoTotal = s.reduce((a, d) => a + d.peso, 0);
    return {
      dias: s,
      pesoTotal,
      meta: metaMensal > 0 ? (pesoTotal / pesoTotalMes) * metaMensal : 0,
    };
  });
}

function getMetaDeCustos(custos: { valor: number }[], margemPct: number) {
  const totalCustos = custos.reduce((s, c) => s + (c.valor || 0), 0) / 100;
  return margemPct < 100 ? totalCustos / (1 - margemPct / 100) : 0;
}

function MetasPage() {
  const { tenantId } = useTenant();
  const [metasLojas, setMetasLojas] = useState<any[]>([]);
  const [metasVend, setMetasVend] = useState<any[]>([]);
  const [lojas, setLojas] = useState<any[]>([]);
  const [vendedores, setVendedores] = useState<any[]>([]);
  const [custos, setCustos] = useState<any[]>([]);
  const [funcionamento, setFuncionamento] = useState<any[]>([]);
  const [vendasMes, setVendasMes] = useState<any[]>([]);

  const [open, setOpen] = useState(false);
  const [openCustos, setOpenCustos] = useState(false);
  const [openFuncionamento, setOpenFuncionamento] = useState(false);
  const [margem, setMargem] = useState(20);
  const [novoCusto, setNovoCusto] = useState({ nome: "", valor: "" });
  const [funcEdit, setFuncEdit] = useState<Record<number, number>>({});

  const [form, setForm] = useState({ tipo: "lojas" as "lojas" | "vendedores", alvo_id: "", valor: "", mes: hoje.getMonth() + 1, ano: hoje.getFullYear() });

  const ano = hoje.getFullYear();
  const mes = hoje.getMonth() + 1;

  const load = async () => {
    if (!tenantId) return;
    try { await supabase.rpc("recalc_metas_tenant" as any, { _tenant_id: tenantId }); } catch {}

    const inicioMes = new Date(ano, mes - 1, 1).toISOString();
    const fimMes = new Date(ano, mes, 0, 23, 59, 59).toISOString();

    const [{ data: ml }, { data: mv }, { data: ls }, { data: fs }, { data: cs }, { data: fc }, { data: vs }] = await Promise.all([
      supabase.from("metas_loja").select("*, lojas:loja_id(nome)").eq("tenant_id", tenantId).order("ano", { ascending: false }).order("mes", { ascending: false }),
      supabase.from("metas_vendedores").select("*, funcionarios:vendedor_id(nome)").eq("tenant_id", tenantId).order("ano", { ascending: false }).order("mes", { ascending: false }),
      supabase.from("lojas").select("id,nome").eq("tenant_id", tenantId),
      supabase.from("funcionarios").select("id,nome").eq("tenant_id", tenantId).eq("status", "ativo"),
      supabase.from("loja_custos_fixos" as any).select("*").eq("tenant_id", tenantId).order("created_at"),
      supabase.from("loja_funcionamento" as any).select("*").eq("tenant_id", tenantId).order("dia_semana"),
      supabase
        .from("vendas")
        .select("total_centavos,created_at,status")
        .eq("tenant_id", tenantId)
        .eq("status", "finalizada")
        .neq("status", "cancelada")
        .gte("created_at", inicioMes)
        .lte("created_at", fimMes),
    ]);

    setMetasLojas(ml || []);
    setMetasVend(mv || []);
    setLojas(ls || []);
    setVendedores(fs || []);
    setCustos((cs as any) || []);
    setVendasMes((vs as any) || []);

    let func = (fc as any) || [];
    if (!func.length) {
      const defaults = [
        { tenant_id: tenantId, dia_semana: 0, ativo: false, peso: 0 },
        { tenant_id: tenantId, dia_semana: 1, ativo: true, peso: 1.0 },
        { tenant_id: tenantId, dia_semana: 2, ativo: true, peso: 1.0 },
        { tenant_id: tenantId, dia_semana: 3, ativo: true, peso: 1.0 },
        { tenant_id: tenantId, dia_semana: 4, ativo: true, peso: 1.0 },
        { tenant_id: tenantId, dia_semana: 5, ativo: true, peso: 1.0 },
        { tenant_id: tenantId, dia_semana: 6, ativo: true, peso: 0.5 },
      ];
      await supabase.from("loja_funcionamento" as any).insert(defaults);
      func = defaults.map((d, i) => ({ ...d, id: `tmp-${i}` }));
    }
    setFuncionamento(func);
    const ed: Record<number, number> = {};
    func.forEach((f: any) => (ed[f.dia_semana] = Number(f.peso)));
    setFuncEdit(ed);
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantId]);

  // ── Derivados ─────────────────────────────────────────────────
  const { dias, totalPeso } = useMemo(() => getDiasPonderados(ano, mes, funcionamento), [ano, mes, funcionamento]);

  const metaMensalCentavos = useMemo(
    () => metasLojas.filter((m) => m.mes === mes && m.ano === ano).reduce((s, m) => s + (m.valor_meta || 0), 0),
    [metasLojas, mes, ano],
  );
  const metaMensal = metaMensalCentavos / 100;

  const realizadoMes = useMemo(() => vendasMes.reduce((s, v) => s + (v.total_centavos || 0), 0) / 100, [vendasMes]);
  const realizadoHoje = useMemo(
    () =>
      vendasMes
        .filter((v) => new Date(v.created_at).getDate() === hoje.getDate())
        .reduce((s, v) => s + (v.total_centavos || 0), 0) / 100,
    [vendasMes],
  );

  const semanaAtualIdx = Math.min(3, Math.floor((hoje.getDate() - 1) / 7));
  const semanas = useMemo(() => getMetaPorSemanas(metaMensal, dias), [metaMensal, dias]);

  const realizadoSemanaAtual = useMemo(() => {
    const diasSemana = semanas[semanaAtualIdx]?.dias.map((d) => d.dia) || [];
    return vendasMes
      .filter((v) => diasSemana.includes(new Date(v.created_at).getDate()))
      .reduce((s, v) => s + (v.total_centavos || 0), 0) / 100;
  }, [vendasMes, semanas, semanaAtualIdx]);

  const realizadoPorSemana = useMemo(
    () =>
      semanas.map((s) => {
        const ds = s.dias.map((d) => d.dia);
        return (
          vendasMes
            .filter((v) => ds.includes(new Date(v.created_at).getDate()))
            .reduce((acc, v) => acc + (v.total_centavos || 0), 0) / 100
        );
      }),
    [semanas, vendasMes],
  );

  const pesoDiaHoje = useMemo(() => {
    const c = funcionamento.find((f) => f.dia_semana === hoje.getDay());
    return c ? Number(c.peso) : 1;
  }, [funcionamento]);
  const metaDiaHoje = totalPeso > 0 ? (pesoDiaHoje / totalPeso) * metaMensal : 0;

  const pesoAcumuladoAteHoje = useMemo(
    () => dias.filter((d) => d.dia <= hoje.getDate()).reduce((a, d) => a + d.peso, 0),
    [dias],
  );
  const metaEsperadaHoje = totalPeso > 0 ? (pesoAcumuladoAteHoje / totalPeso) * metaMensal : 0;
  const difPace = realizadoMes - metaEsperadaHoje;

  const paceStatus =
    metaMensal === 0
      ? { label: "Sem meta", color: "#64748b", bg: "bg-slate-50", border: "border-slate-200" }
      : difPace >= 0
      ? { label: "No ritmo", color: "#0F6E56", bg: "bg-[#E1F5EE]", border: "border-[#9BD9C2]" }
      : difPace > -metaEsperadaHoje * 0.1
      ? { label: "Atenção", color: "#B45309", bg: "bg-[#FAEEDA]", border: "border-[#E8C780]" }
      : { label: "Atrasado", color: "#B91C1C", bg: "bg-rose-50", border: "border-rose-200" };

  const metaSemanaAtual = semanas[semanaAtualIdx]?.meta || 0;
  const faltaHojeFecharSemana = Math.max(0, metaSemanaAtual - realizadoSemanaAtual);

  const totalCustos = custos.reduce((s, c) => s + (c.valor || 0), 0) / 100;
  const metaCalculadora = getMetaDeCustos(custos, margem);

  // ── Ações ─────────────────────────────────────────────────────
  const salvar = async () => {
    if (!tenantId || !form.alvo_id || !form.valor) {
      toast.error("Preencha todos os campos");
      return;
    }
    const valor_meta = Math.round(parseFloat(form.valor) * 100);
    const tabela = form.tipo === "lojas" ? "metas_loja" : "metas_vendedores";
    const payload: any = { tenant_id: tenantId, mes: form.mes, ano: form.ano, valor_meta, valor_realizado: 0 };
    if (form.tipo === "lojas") payload.loja_id = form.alvo_id;
    else payload.vendedor_id = form.alvo_id;
    const { error } = await supabase.from(tabela).insert(payload);
    if (error) toast.error(error.message);
    else {
      toast.success("Meta cadastrada!");
      setOpen(false);
      setForm({ tipo: form.tipo, alvo_id: "", valor: "", mes: hoje.getMonth() + 1, ano: hoje.getFullYear() });
      load();
    }
  };

  const addCusto = async () => {
    if (!tenantId || !novoCusto.nome || !novoCusto.valor) return;
    const valor = Math.round(parseFloat(novoCusto.valor) * 100);
    const { error } = await supabase.from("loja_custos_fixos" as any).insert({ tenant_id: tenantId, nome: novoCusto.nome, valor });
    if (error) toast.error(error.message);
    else {
      setNovoCusto({ nome: "", valor: "" });
      load();
    }
  };

  const removerCusto = async (id: string) => {
    await supabase.from("loja_custos_fixos" as any).delete().eq("id", id);
    load();
  };

  const salvarFuncionamento = async () => {
    if (!tenantId) return;
    const upserts = Object.entries(funcEdit).map(([dia_semana, peso]) => ({
      tenant_id: tenantId,
      dia_semana: parseInt(dia_semana),
      peso,
      ativo: peso > 0,
    }));
    const { error } = await supabase.from("loja_funcionamento" as any).upsert(upserts, { onConflict: "tenant_id,dia_semana" });
    if (error) toast.error(error.message);
    else {
      toast.success("Funcionamento atualizado!");
      setOpenFuncionamento(false);
      load();
    }
  };

  const aplicarMetaCalculada = async () => {
    if (!tenantId || !lojas.length || metaCalculadora <= 0) {
      toast.error("Cadastre uma loja e custos primeiro");
      return;
    }
    const valor_meta = Math.round(metaCalculadora * 100);
    const loja_id = lojas[0].id;
    const existente = metasLojas.find((m) => m.mes === mes && m.ano === ano && m.loja_id === loja_id);
    if (existente) {
      await supabase.from("metas_loja").update({ valor_meta }).eq("id", existente.id);
    } else {
      await supabase.from("metas_loja").insert({ tenant_id: tenantId, loja_id, mes, ano, valor_meta, valor_realizado: 0 });
    }
    toast.success("Meta aplicada!");
    load();
  };

  // ── Ranking de vendedores ─────────────────────────────────────
  const rankingVend = useMemo(
    () =>
      metasVend
        .filter((m) => m.mes === mes && m.ano === ano)
        .sort((a, b) => (b.valor_realizado || 0) - (a.valor_realizado || 0))
        .slice(0, 5),
    [metasVend, mes, ano],
  );

  const pctHoje = metaDiaHoje > 0 ? (realizadoHoje / metaDiaHoje) * 100 : 0;
  const pctSemana = metaSemanaAtual > 0 ? (realizadoSemanaAtual / metaSemanaAtual) * 100 : 0;
  const pctMes = metaMensal > 0 ? (realizadoMes / metaMensal) * 100 : 0;

  const pesoCor = (p: number) =>
    p >= 1 ? "bg-[#E1F5EE] text-[#0F6E56] border-[#9BD9C2]" : p > 0 ? "bg-[#FAEEDA] text-[#B45309] border-[#E8C780]" : "bg-slate-50 text-slate-400 border-slate-200 opacity-60";

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight text-[#0D1117] flex items-center gap-2">
            <Target className="w-5 h-5 text-[#4F3EF5]" /> Metas
          </h1>
          <p className="text-[12px] text-slate-500 mt-0.5">Pace, calculadora e ranking — {meses[mes - 1]}/{ano}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setOpenCustos(true)} className="h-9 text-[12px]">
            <Calculator className="w-3.5 h-3.5 mr-1.5" />Configurar custos
          </Button>
          <Button variant="outline" size="sm" onClick={load} className="h-9 text-[12px]">
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Recalcular
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-9 text-[12px] bg-[#4F3EF5] hover:bg-[#3F31D6]">
                <Plus className="w-3.5 h-3.5 mr-1.5" />Nova meta
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Nova meta</DialogTitle></DialogHeader>
              <div className="space-y-3 py-2">
                <div>
                  <Label className="text-[12px]">Tipo</Label>
                  <Select value={form.tipo} onValueChange={(v: any) => setForm({ ...form, tipo: v, alvo_id: "" })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="lojas">Loja</SelectItem>
                      <SelectItem value="vendedores">Vendedor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-[12px]">{form.tipo === "lojas" ? "Loja" : "Vendedor"}</Label>
                  <Select value={form.alvo_id} onValueChange={(v) => setForm({ ...form, alvo_id: v })}>
                    <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>
                      {(form.tipo === "lojas" ? lojas : vendedores).map((x) => (
                        <SelectItem key={x.id} value={x.id}>{x.nome}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-[12px]">Mês</Label>
                    <Select value={String(form.mes)} onValueChange={(v) => setForm({ ...form, mes: parseInt(v) })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{meses.map((m, i) => <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-[12px]">Ano</Label>
                    <Input type="number" value={form.ano} onChange={(e) => setForm({ ...form, ano: parseInt(e.target.value) })} />
                  </div>
                </div>
                <div>
                  <Label className="text-[12px]">Valor meta (R$)</Label>
                  <Input type="number" placeholder="50000" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} />
                </div>
              </div>
              <DialogFooter><Button onClick={salvar} className="bg-[#4F3EF5]">Salvar</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Banner pace */}
      <div className={`rounded-xl border ${paceStatus.border} ${paceStatus.bg} px-4 py-3 flex items-center gap-3 flex-wrap`}>
        <div className="h-8 w-8 rounded-lg bg-white/70 flex items-center justify-center">
          <Sparkles className="w-4 h-4" style={{ color: paceStatus.color }} />
        </div>
        <div className="flex-1 min-w-[220px]">
          <p className="text-[13px] font-semibold" style={{ color: paceStatus.color }}>{paceStatus.label}</p>
          <p className="text-[11.5px] text-slate-600">
            {metaMensal > 0
              ? `Esperado até hoje ${fmtR(metaEsperadaHoje)} · realizado ${fmtR(realizadoMes)}`
              : "Defina uma meta mensal para começar a acompanhar o pace"}
          </p>
        </div>
        {faltaHojeFecharSemana > 0 && (
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Faltam esta semana</p>
            <p className="text-[14px] font-semibold text-[#4F3EF5]">{fmtR(faltaHojeFecharSemana)}</p>
          </div>
        )}
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[
          { label: "Hoje", real: realizadoHoje, meta: metaDiaHoje, pct: pctHoje, color: "#0F6E56", bar: "bg-[#0F6E56]" },
          { label: "Semana atual", real: realizadoSemanaAtual, meta: metaSemanaAtual, pct: pctSemana, color: "#B45309", bar: "bg-[#B45309]" },
          { label: "Mês", real: realizadoMes, meta: metaMensal, pct: pctMes, color: "#4F3EF5", bar: "bg-[#4F3EF5]" },
        ].map((k) => (
          <Card key={k.label} className="border border-slate-100 shadow-none rounded-xl">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">{k.label}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: `${k.color}15`, color: k.color }}>
                  {k.pct.toFixed(0)}%
                </span>
              </div>
              <p className="text-[20px] font-semibold text-[#0D1117] leading-none">{fmtR(k.real)}</p>
              <p className="text-[11px] text-slate-500 mt-1">de {fmtR(k.meta)}</p>
              <div className="h-1.5 mt-3 rounded-full bg-slate-100 overflow-hidden">
                <div className={`h-full ${k.bar}`} style={{ width: `${Math.min(100, k.pct)}%` }} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* 2 colunas */}
      <div className="flex flex-col lg:flex-row gap-4">
        <div className="flex-1 space-y-4 min-w-0">
          {/* Semanas */}
          <Card className="border border-slate-100 shadow-none rounded-xl">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[13px] font-semibold text-[#0D1117]">Semanas do mês</h3>
                <span className="text-[11px] text-slate-500">{meses[mes - 1]} {ano}</span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {semanas.map((s, i) => {
                  const real = realizadoPorSemana[i] || 0;
                  const pct = s.meta > 0 ? (real / s.meta) * 100 : 0;
                  const atual = i === semanaAtualIdx;
                  const futura = i > semanaAtualIdx;
                  const primeiroDia = s.dias[0]?.dia;
                  const ultimoDia = s.dias[s.dias.length - 1]?.dia;
                  return (
                    <div
                      key={i}
                      className={`rounded-xl border p-3 ${atual ? "border-[#4F3EF5] bg-[#EEEDFE]" : "border-slate-100"} ${futura ? "opacity-50" : ""}`}
                    >
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        S{i + 1} · {primeiroDia}–{ultimoDia} {meses[mes - 1].toLowerCase()}
                      </p>
                      <p className="text-[15px] font-semibold text-[#0D1117] mt-1.5">{fmtR(real)}</p>
                      <p className="text-[10.5px] text-slate-500">de {fmtR(s.meta)}</p>
                      <div className="h-1.5 mt-2 rounded-full bg-white overflow-hidden">
                        <div className="h-full bg-[#4F3EF5]" style={{ width: `${Math.min(100, pct)}%` }} />
                      </div>
                      <p className="text-[10.5px] font-semibold mt-1.5" style={{ color: pct >= 100 ? "#0F6E56" : "#3C3489" }}>
                        {pct.toFixed(0)}%
                      </p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Funcionamento */}
          <Card className="border border-slate-100 shadow-none rounded-xl">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[13px] font-semibold text-[#0D1117] flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#4F3EF5]" /> Funcionamento da loja
                </h3>
                <Button variant="outline" size="sm" className="h-8 text-[11.5px]" onClick={() => setOpenFuncionamento(true)}>
                  <Settings2 className="w-3 h-3 mr-1" />Editar
                </Button>
              </div>
              <div className="grid grid-cols-7 gap-1.5">
                {[0, 1, 2, 3, 4, 5, 6].map((d) => {
                  const conf = funcionamento.find((f) => f.dia_semana === d);
                  const peso = conf ? Number(conf.peso) : 1;
                  return (
                    <div key={d} className={`rounded-lg border p-2 text-center ${pesoCor(peso)}`}>
                      <p className="text-[10.5px] font-semibold">{diasSemanaCurto[d]}</p>
                      <p className="text-[11px] font-semibold mt-0.5">{peso === 0 ? "—" : `${peso.toLocaleString("pt-BR")}×`}</p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Ranking */}
          <Card className="border border-slate-100 shadow-none rounded-xl">
            <CardContent className="p-4">
              <h3 className="text-[13px] font-semibold text-[#0D1117] flex items-center gap-1.5 mb-3">
                <Trophy className="w-3.5 h-3.5 text-[#4F3EF5]" /> Ranking de vendedores
              </h3>
              {rankingVend.length === 0 ? (
                <p className="text-[12px] text-slate-400 text-center py-6">Sem metas de vendedores neste mês</p>
              ) : (
                <ul className="space-y-1.5">
                  {rankingVend.map((v, i) => {
                    const pct = v.valor_meta > 0 ? Math.min(999, (v.valor_realizado / v.valor_meta) * 100) : 0;
                    const nome = v.funcionarios?.nome || "—";
                    const iniciais = nome.split(" ").map((p: string) => p[0]).slice(0, 2).join("").toUpperCase();
                    const corPos = i === 0 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600";
                    return (
                      <li key={v.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50">
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold ${corPos}`}>{i + 1}</div>
                        <div className="w-8 h-8 rounded-full bg-[#EEEDFE] text-[#3C3489] flex items-center justify-center text-[11px] font-semibold">
                          {iniciais}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12.5px] font-semibold text-[#0D1117] truncate">{nome}</p>
                          <p className="text-[11px] text-slate-500">{fmt(v.valor_realizado || 0)} de {fmt(v.valor_meta || 0)}</p>
                        </div>
                        <span
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
                          style={{
                            background: pct >= 100 ? "#E1F5EE" : pct >= 70 ? "#EEEDFE" : "#FAEEDA",
                            color: pct >= 100 ? "#0F6E56" : pct >= 70 ? "#3C3489" : "#B45309",
                          }}
                        >
                          {pct.toFixed(0)}%
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <aside className="w-full lg:w-[280px] flex-shrink-0 space-y-4">
          {/* Calculadora */}
          <Card className="border border-slate-100 shadow-none rounded-xl">
            <CardContent className="p-4">
              <h3 className="text-[13px] font-semibold text-[#0D1117] flex items-center gap-1.5 mb-3">
                <Calculator className="w-3.5 h-3.5 text-[#4F3EF5]" /> Calculadora de meta
              </h3>
              {custos.length === 0 ? (
                <p className="text-[11.5px] text-slate-400 text-center py-3">
                  Sem custos cadastrados.{" "}
                  <button className="text-[#4F3EF5] font-semibold" onClick={() => setOpenCustos(true)}>Adicionar</button>
                </p>
              ) : (
                <ul className="space-y-1 mb-3 max-h-32 overflow-auto">
                  {custos.map((c) => (
                    <li key={c.id} className="flex justify-between text-[11.5px]">
                      <span className="text-slate-600 truncate">{c.nome}</span>
                      <span className="font-semibold text-[#0D1117]">{fmtR(c.valor / 100)}</span>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex justify-between text-[11.5px] border-t border-slate-100 pt-2">
                <span className="text-slate-500">Total de custos</span>
                <span className="font-semibold text-[#0D1117]">{fmtR(totalCustos)}</span>
              </div>
              <div className="mt-3">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] text-slate-500">Margem desejada</span>
                  <span className="text-[12px] font-semibold text-[#3C3489]">{margem}%</span>
                </div>
                <Slider value={[margem]} min={5} max={60} step={1} onValueChange={(v) => setMargem(v[0])} />
              </div>
              <div className="mt-3 rounded-lg bg-[#EEEDFE] border border-[#AFA9EC] p-3 text-center">
                <p className="text-[10px] uppercase tracking-wider text-[#3C3489] font-semibold">Meta sugerida</p>
                <p className="text-[18px] font-semibold text-[#4F3EF5] mt-0.5">{fmtR(metaCalculadora)}</p>
                <p className="text-[10px] text-slate-500">Total ÷ (1 − {margem}%)</p>
              </div>
              <Button className="w-full mt-3 h-9 text-[12px] bg-[#4F3EF5] hover:bg-[#3F31D6]" onClick={aplicarMetaCalculada}>
                Aplicar como meta mensal
              </Button>
            </CardContent>
          </Card>

          {/* Pace do mês */}
          <Card className="border border-slate-100 shadow-none rounded-xl">
            <CardContent className="p-4">
              <h3 className="text-[13px] font-semibold text-[#0D1117] flex items-center gap-1.5 mb-3">
                <TrendingUp className="w-3.5 h-3.5 text-[#4F3EF5]" /> Pace do mês
              </h3>
              <dl className="space-y-2 text-[11.5px]">
                <div className="flex justify-between"><dt className="text-slate-500">Dias ponderados</dt><dd className="font-semibold">{totalPeso.toFixed(1)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Decorrido</dt><dd className="font-semibold">{pesoAcumuladoAteHoje.toFixed(1)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Esperado hoje</dt><dd className="font-semibold">{fmtR(metaEsperadaHoje)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Realizado</dt><dd className="font-semibold">{fmtR(realizadoMes)}</dd></div>
                <div className="flex justify-between border-t border-slate-100 pt-2">
                  <dt className="text-slate-500">Diferença</dt>
                  <dd className="font-semibold" style={{ color: difPace >= 0 ? "#0F6E56" : "#B91C1C" }}>
                    {difPace >= 0 ? "+" : ""}{fmtR(difPace)}
                  </dd>
                </div>
              </dl>
              <Progress value={metaMensal > 0 ? Math.min(100, (realizadoMes / metaMensal) * 100) : 0} className="h-1.5 mt-3" />
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Dialog Custos */}
      <Dialog open={openCustos} onOpenChange={setOpenCustos}>
        <DialogContent>
          <DialogHeader><DialogTitle>Custos fixos da loja</DialogTitle></DialogHeader>
          <div className="space-y-3 py-2">
            {custos.length === 0 ? (
              <p className="text-[12px] text-slate-400 text-center py-2">Nenhum custo cadastrado</p>
            ) : (
              <ul className="space-y-1.5 max-h-56 overflow-auto">
                {custos.map((c) => (
                  <li key={c.id} className="flex items-center gap-2 p-2 rounded-lg border border-slate-100">
                    <div className="flex-1">
                      <p className="text-[12.5px] font-semibold">{c.nome}</p>
                      <p className="text-[11px] text-slate-500">{fmtR(c.valor / 100)}</p>
                    </div>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-rose-600" onClick={() => removerCusto(c.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <div className="border-t border-slate-100 pt-3 grid grid-cols-[1fr_120px_auto] gap-2">
              <Input placeholder="Aluguel, luz..." value={novoCusto.nome} onChange={(e) => setNovoCusto({ ...novoCusto, nome: e.target.value })} />
              <Input type="number" placeholder="R$" value={novoCusto.valor} onChange={(e) => setNovoCusto({ ...novoCusto, valor: e.target.value })} />
              <Button onClick={addCusto} className="bg-[#4F3EF5]"><Plus className="w-3.5 h-3.5" /></Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Funcionamento */}
      <Dialog open={openFuncionamento} onOpenChange={setOpenFuncionamento}>
        <DialogContent>
          <DialogHeader><DialogTitle>Funcionamento semanal</DialogTitle></DialogHeader>
          <div className="space-y-2 py-2">
            {[0, 1, 2, 3, 4, 5, 6].map((d) => (
              <div key={d} className="grid grid-cols-[80px_1fr] items-center gap-3">
                <Label className="text-[12px]">{["Domingo","Segunda","Terça","Quarta","Quinta","Sexta","Sábado"][d]}</Label>
                <Select value={String(funcEdit[d] ?? 1)} onValueChange={(v) => setFuncEdit({ ...funcEdit, [d]: parseFloat(v) })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Fechado</SelectItem>
                    <SelectItem value="0.5">Meio período (0,5×)</SelectItem>
                    <SelectItem value="1">Dia cheio (1,0×)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ))}
          </div>
          <DialogFooter><Button onClick={salvarFuncionamento} className="bg-[#4F3EF5]">Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

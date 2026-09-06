/**
 * VENDY360 — Calendário Fiscal
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CalendarClock,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  AlertCircle,
  Clock,
  Wallet,
  CheckCheck,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toDateISO } from "@/lib/format";

export const Route = createFileRoute("/app/fiscal/calendario")({ component: CalendarioFiscal });

const ATALHOS = ["DAS Simples", "DARF", "FGTS", "ISS Municipal", "DCTFWeb"];

function CalendarioFiscal() {
  const navigate = useNavigate();

  const { tenantId } = useTenant();
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"vencidos" | "proximos" | "pagos" | "todos">("vencidos");
  const [form, setForm] = useState({
    nome_imposto: "",
    competencia: "",
    data_vencimento: "",
    valor: "",
  });

  const [canais, setCanais] = useState({ whatsapp: true, email: true, app: false, telegram: true });
  const [antecedencia, setAntecedencia] = useState<number[]>([3, 7]);

  async function load() {
    if (!tenantId) return;
    const { data } = await supabase
      .from("impostos_vencimentos")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("data_vencimento");
    setRows(data || []);
  }
  useEffect(() => {
    load();
  }, [tenantId]);

  async function salvar() {
    if (!tenantId || !form.nome_imposto || !form.data_vencimento)
      return toast.error("Nome e vencimento obrigatórios");
    const { error } = await supabase.from("impostos_vencimentos").insert({
      tenant_id: tenantId,
      nome_imposto: form.nome_imposto,
      competencia: form.competencia || null,
      data_vencimento: form.data_vencimento,
      valor: form.valor ? Number(form.valor) : null,
      status: "pendente",
    });
    if (error) return toast.error(error.message);
    toast.success("Vencimento registrado");
    setOpen(false);
    setForm({ nome_imposto: "", competencia: "", data_vencimento: "", valor: "" });
    load();
  }

  async function marcarPago(id: string) {
    await supabase
      .from("impostos_vencimentos")
      .update({ status: "pago", pago_em: new Date().toISOString().slice(0, 10) })
      .eq("id", id);
    toast.success("Marcado como pago");
    load();
  }

  const hoje = new Date().toISOString().slice(0, 10);
  const agrupado = useMemo(() => {
    const pendentes = rows.filter((r) => r.status !== "pago");
    const vencidos = pendentes.filter((r) => r.data_vencimento < hoje);
    const proximos = pendentes.filter((r) => r.data_vencimento >= hoje);
    const pagos = rows.filter((r) => r.status === "pago");
    const totalPend = pendentes.reduce((s, r) => s + Number(r.valor || 0), 0);
    return { vencidos, proximos, pagos, totalPend };
  }, [rows, hoje]);

  const d7 = new Date();
  d7.setDate(d7.getDate() + 7);
  const lim7 = d7.toISOString().slice(0, 10);
  const proximos7 = agrupado.proximos.filter((r) => r.data_vencimento <= lim7);

  const mesAtual = new Date().toISOString().slice(0, 7);
  const pagosMes = agrupado.pagos.filter((r) =>
    (r.pago_em || r.data_vencimento || "").startsWith(mesAtual),
  );

  const totalMes = rows.filter((r) => (r.data_vencimento || "").startsWith(mesAtual)).length;
  const pagosMesCount = pagosMes.length;
  const progresso = totalMes > 0 ? (pagosMesCount / totalMes) * 100 : 0;

  const tabRows =
    tab === "vencidos"
      ? agrupado.vencidos
      : tab === "proximos"
        ? agrupado.proximos
        : tab === "pagos"
          ? agrupado.pagos
          : rows;

  function abrirComNome(nome: string) {
    setForm({ nome_imposto: nome, competencia: "", data_vencimento: "", valor: "" });
    setOpen(true);
  }

  function diasAte(data: string) {
    return Math.ceil((new Date(data).getTime() - new Date(hoje).getTime()) / 86400000);
  }

  const proximosLateral = agrupado.proximos.slice(0, 4);
  const primeiroVencido = agrupado.vencidos[0];

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 flex items-center gap-2">
            <CalendarClock className="w-6 h-6 text-[#4F3EF5]" /> Calendário fiscal
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            DAS, DARF, SIMPLES e demais vencimentos com alertas automáticos
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-[#4F3EF5] hover:bg-[#4334d4]">
              <Plus className="w-4 h-4" /> Novo vencimento
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo vencimento</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Imposto</Label>
                <Input
                  value={form.nome_imposto}
                  onChange={(e) => setForm((f) => ({ ...f, nome_imposto: e.target.value }))}
                  placeholder="Ex: DAS Simples Nacional"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Competência</Label>
                  <Input
                    type="month"
                    value={form.competencia ? form.competencia.slice(0, 7) : ""}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        competencia: e.target.value ? `${e.target.value}-01` : "",
                      }))
                    }
                  />
                </div>
                <div>
                  <Label>Vencimento</Label>
                  <Input
                    type="date"
                    value={form.data_vencimento}
                    onChange={(e) => setForm((f) => ({ ...f, data_vencimento: e.target.value }))}
                  />
                </div>
              </div>
              <div>
                <Label>Valor (R$)</Label>
                <Input
                  type="number"
                  value={form.valor}
                  onChange={(e) => setForm((f) => ({ ...f, valor: e.target.value }))}
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={salvar} className="bg-[#4F3EF5] hover:bg-[#4334d4]">
                Salvar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Banner LuBot */}
      <div className="bg-[#EEEDFE] border border-[#AFA9EC] rounded-xl p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center">
          <Sparkles className="w-5 h-5 text-[#4F3EF5]" />
        </div>
        <div className="flex-1">
          <div className="text-sm font-semibold text-[#3C3489]">LuBot — Assistente fiscal</div>
          <div className="text-xs text-[#3C3489]/70">
            Tire dúvidas sobre multas, parcelamento e prazos
          </div>
        </div>
        <Button
          size="sm"
          className="bg-[#4F3EF5] hover:bg-[#4334d4]"
          onClick={() => navigate({ to: "/app/lubot" })}
        >
          Conversar com LuBot
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <KpiCard
          icon={<AlertCircle className="w-5 h-5" />}
          bg="bg-rose-50"
          iconColor="text-rose-600"
          label="Vencidos"
          value={agrupado.vencidos.length}
          valueColor="text-rose-600"
        />
        <KpiCard
          icon={<Clock className="w-5 h-5" />}
          bg="bg-amber-50"
          iconColor="text-amber-600"
          label="Próximos 7 dias"
          value={proximos7.length}
          valueColor="text-amber-600"
        />
        <KpiCard
          icon={<Wallet className="w-5 h-5" />}
          bg="bg-[#EEEDFE]"
          iconColor="text-[#4F3EF5]"
          label="Total pendente"
          value={`R$ ${agrupado.totalPend.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          valueColor="text-[#4F3EF5]"
        />
        <KpiCard
          icon={<CheckCheck className="w-5 h-5" />}
          bg="bg-emerald-50"
          iconColor="text-emerald-600"
          label="Pagos este mês"
          value={pagosMesCount}
          valueColor="text-emerald-600"
        />
      </div>

      {/* Progresso fiscal */}
      <Card className="border border-slate-200 shadow-none rounded-xl">
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-semibold text-slate-900">
              Progresso fiscal —{" "}
              {new Date().toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
            </div>
            <div className="text-xs text-slate-500 font-semibold">
              {pagosMesCount} de {totalMes} pagos
            </div>
          </div>
          <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#4F3EF5] rounded-full transition-all"
              style={{ width: `${progresso}%` }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Alerta de vencido */}
      {primeiroVencido && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <div className="flex-1 text-sm">
            <span className="font-semibold text-amber-900">{primeiroVencido.nome_imposto}</span>
            <span className="text-amber-800">
              {" "}
              está vencido há {Math.abs(diasAte(primeiroVencido.data_vencimento))} dias
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="border-amber-300 text-amber-900 hover:bg-amber-100"
            onClick={() => {
              setTab("vencidos");
              document
                .getElementById("lista-impostos")
                ?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            Ver imposto
          </Button>
        </div>
      )}

      {/* Layout duas colunas */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Coluna principal */}
        <div id="lista-impostos" className="flex-1 space-y-4 scroll-mt-20">
          {/* Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-200">
            {[
              { key: "vencidos", label: `Vencidos (${agrupado.vencidos.length})` },
              { key: "proximos", label: `Próximos (${agrupado.proximos.length})` },
              { key: "pagos", label: `Pagos (${agrupado.pagos.length})` },
              { key: "todos", label: `Todos (${rows.length})` },
            ].map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key as any)}
                className={cn(
                  "px-4 py-2 text-sm font-semibold border-b-2 -mb-px transition-colors",
                  tab === t.key
                    ? "border-[#4F3EF5] text-[#4F3EF5]"
                    : "border-transparent text-slate-500 hover:text-slate-700",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Tabela */}
          <Card className="border border-slate-200 shadow-none rounded-xl overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50">
                  <TableHead>Imposto</TableHead>
                  <TableHead>Competência</TableHead>
                  <TableHead>Vencimento</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tabRows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-slate-400 py-10">
                      Nenhum registro
                    </TableCell>
                  </TableRow>
                )}
                {tabRows.map((r) => {
                  const dias = diasAte(r.data_vencimento);
                  const vencido = r.status !== "pago" && dias < 0;
                  const urgente = r.status !== "pago" && dias >= 0 && dias <= 7;
                  return (
                    <TableRow key={r.id}>
                      <TableCell className="font-semibold text-slate-900">
                        {r.nome_imposto}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {r.competencia
                          ? new Date(r.competencia).toLocaleDateString("pt-BR", {
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </TableCell>
                      <TableCell className="text-sm">
                        <div className="text-slate-700">
                          {new Date(r.data_vencimento).toLocaleDateString("pt-BR")}
                        </div>
                        {r.status !== "pago" && (
                          <div
                            className={cn(
                              "text-xs font-semibold",
                              vencido
                                ? "text-rose-600"
                                : urgente
                                  ? "text-amber-600"
                                  : "text-slate-400",
                            )}
                          >
                            {dias < 0
                              ? `há ${Math.abs(dias)}d em atraso`
                              : dias === 0
                                ? "vence hoje"
                                : `em ${dias}d`}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="font-semibold text-slate-900">
                        {r.valor
                          ? `R$ ${Number(r.valor).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}`
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {r.status === "pago" ? (
                          <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-0 font-semibold">
                            Pago
                          </Badge>
                        ) : vencido ? (
                          <Badge className="bg-rose-100 text-rose-700 hover:bg-rose-100 border-0 font-semibold">
                            Vencido
                          </Badge>
                        ) : urgente ? (
                          <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-0 font-semibold">
                            Urgente
                          </Badge>
                        ) : (
                          <Badge className="bg-slate-100 text-slate-700 hover:bg-slate-100 border-0 font-semibold">
                            Pendente
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {r.status !== "pago" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 border-slate-200"
                            onClick={() => marcarPago(r.id)}
                          >
                            <CheckCircle2 className="w-3 h-3" /> Marcar pago
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Card>

          {/* Chips atalhos */}
          <div className="flex items-center gap-2 flex-wrap pt-2">
            <span className="text-xs text-slate-500 font-semibold mr-1">Adicionar rápido:</span>
            {ATALHOS.map((a) => (
              <button
                key={a}
                onClick={() => abrirComNome(a)}
                className="px-3 py-1.5 text-xs font-semibold rounded-full bg-[#EEEDFE] text-[#3C3489] hover:bg-[#dedbfb] border border-[#AFA9EC]/50 transition-colors"
              >
                + {a}
              </button>
            ))}
          </div>
        </div>

        {/* Coluna lateral */}
        <div className="w-full lg:w-72 shrink-0">
          <Card className="border border-slate-200 shadow-none rounded-xl">
            <CardContent className="p-5 space-y-6">
              {/* Próximos 30 dias */}
              <div>
                <div className="text-sm font-semibold text-slate-900 mb-3">Próximos 30 dias</div>
                <div className="space-y-3">
                  {proximosLateral.length === 0 && (
                    <div className="text-xs text-slate-400">Nada por aqui</div>
                  )}
                  {proximosLateral.map((r) => {
                    const dias = diasAte(r.data_vencimento);
                    const cor =
                      dias <= 3 ? "bg-rose-500" : dias <= 7 ? "bg-amber-500" : "bg-[#4F3EF5]";
                    return (
                      <div key={r.id} className="flex items-center gap-2">
                        <div className={cn("w-2 h-2 rounded-full shrink-0", cor)} />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-slate-900 truncate">
                            {r.nome_imposto}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {new Date(r.data_vencimento).toLocaleDateString("pt-BR")}
                          </div>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                          {dias === 0 ? "hoje" : `${dias}d`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="h-px bg-slate-100" />

              {/* Alertas por canal */}
              <div>
                <div className="text-sm font-semibold text-slate-900 mb-3">Alertas por canal</div>
                <div className="space-y-3">
                  {[
                    { key: "whatsapp", label: "WhatsApp" },
                    { key: "email", label: "E-mail" },
                    { key: "app", label: "App" },
                    { key: "telegram", label: "Telegram" },
                  ].map((c) => (
                    <div key={c.key} className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-700">{c.label}</span>
                      <Switch
                        checked={(canais as any)[c.key]}
                        onCheckedChange={(v) => setCanais((s) => ({ ...s, [c.key]: v }))}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="h-px bg-slate-100" />

              {/* Antecedência */}
              <div>
                <div className="text-sm font-semibold text-slate-900 mb-3">
                  Avisar com antecedência
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {[1, 3, 7, 15].map((d) => {
                    const ativo = antecedencia.includes(d);
                    return (
                      <button
                        key={d}
                        onClick={() =>
                          setAntecedencia((arr) =>
                            ativo ? arr.filter((x) => x !== d) : [...arr, d],
                          )
                        }
                        className={cn(
                          "px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors",
                          ativo
                            ? "bg-[#4F3EF5] text-white border-[#4F3EF5]"
                            : "bg-white text-slate-600 border-slate-200 hover:border-slate-300",
                        )}
                      >
                        {d} {d === 1 ? "dia" : "dias"}
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  icon,
  bg,
  iconColor,
  label,
  value,
  valueColor,
}: {
  icon: any;
  bg: string;
  iconColor: string;
  label: string;
  value: number | string;
  valueColor: string;
}) {
  return (
    <Card className="border border-slate-100 shadow-none rounded-xl">
      <CardContent className="p-5">
        <div
          className={cn(
            "w-10 h-10 rounded-[10px] flex items-center justify-center mb-3",
            bg,
            iconColor,
          )}
        >
          {icon}
        </div>
        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
          {label}
        </div>
        <div className={cn("text-2xl font-semibold", valueColor)}>{value}</div>
      </CardContent>
    </Card>
  );
}

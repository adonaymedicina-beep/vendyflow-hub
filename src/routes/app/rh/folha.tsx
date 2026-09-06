/**
 * VENDY360-DOC — Folha de Pagamento
 * Arquivo: src/routes/app/rh/folha.tsx
 *
 * Cálculo de holerites, encargos e fechamento mensal.
 * Permite bônus e outros descontos por funcionário antes de gerar.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  IconWallet,
  IconCalculator,
  IconFileDownload,
  IconCircleCheck,
  IconClock,
  IconCalendarTime,
  IconSettings,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { toDateISO } from "@/lib/format";

export const Route = createFileRoute("/app/rh/folha")({ component: FolhaPage });

const PRIMARY = "#4F3EF5";
const SURFACE = "#EEEDFE";
const TEXT = "#3C3489";
const SUCCESS = "#0F6E56";

const fmt = (v: number) =>
  (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const mesNomes = [
  "Jan",
  "Fev",
  "Mar",
  "Abr",
  "Mai",
  "Jun",
  "Jul",
  "Ago",
  "Set",
  "Out",
  "Nov",
  "Dez",
];

// Converte string em reais ("1.500,00" / "1500,5" / "1500.50") para centavos int
function reaisToCentavos(input: string): number {
  if (!input) return 0;
  const clean = String(input).trim().replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
  const num = parseFloat(clean);
  if (Number.isNaN(num) || num < 0) return 0;
  return Math.round(num * 100);
}

function FolhaPage() {
  const { tenantId } = useTenant() as any;
  const hoje = new Date();
  const [mes, setMes] = useState(hoje.getMonth() + 1);
  const [ano, setAno] = useState(hoje.getFullYear());
  const [funcionarios, setFuncionarios] = useState<any[]>([]);
  const [folhas, setFolhas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [holerite, setHolerite] = useState<any>(null);
  const [gerarAlvo, setGerarAlvo] = useState<any | null>(null);
  const [bonusInput, setBonusInput] = useState("");
  const [descontoInput, setDescontoInput] = useState("");

  async function load() {
    if (!tenantId) return;
    const [{ data: fs }, { data: ff }] = await Promise.all([
      supabase
        .from("funcionarios")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("status", "ativo")
        .order("nome"),
      supabase
        .from("folhas_pagamento")
        .select("*, funcionarios(nome, cargo)")
        .eq("tenant_id", tenantId)
        .eq("mes", mes)
        .eq("ano", ano),
    ]);
    setFuncionarios(fs || []);
    setFolhas(ff || []);
  }
  useEffect(() => {
    load();
  }, [tenantId, mes, ano]);

  function abrirGerar(f: any) {
    setGerarAlvo(f);
    setBonusInput("");
    setDescontoInput("");
  }

  async function confirmarGerar() {
    if (!gerarAlvo) return;
    const _bonus = reaisToCentavos(bonusInput);
    const _outros_descontos = reaisToCentavos(descontoInput);
    setLoading(true);
    const { error } = await supabase.rpc(
      "gerar_folha_pagamento" as any,
      {
        _funcionario_id: gerarAlvo.id,
        _mes: mes,
        _ano: ano,
        _bonus,
        _outros_descontos,
      } as any,
    );
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Folha gerada");
    setGerarAlvo(null);
    load();
  }

  async function gerarTodas() {
    const semFolha = funcionarios.filter((f) => !folhas.find((fp) => fp.funcionario_id === f.id));
    if (!semFolha.length) return toast.info("Todos já têm folha neste mês");
    setLoading(true);
    for (const f of semFolha) {
      await supabase.rpc(
        "gerar_folha_pagamento" as any,
        {
          _funcionario_id: f.id,
          _mes: mes,
          _ano: ano,
          _bonus: 0,
          _outros_descontos: 0,
        } as any,
      );
    }
    setLoading(false);
    toast.success(`${semFolha.length} folhas geradas`);
    load();
  }

  async function aprovar(folhaId: string) {
    const userId = (await supabase.auth.getUser()).data.user?.id;
    const { error } = await supabase
      .from("folhas_pagamento")
      .update({ status: "aprovada", aprovado_por: userId })
      .eq("id", folhaId);
    if (error) return toast.error(error.message);
    toast.success("Folha aprovada");
    load();
  }

  async function pagar(folhaId: string) {
    const { error } = await supabase
      .from("folhas_pagamento")
      .update({ status: "paga", pago_em: new Date().toISOString().slice(0, 10) })
      .eq("id", folhaId);
    if (error) return toast.error(error.message);
    toast.success("Pagamento registrado");
    load();
  }

  async function verHolerite(folha: any) {
    const { data: itens } = await supabase
      .from("itens_folha_pagamento")
      .select("*")
      .eq("folha_id", folha.id)
      .order("tipo", { ascending: false });
    setHolerite({ ...folha, itens: itens || [] });
  }

  const totalLiquido = folhas.reduce((s, f) => s + (f.salario_liquido || 0), 0);
  const totalProventos = folhas.reduce((s, f) => s + (f.total_proventos || 0), 0);
  const totalDeducoes = folhas.reduce((s, f) => s + (f.total_deducoes || 0), 0);

  // Deduções aceitam ambos os tipos por compatibilidade histórica
  const isDeducao = (t: string) => t === "deducao" || t === "desconto";

  // Item específico de atrasos/faltas (se existir)
  const itemAtrasos = holerite?.itens?.find(
    (i: any) => isDeducao(i.tipo) && /atras|falta/i.test(i.descricao || ""),
  );

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6" style={{ color: TEXT }}>
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-semibold flex items-center gap-2" style={{ color: TEXT }}>
            <IconWallet size={22} stroke={1.75} /> Folha de Pagamento
          </h1>
          <p className="text-xs" style={{ color: TEXT, opacity: 0.7 }}>
            Cálculo automático: salário + horas extras + comissões − INSS/IRRF, com bônus e
            descontos opcionais.
          </p>
        </div>
        <div className="flex gap-2 items-end flex-wrap">
          <div>
            <Label className="text-xs font-semibold">Mês</Label>
            <select
              className="border rounded p-2 bg-background text-xs h-10"
              value={mes}
              onChange={(e) => setMes(+e.target.value)}
            >
              {mesNomes.map((n, i) => (
                <option key={i} value={i + 1}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label className="text-xs font-semibold">Ano</Label>
            <Input
              type="number"
              value={ano}
              onChange={(e) => setAno(+e.target.value)}
              className="w-24 text-xs h-10"
            />
          </div>
          <Link to="/app/rh/jornada">
            <Button
              variant="outline"
              className="gap-2 text-xs font-semibold h-10"
              style={{ borderColor: SURFACE, color: TEXT }}
            >
              <IconCalendarTime size={16} stroke={1.75} /> Configurar jornada
            </Button>
          </Link>
          <Button
            onClick={gerarTodas}
            disabled={loading}
            className="gap-2 text-xs font-semibold h-10"
            style={{ background: PRIMARY, color: "white" }}
          >
            <IconCalculator size={16} stroke={1.75} /> Gerar todas
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card style={{ borderColor: SURFACE }}>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Proventos</CardDescription>
            <CardTitle className="text-xl font-semibold" style={{ color: TEXT }}>
              {fmt(totalProventos)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card style={{ borderColor: SURFACE }}>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Deduções</CardDescription>
            <CardTitle className="text-xl font-semibold text-red-600">
              −{fmt(totalDeducoes)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card style={{ borderColor: SURFACE }}>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Líquido a pagar</CardDescription>
            <CardTitle className="text-xl font-semibold" style={{ color: SUCCESS }}>
              {fmt(totalLiquido)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <Card style={{ borderColor: SURFACE }}>
        <CardHeader>
          <CardTitle className="text-base font-semibold" style={{ color: TEXT }}>
            Funcionários · {mesNomes[mes - 1]}/{ano}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-xs">Funcionário</TableHead>
                <TableHead className="text-xs">Cargo</TableHead>
                <TableHead className="text-xs text-right">Salário base</TableHead>
                <TableHead className="text-xs text-right">Hr. extras</TableHead>
                <TableHead className="text-xs text-right">Comissões</TableHead>
                <TableHead className="text-xs text-right">Líquido</TableHead>
                <TableHead className="text-xs">Status</TableHead>
                <TableHead className="text-xs text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {funcionarios.map((f) => {
                const folha = folhas.find((fp) => fp.funcionario_id === f.id);
                return (
                  <TableRow key={f.id}>
                    <TableCell className="text-xs font-semibold" style={{ color: TEXT }}>
                      {f.nome}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">{f.cargo}</TableCell>
                    <TableCell className="text-xs text-right">{fmt(f.salario_base || 0)}</TableCell>
                    <TableCell className="text-xs text-right">
                      {folha ? fmt(folha.valor_horas_extras || 0) : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-right">
                      {folha ? fmt(folha.comissoes || 0) : "—"}
                    </TableCell>
                    <TableCell className="text-xs text-right font-semibold">
                      {folha ? fmt(folha.salario_liquido || 0) : "—"}
                    </TableCell>
                    <TableCell>
                      {!folha && (
                        <Badge variant="outline" className="text-[12px] gap-1">
                          <IconClock size={12} stroke={1.75} /> Pendente
                        </Badge>
                      )}
                      {folha?.status === "rascunho" && (
                        <Badge variant="secondary" className="text-[12px]">
                          Rascunho
                        </Badge>
                      )}
                      {folha?.status === "aprovada" && (
                        <Badge className="text-[12px]">Aprovada</Badge>
                      )}
                      {folha?.status === "paga" && (
                        <Badge
                          variant="outline"
                          className="text-[12px] gap-1"
                          style={{ color: SUCCESS, borderColor: SUCCESS }}
                        >
                          <IconCircleCheck size={12} stroke={1.75} /> Paga
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {!folha && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => abrirGerar(f)}
                            disabled={loading}
                            className="text-xs font-semibold gap-1"
                            style={{ borderColor: SURFACE, color: PRIMARY }}
                          >
                            <IconSettings size={14} stroke={1.75} /> Gerar
                          </Button>
                        )}
                        {folha && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => verHolerite(folha)}
                            className="text-xs"
                          >
                            <IconFileDownload size={16} stroke={1.75} />
                          </Button>
                        )}
                        {folha?.status === "rascunho" && (
                          <Button
                            size="sm"
                            onClick={() => aprovar(folha.id)}
                            className="text-xs font-semibold"
                            style={{ background: PRIMARY, color: "white" }}
                          >
                            Aprovar
                          </Button>
                        )}
                        {folha?.status === "aprovada" && (
                          <Button
                            size="sm"
                            onClick={() => pagar(folha.id)}
                            className="text-xs font-semibold"
                            style={{ background: SUCCESS, color: "white" }}
                          >
                            Pagar
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {funcionarios.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-6 text-xs">
                    Nenhum funcionário ativo.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Modal: gerar folha com bônus / outros descontos */}
      <Dialog open={!!gerarAlvo} onOpenChange={(o) => !o && setGerarAlvo(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold" style={{ color: TEXT }}>
              Gerar folha · {gerarAlvo?.nome}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {mesNomes[mes - 1]}/{ano}. Informe bônus e outros descontos opcionais (em reais).
              Deixe em branco para zerar.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold" style={{ color: TEXT }}>
                Bônus (R$)
              </Label>
              <Input
                type="text"
                inputMode="decimal"
                placeholder="Ex: 300,00"
                value={bonusInput}
                onChange={(e) => setBonusInput(e.target.value)}
                className="text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold" style={{ color: TEXT }}>
                Outros descontos (R$)
              </Label>
              <Input
                type="text"
                inputMode="decimal"
                placeholder="Ex: 50,00"
                value={descontoInput}
                onChange={(e) => setDescontoInput(e.target.value)}
                className="text-xs"
              />
            </div>
          </div>
          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setGerarAlvo(null)}
              className="text-xs font-semibold"
              style={{ borderColor: SURFACE, color: TEXT }}
            >
              Cancelar
            </Button>
            <Button
              onClick={confirmarGerar}
              disabled={loading}
              className="text-xs font-semibold gap-2"
              style={{ background: PRIMARY, color: "white" }}
            >
              <IconCalculator size={16} stroke={1.75} />
              {loading ? "Gerando..." : "Gerar folha"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: holerite detalhado */}
      <Dialog open={!!holerite} onOpenChange={(o) => !o && setHolerite(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold" style={{ color: TEXT }}>
              Holerite · {holerite?.funcionarios?.nome}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {mesNomes[mes - 1]}/{ano} · {holerite?.funcionarios?.cargo}
            </DialogDescription>
          </DialogHeader>
          {holerite && (
            <div className="space-y-4" id="holerite-print">
              {/* Resumo de horas */}
              <div
                className="grid grid-cols-3 gap-3 text-xs rounded-xl p-4"
                style={{ background: SURFACE }}
              >
                <div>
                  <p className="text-[12px]" style={{ color: TEXT, opacity: 0.7 }}>
                    Horas trabalhadas
                  </p>
                  <p className="font-semibold" style={{ color: TEXT }}>
                    {Number(holerite.horas_trabalhadas || 0).toLocaleString("pt-BR", {
                      maximumFractionDigits: 2,
                    })}
                    h
                  </p>
                </div>
                <div>
                  <p className="text-[12px]" style={{ color: TEXT, opacity: 0.7 }}>
                    Horas extras
                  </p>
                  <p className="font-semibold" style={{ color: SUCCESS }}>
                    {Number(holerite.horas_extras || 0).toLocaleString("pt-BR", {
                      maximumFractionDigits: 2,
                    })}
                    h
                  </p>
                </div>
                <div>
                  <p className="text-[12px]" style={{ color: TEXT, opacity: 0.7 }}>
                    Atrasos / faltas
                  </p>
                  <p className="font-semibold text-red-600">
                    {itemAtrasos ? itemAtrasos.referencia || fmt(itemAtrasos.valor) : "—"}
                  </p>
                </div>
              </div>

              <Separator />

              <div>
                <h4 className="font-semibold text-xs mb-2" style={{ color: SUCCESS }}>
                  Proventos
                </h4>
                {holerite.itens
                  .filter((i: any) => i.tipo === "provento")
                  .map((i: any) => (
                    <div key={i.id} className="flex justify-between py-1 text-xs border-b">
                      <span>
                        {i.descricao}
                        {i.referencia && (
                          <span className="text-[12px] text-muted-foreground">
                            {" "}
                            ({i.referencia})
                          </span>
                        )}
                      </span>
                      <span className="font-semibold">{fmt(i.valor)}</span>
                    </div>
                  ))}
                <div className="flex justify-between py-2 text-xs font-semibold">
                  <span>Total proventos</span>
                  <span>{fmt(holerite.total_proventos)}</span>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-xs mb-2 text-red-600">Deduções</h4>
                {holerite.itens
                  .filter((i: any) => isDeducao(i.tipo))
                  .map((i: any) => (
                    <div key={i.id} className="flex justify-between py-1 text-xs border-b">
                      <span>
                        {i.descricao}
                        {i.referencia && (
                          <span className="text-[12px] text-muted-foreground">
                            {" "}
                            ({i.referencia})
                          </span>
                        )}
                      </span>
                      <span className="font-semibold text-red-600">−{fmt(i.valor)}</span>
                    </div>
                  ))}
                <div className="flex justify-between py-2 text-xs font-semibold">
                  <span>Total deduções</span>
                  <span className="text-red-600">−{fmt(holerite.total_deducoes)}</span>
                </div>
              </div>

              <Separator />

              <div
                className="flex justify-between text-base font-semibold p-3 rounded-xl"
                style={{ background: SURFACE, color: SUCCESS }}
              >
                <span>Líquido a receber</span>
                <span>{fmt(holerite.salario_liquido)}</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => window.print()}
              className="text-xs font-semibold gap-2"
              style={{ borderColor: SURFACE, color: TEXT }}
            >
              <IconFileDownload size={16} stroke={1.75} /> Imprimir / PDF
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

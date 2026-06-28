/**
 * VENDY360-DOC — Folha de Pagamento
 * Arquivo: src/routes/app/rh/folha.tsx
 *
 * Cálculo de holerites, encargos e fechamento mensal.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { IconWallet, IconCalculator, IconFileDownload, IconCircleCheck, IconClock } from "@tabler/icons-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/rh/folha")({ component: FolhaPage });

const fmt = (v: number) => (v / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const mesNomes = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function FolhaPage() {
  const { tenantId } = useTenant() as any;
  const hoje = new Date();
  const [mes, setMes] = useState(hoje.getMonth() + 1);
  const [ano, setAno] = useState(hoje.getFullYear());
  const [funcionarios, setFuncionarios] = useState<any[]>([]);
  const [folhas, setFolhas] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [holerite, setHolerite] = useState<any>(null);

  async function load() {
    if (!tenantId) return;
    const [{ data: fs }, { data: ff }] = await Promise.all([
      supabase.from("funcionarios").select("*").eq("tenant_id", tenantId).eq("status", "ativo").order("nome"),
      supabase.from("folhas_pagamento").select("*, funcionarios(nome, cargo)").eq("tenant_id", tenantId).eq("mes", mes).eq("ano", ano),
    ]);
    setFuncionarios(fs || []);
    setFolhas(ff || []);
  }
  useEffect(() => { load(); }, [tenantId, mes, ano]);

  async function gerarFolha(funcionarioId: string) {
    setLoading(true);
    const { error } = await supabase.rpc("gerar_folha_pagamento", { _funcionario_id: funcionarioId, _mes: mes, _ano: ano });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Folha gerada");
    load();
  }

  async function gerarTodas() {
    const semFolha = funcionarios.filter(f => !folhas.find(fp => fp.funcionario_id === f.id));
    if (!semFolha.length) return toast.info("Todos já têm folha neste mês");
    setLoading(true);
    for (const f of semFolha) {
      await supabase.rpc("gerar_folha_pagamento", { _funcionario_id: f.id, _mes: mes, _ano: ano });
    }
    setLoading(false);
    toast.success(`${semFolha.length} folhas geradas`);
    load();
  }

  async function aprovar(folhaId: string) {
    const userId = (await supabase.auth.getUser()).data.user?.id;
    const { error } = await supabase.from("folhas_pagamento")
      .update({ status: "aprovada", aprovado_por: userId })
      .eq("id", folhaId);
    if (error) return toast.error(error.message);
    toast.success("Folha aprovada");
    load();
  }

  async function pagar(folhaId: string) {
    const { error } = await supabase.from("folhas_pagamento")
      .update({ status: "paga", pago_em: new Date().toISOString().slice(0, 10) })
      .eq("id", folhaId);
    if (error) return toast.error(error.message);
    toast.success("Pagamento registrado");
    load();
  }

  async function verHolerite(folha: any) {
    const { data: itens } = await supabase.from("itens_folha_pagamento")
      .select("*").eq("folha_id", folha.id).order("tipo", { ascending: false });
    setHolerite({ ...folha, itens: itens || [] });
  }

  const totalLiquido = folhas.reduce((s, f) => s + (f.salario_liquido || 0), 0);
  const totalProventos = folhas.reduce((s, f) => s + (f.total_proventos || 0), 0);
  const totalDeducoes = folhas.reduce((s, f) => s + (f.total_deducoes || 0), 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-semibold flex items-center gap-2"><IconWallet size={24} /> Folha de Pagamento</h1>
          <p className="text-sm text-muted-foreground">Cálculo automático: salário + horas extras + comissões − INSS/IRRF.</p>
        </div>
        <div className="flex gap-2 items-end">
          <div><Label className="text-xs">Mês</Label>
            <select className="border rounded p-2 bg-background" value={mes} onChange={e => setMes(+e.target.value)}>
              {mesNomes.map((n, i) => <option key={i} value={i + 1}>{n}</option>)}
            </select>
          </div>
          <div><Label className="text-xs">Ano</Label>
            <Input type="number" value={ano} onChange={e => setAno(+e.target.value)} className="w-24" />
          </div>
          <Button onClick={gerarTodas} disabled={loading}><IconCalculator className="mr-2" size={16} /> Gerar todas</Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card><CardHeader className="pb-2"><CardDescription>Proventos</CardDescription><CardTitle className="text-2xl">{fmt(totalProventos)}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Deduções</CardDescription><CardTitle className="text-2xl text-red-600">−{fmt(totalDeducoes)}</CardTitle></CardHeader></Card>
        <Card><CardHeader className="pb-2"><CardDescription>Líquido a pagar</CardDescription><CardTitle className="text-2xl text-green-600">{fmt(totalLiquido)}</CardTitle></CardHeader></Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Funcionários · {mesNomes[mes - 1]}/{ano}</CardTitle></CardHeader>
        <CardContent>
          <IconTable>
            <TableHeader>
              <TableRow>
                <TableHead>Funcionário</TableHead>
                <TableHead>Cargo</TableHead>
                <TableHead className="text-right">Salário base</TableHead>
                <TableHead className="text-right">Hr. extras</TableHead>
                <TableHead className="text-right">Comissões</TableHead>
                <TableHead className="text-right">Líquido</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {funcionarios.map(f => {
                const folha = folhas.find(fp => fp.funcionario_id === f.id);
                return (
                  <TableRow key={f.id}>
                    <TableCell className="font-medium">{f.nome}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{f.cargo}</TableCell>
                    <TableCell className="text-right">{fmt(f.salario_base || 0)}</TableCell>
                    <TableCell className="text-right">{folha ? fmt(folha.valor_horas_extras || 0) : "—"}</TableCell>
                    <TableCell className="text-right">{folha ? fmt(folha.comissoes || 0) : "—"}</TableCell>
                    <TableCell className="text-right font-semibold">{folha ? fmt(folha.salario_liquido || 0) : "—"}</TableCell>
                    <TableCell>
                      {!folha && <Badge variant="outline"><IconClock className="mr-1" size={12} /> Pendente</Badge>}
                      {folha?.status === "rascunho" && <Badge variant="secondary">Rascunho</Badge>}
                      {folha?.status === "aprovada" && <Badge>Aprovada</Badge>}
                      {folha?.status === "paga" && <Badge variant="outline" className="text-green-600 border-green-600"><IconCircleCheck className="mr-1" size={12} /> Paga</Badge>}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {!folha && <Button size="sm" variant="outline" onClick={() => gerarFolha(f.id)} disabled={loading}>Gerar</Button>}
                        {folha && <Button size="sm" variant="ghost" onClick={() => verHolerite(folha)}><IconFileDownload size={16} /></Button>}
                        {folha?.status === "rascunho" && <Button size="sm" onClick={() => aprovar(folha.id)}>Aprovar</Button>}
                        {folha?.status === "aprovada" && <Button size="sm" variant="default" onClick={() => pagar(folha.id)}>Pagar</Button>}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
              {funcionarios.length === 0 && (
                <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-6">Nenhum funcionário ativo.</TableCell></TableRow>
              )}
            </TableBody>
          </IconTable>
        </CardContent>
      </Card>

      <Dialog open={!!holerite} onOpenChange={(o) => !o && setHolerite(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Holerite · {holerite?.funcionarios?.nome}</DialogTitle>
            <CardDescription>{mesNomes[mes - 1]}/{ano} · {holerite?.funcionarios?.cargo}</CardDescription>
          </DialogHeader>
          {holerite && (
            <div className="space-y-4" id="holerite-print">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-muted-foreground">Horas trabalhadas:</span> <strong>{holerite.horas_trabalhadas}h</strong></div>
                <div><span className="text-muted-foreground">Horas extras:</span> <strong>{holerite.horas_extras}h</strong></div>
              </div>
              <Separator />
              <div>
                <h4 className="font-semibold text-sm mb-2 text-green-700">Proventos</h4>
                {holerite.itens.filter((i: any) => i.tipo === "provento").map((i: any) => (
                  <div key={i.id} className="flex justify-between py-1 text-sm border-b">
                    <span>{i.descricao} {i.referencia && <span className="text-xs text-muted-foreground">({i.referencia})</span>}</span>
                    <span className="font-medium">{fmt(i.valor)}</span>
                  </div>
                ))}
                <div className="flex justify-between py-2 font-semibold"><span>Total proventos</span><span>{fmt(holerite.total_proventos)}</span></div>
              </div>
              <div>
                <h4 className="font-semibold text-sm mb-2 text-red-700">Deduções</h4>
                {holerite.itens.filter((i: any) => i.tipo === "desconto").map((i: any) => (
                  <div key={i.id} className="flex justify-between py-1 text-sm border-b">
                    <span>{i.descricao}</span>
                    <span className="font-medium text-red-600">−{fmt(i.valor)}</span>
                  </div>
                ))}
                <div className="flex justify-between py-2 font-semibold"><span>Total deduções</span><span className="text-red-600">−{fmt(holerite.total_deducoes)}</span></div>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-semibold bg-green-50 dark:bg-green-950/30 p-3 rounded">
                <span>Líquido a receber</span><span className="text-green-700">{fmt(holerite.salario_liquido)}</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => window.print()}><IconFileDownload className="mr-2" size={16} /> Imprimir / PDF</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

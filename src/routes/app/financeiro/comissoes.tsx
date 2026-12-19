/**
 * VENDY360-DOC — Comissões de Vendedores
 * Arquivo: src/routes/app/financeiro/comissoes.tsx
 *
 * Apuração e fechamento de comissões.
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DollarSign, CheckCircle2, Clock, TrendingUp, Wallet } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/financeiro/comissoes")({ component: ComissoesPage });

const fmt = (c: number) =>
  `R$ ${((c || 0) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function ComissoesPage() {
  const { tenantId } = useTenant();
  const [rows, setRows] = useState<any[]>([]);
  const [tab, setTab] = useState<"pendente" | "pago" | "todas">("pendente");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!tenantId) return;
    setLoading(true);
    const { data } = await supabase
      .from("comissoes")
      .select(
        "id, valor, status, paga, data_pagamento, created_at, vendedor_id, venda_id, funcionarios:vendedor_id(nome,comissao_percentual), vendas:venda_id(total,created_at,status)",
      )
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false })
      .limit(500);
    setRows(data || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [tenantId]);

  const marcarPaga = async (id: string) => {
    const { error } = await supabase
      .from("comissoes")
      .update({ paga: true, status: "pago", data_pagamento: new Date().toISOString() })
      .eq("id", id);
    if (error) toast.error(error.message);
    else {
      toast.success("Comissão paga!");
      load();
    }
  };

  const filtered = rows.filter((r) =>
    tab === "todas"
      ? true
      : tab === "pago"
        ? r.status === "pago" || r.paga
        : r.status === "pendente",
  );

  const rowsAtivas = rows.filter(
    (r) => r.status !== "cancelada" && r.vendas?.status !== "cancelada",
  );
  const totalPendente = rowsAtivas
    .filter((r) => r.status === "pendente")
    .reduce((s, r) => s + (r.valor || 0), 0);
  const totalPago = rowsAtivas
    .filter((r) => r.status === "pago" || r.paga)
    .reduce((s, r) => s + (r.valor || 0), 0);
  const porVendedor: Record<string, { nome: string; total: number; pendente: number }> = {};
  rowsAtivas.forEach((r) => {
    const nome = r.funcionarios?.nome || "—";
    if (!porVendedor[r.vendedor_id]) porVendedor[r.vendedor_id] = { nome, total: 0, pendente: 0 };
    porVendedor[r.vendedor_id].total += r.valor || 0;
    if (r.status === "pendente") porVendedor[r.vendedor_id].pendente += r.valor || 0;
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <h1>Comissões</h1>
          <p className="text-sm text-[#475467]">Quanto cada vendedora ganhou no período.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Pendente
              </span>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-3xl font-black text-amber-600">{fmt(totalPendente)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Pago
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-3xl font-black text-emerald-600">{fmt(totalPago)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Vendedores ativos
              </span>
              <TrendingUp className="w-4 h-4 text-blue-500" />
            </div>
            <p className="text-3xl font-black">{Object.keys(porVendedor).length}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-black">Ranking por vendedor</CardTitle>
        </CardHeader>
        <CardContent>
          {Object.keys(porVendedor).length === 0 ? (
            <p className="text-sm text-slate-400 font-bold">Nenhuma comissão registrada ainda.</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(porVendedor)
                .sort((a, b) => b[1].total - a[1].total)
                .map(([id, v]) => (
                  <div
                    key={id}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-black">
                        {v.nome[0]}
                      </div>
                      <span className="font-black">{v.nome}</span>
                    </div>
                    <div className="text-right">
                      <p className="font-black">{fmt(v.total)}</p>
                      <p className="text-xs font-bold text-amber-600">{fmt(v.pendente)} pendente</p>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-black">Movimentações</CardTitle>
          <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
            <TabsList>
              <TabsTrigger value="pendente">Pendentes</TabsTrigger>
              <TabsTrigger value="pago">Pagas</TabsTrigger>
              <TabsTrigger value="todas">Todas</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Vendedor</TableHead>
                <TableHead>%</TableHead>
                <TableHead>Venda</TableHead>
                <TableHead>Comissão</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8">
                    Carregando...
                  </TableCell>
                </TableRow>
              )}
              {!loading && filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-8 text-slate-400">
                    Nenhuma comissão
                  </TableCell>
                </TableRow>
              )}
              {filtered.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-xs">
                    {new Date(r.created_at).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell className="font-black">{r.funcionarios?.nome || "—"}</TableCell>
                  <TableCell>{r.funcionarios?.comissao_percentual || 0}%</TableCell>
                  <TableCell className="text-xs">{fmt(r.vendas?.total || 0)}</TableCell>
                  <TableCell className="font-black text-emerald-600">{fmt(r.valor)}</TableCell>
                  <TableCell>
                    {r.status === "cancelada" ? (
                      <Badge className="bg-red-100 text-red-700">Cancelada</Badge>
                    ) : r.paga || r.status === "pago" ? (
                      <Badge className="bg-emerald-100 text-emerald-700">Paga</Badge>
                    ) : (
                      <Badge className="bg-amber-100 text-amber-700">Pendente</Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    {r.status === "pendente" && (
                      <Button size="sm" variant="outline" onClick={() => marcarPaga(r.id)}>
                        <Wallet className="w-3 h-3 mr-1" />
                        Pagar
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * VENDY360 — Notas Fiscais (NFC-e)
 * Lista as notas em notas_fiscais filtradas pelo tenant, com filtros e ação Reemitir.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  FileText, Download, FileX2, RefreshCw, Search, Loader2, Receipt,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/fiscal/notas")({ component: NotasFiscaisPage });

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  autorizada: { label: "Autorizada", cls: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  processando: { label: "Processando", cls: "bg-amber-100 text-amber-700 border-amber-200" },
  rejeitada: { label: "Rejeitada", cls: "bg-red-100 text-red-700 border-red-200" },
  cancelada: { label: "Cancelada", cls: "bg-slate-200 text-slate-600 border-slate-300" },
};

function brl(cents: number | null | undefined) {
  const v = Number(cents || 0) / 100;
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function NotasFiscaisPage() {
  const { tenantId } = useTenant();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<string>("todos");
  const [periodo, setPeriodo] = useState<string>("30");
  const [busca, setBusca] = useState("");
  const [reemitindo, setReemitindo] = useState<string | null>(null);

  const { data: notas, isLoading } = useQuery({
    queryKey: ["notas_fiscais", tenantId, statusFilter, periodo],
    enabled: !!tenantId,
    queryFn: async () => {
      let q = supabase
        .from("notas_fiscais")
        .select("id, tipo, status, numero, serie, chave_acesso, valor_total, data_emissao, xml_url, danfe_url, motivo_rejeicao, venda_id, created_at, focus_nfe_ref")
        .eq("tenant_id", tenantId as string)
        .order("created_at", { ascending: false })
        .limit(500);

      if (statusFilter !== "todos") q = q.eq("status", statusFilter);
      if (periodo !== "todos") {
        const days = parseInt(periodo, 10);
        const since = new Date();
        since.setDate(since.getDate() - days);
        q = q.gte("created_at", since.toISOString());
      }
      const { data, error } = await q;
      if (error) throw error;
      return data || [];
    },
  });

  const filtered = useMemo(() => {
    if (!notas) return [];
    const term = busca.trim().toLowerCase();
    if (!term) return notas;
    return notas.filter((n: any) =>
      (n.numero || "").toLowerCase().includes(term) ||
      (n.chave_acesso || "").toLowerCase().includes(term),
    );
  }, [notas, busca]);

  const stats = useMemo(() => {
    const list = notas || [];
    return {
      total: list.length,
      autorizadas: list.filter((n: any) => n.status === "autorizada").length,
      rejeitadas: list.filter((n: any) => n.status === "rejeitada").length,
      processando: list.filter((n: any) => n.status === "processando").length,
      valor: list.filter((n: any) => n.status === "autorizada").reduce((s: number, n: any) => s + Number(n.valor_total || 0), 0),
    };
  }, [notas]);

  const reemitirMutation = useMutation({
    mutationFn: async (nota: any) => {
      if (!nota.venda_id) throw new Error("Nota sem venda vinculada — não é possível reemitir.");
      const { data, error } = await supabase.functions.invoke("emitir-nfce", {
        body: { venda_id: nota.venda_id },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data: any) => {
      const status = data?.status || "processando";
      toast.success(status === "autorizada" ? "Nota reemitida com sucesso!" : "Reemissão enviada. Aguarde processamento.");
      queryClient.invalidateQueries({ queryKey: ["notas_fiscais"] });
    },
    onError: (err: any) => toast.error(err?.message || "Falha ao reemitir a nota"),
    onSettled: () => setReemitindo(null),
  });

  const handleReemitir = (nota: any) => {
    setReemitindo(nota.id);
    reemitirMutation.mutate(nota);
  };

  return (
    <div className="p-6 md:p-8 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3">
            <Receipt className="w-8 h-8 text-indigo-600" />
            Notas Fiscais
          </h1>
          <p className="text-sm font-bold text-slate-500 mt-1">
            NFC-e emitidas pelo Vendy360. Consulte status, baixe XML/DANFE e reemita rejeitadas.
          </p>
        </div>
        <Link
          to="/app/configuracoes/fiscal"
          className="inline-flex items-center gap-2 h-10 px-4 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <Receipt className="w-4 h-4" />
          Configurar emissão (NFC-e)
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total no período", value: stats.total.toString(), cls: "text-slate-900" },
          { label: "Autorizadas", value: stats.autorizadas.toString(), cls: "text-emerald-600" },
          { label: "Rejeitadas", value: stats.rejeitadas.toString(), cls: "text-red-600" },
          { label: "Valor autorizado", value: brl(stats.valor), cls: "text-indigo-600" },
        ].map((k) => (
          <Card key={k.label} className="p-4 rounded-2xl border-none shadow-sm">
            <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">{k.label}</div>
            <div className={cn("text-2xl font-black mt-1", k.cls)}>{k.value}</div>
          </Card>
        ))}
      </div>

      {/* Filtros */}
      <Card className="p-4 rounded-2xl border-none shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por número ou chave de acesso..."
              className="h-11 pl-10 bg-slate-50 border-none font-bold rounded-xl"
            />
          </div>
          <div className="md:col-span-3">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-11 bg-slate-50 border-none font-bold rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os status</SelectItem>
                <SelectItem value="autorizada">Autorizada</SelectItem>
                <SelectItem value="processando">Processando</SelectItem>
                <SelectItem value="rejeitada">Rejeitada</SelectItem>
                <SelectItem value="cancelada">Cancelada</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select value={periodo} onValueChange={setPeriodo}>
              <SelectTrigger className="h-11 bg-slate-50 border-none font-bold rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7">Últimos 7 dias</SelectItem>
                <SelectItem value="30">Últimos 30 dias</SelectItem>
                <SelectItem value="90">Últimos 90 dias</SelectItem>
                <SelectItem value="365">Último ano</SelectItem>
                <SelectItem value="todos">Tudo</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="md:col-span-1 flex">
            <Button
              variant="outline"
              className="w-full h-11 rounded-xl font-black"
              onClick={() => queryClient.invalidateQueries({ queryKey: ["notas_fiscais"] })}
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Tabela */}
      <Card className="rounded-2xl border-none shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-16 flex items-center justify-center text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 text-center">
            <FileX2 className="w-12 h-12 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-black text-slate-900 mb-1">Nenhuma nota encontrada</h3>
            <p className="text-sm font-bold text-slate-500">
              {(notas?.length ?? 0) === 0
                ? "Você ainda não emitiu notas fiscais neste período."
                : "Ajuste os filtros para visualizar outras notas."}
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-slate-50">
                <TableHead className="font-black text-slate-500 uppercase text-[10px] tracking-widest">Número / Série</TableHead>
                <TableHead className="font-black text-slate-500 uppercase text-[10px] tracking-widest">Status</TableHead>
                <TableHead className="font-black text-slate-500 uppercase text-[10px] tracking-widest">Valor</TableHead>
                <TableHead className="font-black text-slate-500 uppercase text-[10px] tracking-widest">Emissão</TableHead>
                <TableHead className="font-black text-slate-500 uppercase text-[10px] tracking-widest">Chave de Acesso</TableHead>
                <TableHead className="font-black text-slate-500 uppercase text-[10px] tracking-widest text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((n: any) => {
                const s = STATUS_LABELS[n.status] || { label: n.status, cls: "bg-slate-100 text-slate-700" };
                const dt = n.data_emissao || n.created_at;
                return (
                  <TableRow key={n.id} className="hover:bg-slate-50/60">
                    <TableCell>
                      <div className="font-black text-slate-900">{n.numero || "—"}</div>
                      <div className="text-xs font-bold text-slate-400">Série {n.serie || "—"}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("font-black border", s.cls)}>{s.label}</Badge>
                      {n.status === "rejeitada" && n.motivo_rejeicao && (
                        <div className="text-[11px] font-bold text-red-500 mt-1 max-w-xs truncate" title={n.motivo_rejeicao}>
                          {n.motivo_rejeicao}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="font-black text-slate-900">{brl(n.valor_total)}</TableCell>
                    <TableCell className="font-bold text-slate-600 text-sm">
                      {dt ? new Date(dt).toLocaleString("pt-BR") : "—"}
                    </TableCell>
                    <TableCell>
                      <div className="font-mono text-[11px] text-slate-500 max-w-[220px] truncate" title={n.chave_acesso || ""}>
                        {n.chave_acesso || "—"}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-2">
                        {n.xml_url && (
                          <a href={n.xml_url} target="_blank" rel="noreferrer">
                            <Button variant="outline" size="sm" className="rounded-lg font-black gap-1">
                              <Download className="w-3.5 h-3.5" /> XML
                            </Button>
                          </a>
                        )}
                        {n.danfe_url && (
                          <a href={n.danfe_url} target="_blank" rel="noreferrer">
                            <Button variant="outline" size="sm" className="rounded-lg font-black gap-1">
                              <FileText className="w-3.5 h-3.5" /> DANFE
                            </Button>
                          </a>
                        )}
                        {n.status === "rejeitada" && (
                          <Button
                            size="sm"
                            disabled={reemitindo === n.id}
                            onClick={() => handleReemitir(n)}
                            className="rounded-lg font-black gap-1 bg-indigo-600 hover:bg-indigo-700 text-white"
                          >
                            {reemitindo === n.id
                              ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              : <RefreshCw className="w-3.5 h-3.5" />}
                            Reemitir
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

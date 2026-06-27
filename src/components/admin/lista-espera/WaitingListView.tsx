/**
 * VENDY360-DOC — /admin/lista-espera
 * View do super admin para gerenciar leads aguardando acesso à plataforma.
 *
 * Funcionalidades:
 *  - 3 KPIs (total, novos na semana, origem mais comum)
 *  - Tabela paginada (25/pg) com filtro "mostrar convertidos"
 *  - Ações por linha: converter em trial, contatar (WhatsApp/email), remover
 */

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Users, CalendarPlus, TrendingUp, ChevronLeft, ChevronRight,
  Rocket, MessageCircle, Mail, Trash2, ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { insertAuditLog } from "@/lib/audit";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

type Lead = {
  id: string;
  email: string;
  nome: string | null;
  whatsapp: string | null;
  origem: string | null;
  created_at: string;
  convertido_em: string | null;
  tenant_id: string | null;
};

function OrigemBadge({ origem }: { origem: string | null }) {
  const o = (origem ?? "organico").toLowerCase();
  const map: Record<string, string> = {
    organico: "bg-slate-100 text-slate-700 border-slate-200",
    indicacao: "bg-[#EEEDFE] text-[#3C3489] border-[#3C3489]/20",
    ads: "bg-orange-50 text-orange-700 border-orange-200",
  };
  const label: Record<string, string> = {
    organico: "Orgânico", indicacao: "Indicação", ads: "Ads",
  };
  return (
    <Badge variant="outline" className={cn("text-[11px] font-semibold border", map[o] ?? map.organico)}>
      {label[o] ?? o}
    </Badge>
  );
}

export function WaitingListView() {
  const qc = useQueryClient();
  const [page, setPage] = useState(0);
  const [showConverted, setShowConverted] = useState(false);

  const [toConvert, setToConvert] = useState<Lead | null>(null);
  const [toContact, setToContact] = useState<Lead | null>(null);
  const [toDelete, setToDelete] = useState<Lead | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["admin-waitlist"],
    queryFn: async (): Promise<Lead[]> => {
      const { data, error } = await supabase
        .from("waitlist")
        .select("id, email, nome, whatsapp, origem, created_at, convertido_em, tenant_id")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Lead[];
    },
  });

  const rows = data ?? [];
  const filtered = useMemo(
    () => (showConverted ? rows : rows.filter((r) => !r.convertido_em)),
    [rows, showConverted]
  );

  const kpis = useMemo(() => {
    const naoConvertidos = rows.filter((r) => !r.convertido_em);
    const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const novos = rows.filter((r) => +new Date(r.created_at) >= weekAgo).length;
    const counts = new Map<string, number>();
    for (const r of rows) {
      const k = (r.origem ?? "organico").toLowerCase();
      counts.set(k, (counts.get(k) ?? 0) + 1);
    }
    let topOrigem = "—"; let topCount = 0;
    for (const [k, v] of counts) if (v > topCount) { topOrigem = k; topCount = v; }
    const labels: Record<string, string> = { organico: "Orgânico", indicacao: "Indicação", ads: "Ads" };
    return {
      total: naoConvertidos.length,
      novos,
      topOrigem: topCount ? `${labels[topOrigem] ?? topOrigem} (${topCount})` : "—",
    };
  }, [rows]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE);

  // ─── Mutations ─────────────────────────────────────────────────────
  const convertMutation = useMutation({
    mutationFn: async (email: string) => {
      const { data, error } = await supabase.functions.invoke("convert_waiting_to_trial", {
        body: { email },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).error);
      return data;
    },
    onSuccess: (data: any, email) => {
      toast.success("Lead convertido com sucesso", { description: "Tenant criado em modo trial (14 dias)." });
      qc.invalidateQueries({ queryKey: ["admin-waitlist"] });
      qc.invalidateQueries({ queryKey: ["admin-tenants-list"] });
      insertAuditLog({
        tipo_acao: "lead_convertido",
        descricao: `Lead ${email} convertido em trial`,
        tenant_id: data?.tenant_id ?? null,
        payload: { email },
      });
      setToConvert(null);
    },
    onError: (e: any) => toast.error("Falha ao converter", { description: e?.message ?? "Erro desconhecido" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("waitlist").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Lead removido");
      qc.invalidateQueries({ queryKey: ["admin-waitlist"] });
      setToDelete(null);
    },
    onError: (e: any) => toast.error("Falha ao remover", { description: e?.message }),
  });

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Lista de espera</h1>
        <p className="text-sm text-slate-500">Leads aguardando acesso à plataforma</p>
      </header>

      {/* KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard label="Total na lista" value={kpis.total.toString()} icon={Users} />
        <KpiCard label="Cadastrados esta semana" value={kpis.novos.toString()} icon={CalendarPlus} />
        <KpiCard label="Origem mais comum" value={kpis.topOrigem} icon={TrendingUp} />
      </div>

      {/* Toolbar */}
      <Card className="border-slate-200 shadow-none p-4 flex items-center justify-between">
        <span className="text-xs text-slate-500">
          {filtered.length} {filtered.length === 1 ? "lead" : "leads"}
        </span>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <Switch checked={showConverted} onCheckedChange={(v) => { setShowConverted(v); setPage(0); }} />
          Mostrar convertidos
        </label>
      </Card>

      {/* Tabela */}
      <Card className="border-slate-200 shadow-none overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-slate-50">
              <TableHead className="text-xs">E-mail</TableHead>
              <TableHead className="text-xs">Nome</TableHead>
              <TableHead className="text-xs">Telefone</TableHead>
              <TableHead className="text-xs">Origem</TableHead>
              <TableHead className="text-xs">Cadastro</TableHead>
              <TableHead className="text-xs">Status</TableHead>
              <TableHead className="text-xs text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}><TableCell colSpan={7}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
              ))
            ) : pageRows.length === 0 ? (
              <TableRow><TableCell colSpan={7} className="text-center py-10 text-sm text-slate-500">
                Nenhum lead {showConverted ? "" : "pendente"}.
              </TableCell></TableRow>
            ) : (
              pageRows.map((r) => (
                <TableRow key={r.id} className="hover:bg-slate-50">
                  <TableCell className="text-sm font-medium text-slate-900">{r.email}</TableCell>
                  <TableCell className="text-sm text-slate-700">{r.nome ?? "—"}</TableCell>
                  <TableCell className="text-sm text-slate-700">{r.whatsapp ?? "—"}</TableCell>
                  <TableCell><OrigemBadge origem={r.origem} /></TableCell>
                  <TableCell className="text-xs text-slate-600">
                    {new Date(r.created_at).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell>
                    {r.convertido_em ? (
                      <Badge variant="outline" className="text-[11px] font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200">
                        Convertido · {new Date(r.convertido_em).toLocaleDateString("pt-BR")}
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[11px] font-semibold border bg-slate-50 text-slate-600 border-slate-200">
                        Pendente
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      {!r.convertido_em && (
                        <Button size="sm" variant="outline" className="h-8" onClick={() => setToConvert(r)}>
                          <Rocket className="w-3.5 h-3.5 mr-1" /> Converter
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" className="h-8 w-8" title="Contatar"
                        onClick={() => setToContact(r)}>
                        <MessageCircle className="w-4 h-4" />
                      </Button>
                      {r.tenant_id && (
                        <Button size="icon" variant="ghost" className="h-8 w-8" title="Abrir tenant" asChild>
                          <a href={`/admin/tenants/${r.tenant_id}`}><ExternalLink className="w-4 h-4" /></a>
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-red-600 hover:text-red-700"
                        title="Remover" onClick={() => setToDelete(r)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>

        {filtered.length > 0 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
            <span className="text-xs text-slate-500">Página {page + 1} de {totalPages}</span>
            <div className="flex gap-1">
              <Button size="icon" variant="outline" className="h-8 w-8" disabled={page === 0}
                onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button size="icon" variant="outline" className="h-8 w-8" disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}>
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>

      {/* Modal: Converter ─────────────────────────────────────────── */}
      <Dialog open={!!toConvert} onOpenChange={(o) => !o && setToConvert(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Converter em trial</DialogTitle>
            <DialogDescription>
              Será criado um tenant em modo trial (14 dias) e um e-mail de boas-vindas será enviado.
            </DialogDescription>
          </DialogHeader>
          {toConvert && (
            <div className="space-y-1 text-sm bg-slate-50 rounded-lg p-3">
              <div><span className="text-slate-500">Nome:</span> <strong>{toConvert.nome ?? "—"}</strong></div>
              <div><span className="text-slate-500">E-mail:</span> <strong>{toConvert.email}</strong></div>
              <div><span className="text-slate-500">Telefone:</span> <strong>{toConvert.whatsapp ?? "—"}</strong></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setToConvert(null)}>Cancelar</Button>
            <Button onClick={() => toConvert && convertMutation.mutate(toConvert.email)}
              disabled={convertMutation.isPending}>
              {convertMutation.isPending ? "Convertendo..." : "Confirmar conversão"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Contatar ─────────────────────────────────────────── */}
      <Dialog open={!!toContact} onOpenChange={(o) => !o && setToContact(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Contatar lead</DialogTitle>
            <DialogDescription>Escolha um canal para entrar em contato.</DialogDescription>
          </DialogHeader>
          {toContact && (
            <div className="grid grid-cols-1 gap-2">
              <Button variant="outline" className="justify-start h-12" disabled={!toContact.whatsapp}
                onClick={() => {
                  const num = toContact.whatsapp?.replace(/\D/g, "");
                  if (num) window.open(`https://wa.me/${num}`, "_blank");
                }}>
                <MessageCircle className="w-4 h-4 mr-2 text-emerald-600" />
                WhatsApp {toContact.whatsapp ? `· ${toContact.whatsapp}` : "(não informado)"}
              </Button>
              <Button variant="outline" className="justify-start h-12"
                onClick={() => window.open(`mailto:${toContact.email}`, "_blank")}>
                <Mail className="w-4 h-4 mr-2 text-[#3C3489]" />
                E-mail · {toContact.email}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal: Remover ─────────────────────────────────────────── */}
      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remover lead</DialogTitle>
            <DialogDescription>
              Esta ação é permanente. Deseja remover <strong>{toDelete?.email}</strong> da lista de espera?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setToDelete(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => toDelete && deleteMutation.mutate(toDelete.id)}
              disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? "Removendo..." : "Remover"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function KpiCard({ label, value, icon: Icon }: { label: string; value: string; icon: any }) {
  return (
    <Card className="border-slate-200 shadow-none p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="text-2xl font-semibold text-slate-900 mt-1">{value}</p>
        </div>
        <div className="w-9 h-9 rounded-lg bg-[#EEEDFE] flex items-center justify-center">
          <Icon className="w-4 h-4 text-[#3C3489]" />
        </div>
      </div>
    </Card>
  );
}

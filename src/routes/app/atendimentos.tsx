/**
 * VENDY360-DOC — Atendimentos / Caixa de entrada
 * Arquivo: src/routes/app/atendimentos.tsx
 *
 * Conversas WhatsApp do Lu Bot e suporte ao cliente.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { IconMessage, IconUserPlus, IconSearch, IconClock, IconShoppingBag, IconFilter, IconChartBar, IconUsers, IconLoader2 } from "@tabler/icons-react";
import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export const Route = createFileRoute("/app/atendimentos")({
  component: Atendimentos,
});

const TIPO_OPTIONS = [
  { value: "atendimento_loja", label: "Atendimento Loja" },
  { value: "atendimento_wpp", label: "Atendimento WhatsApp" },
  { value: "venda", label: "Venda Realizada" },
  { value: "sem_compra", label: "Sem Compra" },
  { value: "retorno", label: "Retorno Futuro" },
];

function Atendimentos() {
  const { tenantId } = useTenant();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [clienteId, setClienteId] = useState<string>("");
  const [tipo, setTipo] = useState("atendimento_loja");
  const [detalhes, setDetalhes] = useState("");

  const { data: clientes } = useQuery({
    queryKey: ["clientes-mini", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("clientes")
        .select("id, nome")
        .eq("tenant_id", tenantId)
        
        .order("nome")
        .limit(200);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!tenantId,
  });

  const { data: interacoes, isLoading } = useQuery({
    queryKey: ["atendimentos", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("interacoes_cliente")
        .select("id, tipo, detalhes, created_at, cliente_id, clientes(nome)")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as any[];
    },
    enabled: !!tenantId,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      if (!tenantId || !user?.id) throw new Error("Sem sessão");
      if (!clienteId) throw new Error("Selecione um cliente");
      const { error } = await supabase.from("interacoes_cliente").insert({
        tenant_id: tenantId,
        cliente_id: clienteId,
        vendedor_id: user.id,
        tipo,
        detalhes: detalhes || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Atendimento registrado");
      queryClient.invalidateQueries({ queryKey: ["atendimentos"] });
      setOpen(false);
      setClienteId("");
      setDetalhes("");
      setTipo("atendimento_loja");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao registrar"),
  });

  const filtered = useMemo(() => {
    const list = interacoes ?? [];
    if (!search) return list;
    const q = search.toLowerCase();
    return list.filter(
      (i: any) =>
        i.clientes?.nome?.toLowerCase().includes(q) ||
        i.detalhes?.toLowerCase().includes(q),
    );
  }, [interacoes, search]);

  const hoje = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return (interacoes ?? []).filter(
      (i: any) => new Date(i.created_at).getTime() >= start,
    );
  }, [interacoes]);

  const vendasHoje = hoje.filter((i: any) => i.tipo === "venda").length;
  const conversao = hoje.length ? Math.round((vendasHoje / hoje.length) * 100) : 0;

  const tipoLabel = (t: string) =>
    TIPO_OPTIONS.find((o) => o.value === t)?.label ?? t;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <IconMessage size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white">Atendimentos</h1>
            <p className="text-slate-500 font-semibold text-sm">Controle de fluxo e conversão</p>
          </div>
        </div>
        <Button
          onClick={() => setOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white font-semibold gap-2 h-12 rounded-xl shadow-lg shadow-blue-100"
        >
          <IconUserPlus size={20} /> Novo Atendimento
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: "Atendimentos Hoje", value: String(hoje.length), icon: <IconUsers size={16} /> },
          { label: "Conversão", value: `${conversao}%`, icon: <IconChartBar size={16} /> },
          { label: "Vendas Hoje", value: String(vendasHoje), icon: <IconShoppingBag size={16} /> },
          { label: "Total Registros", value: String(interacoes?.length ?? 0), icon: <IconClock size={16} /> },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold uppercase tracking-widest text-slate-400">{s.label}</span>
                <div className="text-slate-300">{s.icon}</div>
              </div>
              <div className="text-2xl font-semibold text-slate-900">{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="border-none shadow-sm bg-white rounded-3xl overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between border-b border-slate-50 p-6">
          <div className="relative w-64">
            <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrar..."
              className="pl-9 h-10 bg-slate-50 border-none text-sm font-semibold rounded-xl"
            />
          </div>
          <Badge variant="outline" className="font-semibold border-slate-100">{filtered.length} registros</Badge>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[500px]">
            {isLoading ? (
              <div className="p-12 flex items-center justify-center text-slate-400">
                <IconLoader2 className="animate-spin" size={20} />
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center text-sm font-semibold text-slate-400">
                Nenhum atendimento registrado ainda.
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {filtered.map((at: any) => (
                  <div key={at.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-semibold">
                        {(at.clientes?.nome ?? "?")[0]?.toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-semibold text-slate-900">{at.clientes?.nome ?? "Cliente"}</h4>
                        <p className="text-xs font-semibold text-slate-400 mt-0.5">
                          {at.detalhes || "Sem detalhes"}
                        </p>
                        <p className="text-xs font-semibold text-slate-300 uppercase tracking-widest mt-1">
                          {format(new Date(at.created_at), "dd MMM, HH:mm", { locale: ptBR })}
                        </p>
                      </div>
                    </div>
                    <Badge className="bg-blue-50 text-blue-600 border-none font-semibold text-xs uppercase tracking-widest">
                      {tipoLabel(at.tipo)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo Atendimento</DialogTitle>
            <DialogDescription>Registre uma interação com um cliente.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Cliente</label>
              <Select value={clienteId} onValueChange={setClienteId}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {(clientes ?? []).map((c: any) => (
                    <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Tipo</label>
              <Select value={tipo} onValueChange={setTipo}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TIPO_OPTIONS.map((o) => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-500 mb-1 block">Detalhes</label>
              <Textarea
                value={detalhes}
                onChange={(e) => setDetalhes(e.target.value)}
                placeholder="O que foi conversado / produto de interesse..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button
              onClick={() => createMutation.mutate()}
              disabled={createMutation.isPending || !clienteId}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {createMutation.isPending ? <IconLoader2 className="animate-spin" size={16} /> : "Registrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

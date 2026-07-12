/**
 * VENDY360-DOC — CSAT — Painel
 * Arquivo: src/routes/app/csat.tsx
 *
 * Resultados de satisfação CSAT pós-atendimento.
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Star, Copy, Send, Plus, MessageCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/csat")({ component: CsatAdmin });

function CsatAdmin() {
  const { tenantId } = useTenant();
  const [respostas, setRespostas] = useState<any[]>([]);
  const [tokensPendentes, setTokensPendentes] = useState<any[]>([]);
  const [clientes, setClientes] = useState<any[]>([]);
  const [funcs, setFuncs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [novo, setNovo] = useState<any>({
    cliente_id: "",
    atendente_id: "",
    canal: "whatsapp",
    contexto: "",
  });

  const load = async () => {
    if (!tenantId) return;
    const [r, t, c, f] = await Promise.all([
      supabase
        .from("csat_respostas")
        .select("*, clientes(nome), funcionarios(nome)")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("csat_tokens")
        .select("*, clientes(nome)")
        .eq("tenant_id", tenantId)
        .eq("respondido", false)
        .gt("expira_em", new Date().toISOString())
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("clientes")
        .select("id,nome,whatsapp")
        .eq("tenant_id", tenantId)
        .order("nome")
        .limit(200),
      supabase.from("funcionarios").select("id,nome").eq("tenant_id", tenantId).limit(100),
    ]);
    setRespostas(r.data || []);
    setTokensPendentes(t.data || []);
    setClientes(c.data || []);
    setFuncs(f.data || []);
  };

  useEffect(() => {
    load();
  }, [tenantId]);

  const gerar = async () => {
    if (!novo.cliente_id || !tenantId) {
      toast.error("Selecione um cliente");
      return;
    }
    const { data, error } = await supabase
      .from("csat_tokens")
      .insert({
        tenant_id: tenantId,
        cliente_id: novo.cliente_id,
        atendente_id: novo.atendente_id || null,
        canal: novo.canal,
        contexto: novo.contexto,
      })
      .select()
      .single();
    if (error) {
      toast.error(error.message);
      return;
    }
    const cli = clientes.find((c) => c.id === novo.cliente_id);
    const url = `${window.location.origin}/csat/${data.token}`;
    if (cli?.whatsapp) {
      const txt = `Olá ${cli.nome}! Como foi seu atendimento hoje? Sua opinião nos ajuda muito: ${url}`;
      window.open(
        `https://wa.me/${cli.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(txt)}`,
        "_blank",
      );
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copiado!");
    }
    setOpen(false);
    setNovo({ cliente_id: "", atendente_id: "", canal: "whatsapp", contexto: "" });
    load();
  };

  const media = respostas.length
    ? (respostas.reduce((s, r) => s + r.nota, 0) / respostas.length).toFixed(1)
    : "0";
  const csat = respostas.length
    ? Math.round((respostas.filter((r) => r.nota >= 4).length / respostas.length) * 100)
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600">
            <Star className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black">CSAT — Satisfação</h1>
          </div>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Enviar pesquisa
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova pesquisa CSAT</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Cliente</Label>
                <Select
                  value={novo.cliente_id}
                  onValueChange={(v) => setNovo({ ...novo, cliente_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {clientes.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Atendente (opcional)</Label>
                <Select
                  value={novo.atendente_id}
                  onValueChange={(v) => setNovo({ ...novo, atendente_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent>
                    {funcs.map((f) => (
                      <SelectItem key={f.id} value={f.id}>
                        {f.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Canal</Label>
                <Select value={novo.canal} onValueChange={(v) => setNovo({ ...novo, canal: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="whatsapp">WhatsApp</SelectItem>
                    <SelectItem value="loja">Loja física</SelectItem>
                    <SelectItem value="telefone">Telefone</SelectItem>
                    <SelectItem value="instagram">Instagram</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Contexto (opcional)</Label>
                <Input
                  value={novo.contexto}
                  onChange={(e) => setNovo({ ...novo, contexto: e.target.value })}
                  placeholder="Ex: Atendimento sobre vestidos de festa"
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={gerar} className="gap-2">
                <Send className="w-4 h-4" /> Gerar e enviar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <p className="text-xs text-slate-400 font-black uppercase">Respostas</p>
            <p className="text-3xl font-black">{respostas.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-xs text-slate-400 font-black uppercase">Nota média</p>
            <p className="text-3xl font-black flex items-center gap-2">
              {media}
              <Star className="w-6 h-6 fill-amber-400 text-amber-400" />
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <p className="text-xs text-slate-400 font-black uppercase">CSAT (4-5★)</p>
            <p className="text-3xl font-black text-emerald-600">{csat}%</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pesquisas pendentes ({tokensPendentes.length})</CardTitle>
          <CardDescription>Tokens enviados aguardando resposta</CardDescription>
        </CardHeader>
        <CardContent>
          {tokensPendentes.length === 0 ? (
            <p className="text-slate-400 text-sm">Nenhuma pendente</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Canal</TableHead>
                  <TableHead>Expira</TableHead>
                  <TableHead>Link</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tokensPendentes.map((t) => {
                  const url = `${window.location.origin}/csat/${t.token}`;
                  return (
                    <TableRow key={t.id}>
                      <TableCell className="font-bold">{t.clientes?.nome || "—"}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{t.canal}</Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {new Date(t.expira_em).toLocaleDateString("pt-BR")}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            navigator.clipboard.writeText(url);
                            toast.success("Copiado!");
                          }}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Respostas recentes</CardTitle>
        </CardHeader>
        <CardContent>
          {respostas.length === 0 ? (
            <p className="text-slate-400 text-sm">Nenhuma resposta ainda</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Atendente</TableHead>
                  <TableHead>Nota</TableHead>
                  <TableHead>Comentário</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {respostas.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs">
                      {new Date(r.created_at).toLocaleDateString("pt-BR")}
                    </TableCell>
                    <TableCell className="font-bold">{r.clientes?.nome || "—"}</TableCell>
                    <TableCell>{r.funcionarios?.nome || "—"}</TableCell>
                    <TableCell>
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`w-3.5 h-3.5 ${r.nota >= n ? "fill-amber-400 text-amber-400" : "text-slate-200"}`}
                          />
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs italic text-slate-600 max-w-xs truncate">
                      {r.comentario || "—"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

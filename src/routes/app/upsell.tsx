/**
 * VENDY360-DOC — Compre Junto / Upsell
 * Arquivo: src/routes/app/upsell.tsx
 *
 * Regras de produtos sugeridos no PDV e ganho gerado.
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
import { GridTable, Pill, StatStrip, V2Card } from "@/components/layout/v2";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import { Sparkles, Plus, Trash2, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { ConfirmDelete } from "@/components/ui/confirm-delete";

export const Route = createFileRoute("/app/upsell")({ component: UpsellPage });

function UpsellPage() {
  const { tenantId } = useTenant();
  const [regras, setRegras] = useState<any[]>([]);
  const [produtos, setProdutos] = useState<any[]>([]);
  const [eventos, setEventos] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    produto_ancora_id: "",
    produto_sugerido_id: "",
    desconto_percentual: 0,
    prioridade: 1,
  });

  async function load() {
    if (!tenantId) return;
    const [{ data: r }, { data: p }, { data: e }] = await Promise.all([
      supabase
        .from("upsell_config")
        .select(
          "*, ancora:produtos!upsell_config_produto_ancora_id_fkey(nome), sugerido:produtos!upsell_config_produto_sugerido_id_fkey(nome)",
        )
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false }),
      supabase
        .from("produtos")
        .select("id,nome")
        .eq("tenant_id", tenantId)
        .eq("ativo", true)
        .limit(200),
      supabase
        .from("upsell_eventos")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    setRegras(r || []);
    setProdutos(p || []);
    setEventos(e || []);
  }
  useEffect(() => {
    load();
  }, [tenantId]);

  async function salvar() {
    if (!tenantId || !form.produto_ancora_id || !form.produto_sugerido_id)
      return toast.error("Selecione os produtos");
    if (form.produto_ancora_id === form.produto_sugerido_id)
      return toast.error("Produtos devem ser diferentes");
    const { error } = await supabase.from("upsell_config").insert({ ...form, tenant_id: tenantId });
    if (error) return toast.error(error.message);
    toast.success("Regra criada");
    setOpen(false);
    setForm({
      produto_ancora_id: "",
      produto_sugerido_id: "",
      desconto_percentual: 0,
      prioridade: 1,
    });
    load();
  }

  async function toggle(id: string, ativo: boolean) {
    const { error } = await supabase.from("upsell_config").update({ ativo: !ativo }).eq("id", id);
    if (error) return toast.error(error.message);
    load();
  }
  async function remover(id: string) {
    const { error } = await supabase.from("upsell_config").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Regra removida");
    load();
  }

  const aceitos = eventos.filter((e) => e.aceito).length;
  const ganho = eventos.filter((e) => e.aceito).reduce((s, e) => s + (e.valor_ganho || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1>Compre junto</h1>
          <p className="text-sm text-[#475467]">
            Sugira a peça certa na hora da venda e aumente o ticket.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Nova Regra
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova regra de upsell</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Produto âncora (gatilho)</Label>
                <Select
                  value={form.produto_ancora_id}
                  onValueChange={(v) => setForm((f) => ({ ...f, produto_ancora_id: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {produtos.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Produto sugerido</Label>
                <Select
                  value={form.produto_sugerido_id}
                  onValueChange={(v) => setForm((f) => ({ ...f, produto_sugerido_id: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {produtos.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Desconto %</Label>
                  <Input
                    type="number"
                    value={form.desconto_percentual}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, desconto_percentual: +e.target.value }))
                    }
                  />
                </div>
                <div>
                  <Label>Prioridade</Label>
                  <Input
                    type="number"
                    value={form.prioridade}
                    onChange={(e) => setForm((f) => ({ ...f, prioridade: +e.target.value }))}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={salvar}>Salvar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <StatStrip
        items={[
          ["Regras ativas", String(regras.filter((r) => r.ativo).length)],
          ["Sugestões aceitas", String(aceitos)],
          ["Ganho gerado", `R$ ${(ganho / 100).toFixed(2).replace(".", ",")}`],
        ]}
      />

      <V2Card title="Combinações que mais vendem" right="Regras configuradas">
        <GridTable
          cols={[
            ["Quem compra", "1.1fr"],
            ["Também leva", "1.1fr"],
            ["Desconto", "90px"],
            ["Prioridade", "90px"],
            ["Ativa", "70px"],
            ["", "50px"],
          ]}
          empty="Nenhuma regra configurada. Use “Nova regra” para começar."
          rows={regras.map((r) => ({
            key: r.id,
            cells: [
              <span className="font-semibold text-[#101828]">{r.ancora?.nome}</span>,
              <span>{r.sugerido?.nome}</span>,
              <Pill tone="gray">{r.desconto_percentual}%</Pill>,
              <span>{r.prioridade}</span>,
              <Switch checked={r.ativo} onCheckedChange={() => toggle(r.id, r.ativo)} />,
              <ConfirmDelete
                item="regra de upsell"
                description="Esta regra será removida. Histórico de eventos é preservado."
                onConfirm={async () => {
                  await remover(r.id);
                }}
              >
                <Button variant="ghost" size="icon">
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              </ConfirmDelete>,
            ],
          }))}
        />
        <div className="mt-4 rounded-lg bg-[#EEF3FF] px-3 py-2 text-sm text-[#1A44B4]">
          A sugestão aparece no PDV e a vendedora decide. Dá para ligar ou desligar cada regra.
        </div>
      </V2Card>
    </div>
  );
}

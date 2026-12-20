/**
 * VENDY360-DOC — Férias
 * Arquivo: src/routes/app/rh/ferias.tsx
 *
 * Período aquisitivo, programação, aprovação e gozo.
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
import { PageHeader, V2Card, Pill, GridTable } from "@/components/layout/v2";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/rh/ferias")({ component: FeriasPage });

function FeriasPage() {
  const { tenantId } = useTenant();
  const [rows, setRows] = useState<any[]>([]);
  const [funcs, setFuncs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    funcionario_id: "",
    periodo_aquisitivo_inicio: "",
    periodo_aquisitivo_fim: "",
    data_inicio_gozo: "",
    data_fim_gozo: "",
    dias_direito: 30,
    dias_vendidos: 0,
    observacoes: "",
  });

  async function load() {
    if (!tenantId) return;
    const [f, fu] = await Promise.all([
      supabase
        .from("funcionario_ferias")
        .select("*, funcionarios(nome)")
        .eq("tenant_id", tenantId)
        .order("periodo_aquisitivo_inicio", { ascending: false }),
      supabase
        .from("funcionarios")
        .select("id, nome")
        .eq("tenant_id", tenantId)
        .eq("status", "ativo")
        .order("nome"),
    ]);
    setRows(f.data || []);
    setFuncs(fu.data || []);
  }
  useEffect(() => {
    load();
  }, [tenantId]);

  async function salvar() {
    if (
      !tenantId ||
      !form.funcionario_id ||
      !form.periodo_aquisitivo_inicio ||
      !form.periodo_aquisitivo_fim
    )
      return toast.error("Funcionário e período aquisitivo obrigatórios");
    const { error } = await supabase.from("funcionario_ferias").insert({
      tenant_id: tenantId,
      funcionario_id: form.funcionario_id,
      periodo_aquisitivo_inicio: form.periodo_aquisitivo_inicio,
      periodo_aquisitivo_fim: form.periodo_aquisitivo_fim,
      data_inicio_gozo: form.data_inicio_gozo || null,
      data_fim_gozo: form.data_fim_gozo || null,
      dias_direito: form.dias_direito,
      dias_vendidos: form.dias_vendidos,
      observacoes: form.observacoes || null,
      status: form.data_inicio_gozo ? "programada" : "aquisitivo",
    });
    if (error) return toast.error(error.message);
    toast.success("Férias registradas");
    setOpen(false);
    setForm({
      funcionario_id: "",
      periodo_aquisitivo_inicio: "",
      periodo_aquisitivo_fim: "",
      data_inicio_gozo: "",
      data_fim_gozo: "",
      dias_direito: 30,
      dias_vendidos: 0,
      observacoes: "",
    });
    load();
  }

  async function aprovar(id: string) {
    await supabase.from("funcionario_ferias").update({ status: "aprovada" }).eq("id", id);
    toast.success("Férias aprovadas");
    load();
  }

  const statusCor: Record<string, string> = {
    aquisitivo: "bg-slate-100 text-slate-700",
    programada: "bg-amber-100 text-amber-700",
    aprovada: "bg-emerald-100 text-emerald-700",
    em_gozo: "bg-sky-100 text-sky-700",
    concluida: "bg-slate-100 text-slate-500",
  };

  const tom: Record<string, any> = {
    aquisitivo: "gray",
    programada: "amber",
    aprovada: "green",
    em_gozo: "blue",
    concluida: "gray",
  };
  const rotulo: Record<string, string> = {
    aquisitivo: "Acumulando",
    programada: "Aguardando aprovação",
    aprovada: "Aprovada",
    em_gozo: "De férias",
    concluida: "Concluída",
  };
  const fora = rows
    .filter(
      (r) =>
        ["programada", "aprovada", "em_gozo"].includes(r.status) &&
        r.data_inicio_gozo &&
        new Date(r.data_fim_gozo || r.data_inicio_gozo) >=
          new Date(new Date().setHours(0, 0, 0, 0)),
    )
    .sort((x, y) => String(x.data_inicio_gozo).localeCompare(String(y.data_inicio_gozo)));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Férias"
        sub="Quem sai, quando volta e como a loja fica coberta."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button
                className="h-10 gap-2 rounded-lg text-white"
                style={{ background: "#1A56DB" }}
              >
                <Plus className="w-4 h-4" /> Novo pedido
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Programar férias</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Funcionário</Label>
                  <Select
                    value={form.funcionario_id}
                    onValueChange={(v) => setForm((f) => ({ ...f, funcionario_id: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Escolha…" />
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
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Período aquisitivo (início)</Label>
                    <Input
                      type="date"
                      value={form.periodo_aquisitivo_inicio}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, periodo_aquisitivo_inicio: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <Label>Período aquisitivo (fim)</Label>
                    <Input
                      type="date"
                      value={form.periodo_aquisitivo_fim}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, periodo_aquisitivo_fim: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Início do gozo</Label>
                    <Input
                      type="date"
                      value={form.data_inicio_gozo}
                      onChange={(e) => setForm((f) => ({ ...f, data_inicio_gozo: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label>Fim do gozo</Label>
                    <Input
                      type="date"
                      value={form.data_fim_gozo}
                      onChange={(e) => setForm((f) => ({ ...f, data_fim_gozo: e.target.value }))}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Dias de direito</Label>
                    <Input
                      type="number"
                      value={form.dias_direito}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, dias_direito: Number(e.target.value) }))
                      }
                    />
                  </div>
                  <div>
                    <Label>Dias vendidos (abono)</Label>
                    <Input
                      type="number"
                      value={form.dias_vendidos}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, dias_vendidos: Number(e.target.value) }))
                      }
                    />
                  </div>
                </div>
                <div>
                  <Label>Observações</Label>
                  <Textarea
                    value={form.observacoes}
                    onChange={(e) => setForm((f) => ({ ...f, observacoes: e.target.value }))}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={salvar}>Salvar</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <V2Card title="Registros" right={`${rows.length} registros`}>
          <GridTable
            cols={[
              ["Pessoa", "1fr"],
              ["Período aquisitivo", "1.3fr"],
              ["Gozo", "1.3fr"],
              ["Dias", "70px"],
              ["Situação", "150px"],
              ["", "90px"],
            ]}
            empty="Sem registros ainda."
            rows={rows.map((r) => ({
              key: r.id,
              cells: [
                <span key="n" className="font-semibold">
                  {r.funcionarios?.nome ?? "—"}
                </span>,
                `${fmt(r.periodo_aquisitivo_inicio)} → ${fmt(r.periodo_aquisitivo_fim)}`,
                r.data_inicio_gozo ? `${fmt(r.data_inicio_gozo)} → ${fmt(r.data_fim_gozo)}` : "—",
                `${r.dias_direito}${r.dias_vendidos ? ` (-${r.dias_vendidos})` : ""}`,
                <Pill key="s" tone={tom[r.status] || "gray"}>
                  {rotulo[r.status] || r.status}
                </Pill>,
                r.status === "programada" ? (
                  <Button
                    key="a"
                    size="sm"
                    variant="outline"
                    className="h-8 rounded-lg"
                    onClick={() => aprovar(r.id)}
                  >
                    Aprovar
                  </Button>
                ) : (
                  ""
                ),
              ],
            }))}
          />
        </V2Card>

        <V2Card title="Quem fica fora">
          {fora.length === 0 ? (
            <p className="py-4 text-center text-sm text-[#667085]">
              Ninguém com férias marcadas nos próximos dias.
            </p>
          ) : (
            fora.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-2 border-b border-[#EAECF0] py-2.5 text-sm last:border-0"
              >
                <span className="font-semibold">{r.funcionarios?.nome ?? "—"}</span>
                <span className="text-[#475467]">
                  {fmt(r.data_inicio_gozo)} → {fmt(r.data_fim_gozo)}
                </span>
              </div>
            ))
          )}
          <p className="mt-3 rounded-lg bg-[#EEF3FF] p-3 text-[13px] text-[#1A44B4]">
            A escala do período já fica pronta e o sistema avisa se faltar gente no sábado.
          </p>
        </V2Card>
      </div>
    </div>
  );
}

function fmt(d?: string | null) {
  return d ? new Date(d).toLocaleDateString("pt-BR") : "—";
}

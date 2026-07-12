/**
 * VENDY360-DOC — Advertências
 * Arquivo: src/routes/app/rh/advertencias.tsx
 *
 * Registro de advertências e suspensões.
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
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertTriangle, Plus, FileText } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/rh/advertencias")({ component: AdvertenciasPage });

function AdvertenciasPage() {
  const { tenantId } = useTenant();
  const [rows, setRows] = useState<any[]>([]);
  const [funcs, setFuncs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    funcionario_id: "",
    tipo: "verbal",
    motivo: "",
    descricao: "",
    data_ocorrencia: "",
    suspensao_dias: 0,
  });
  const [file, setFile] = useState<File | null>(null);

  async function load() {
    if (!tenantId) return;
    const [f, fu] = await Promise.all([
      supabase
        .from("funcionario_advertencias")
        .select("*, funcionarios(nome)")
        .eq("tenant_id", tenantId)
        .order("data_advertencia", { ascending: false }),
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
    if (!tenantId || !form.funcionario_id || !form.motivo || !form.data_ocorrencia)
      return toast.error("Funcionário, motivo e data obrigatórios");

    let documento_url: string | null = null;
    if (file) {
      const path = `${tenantId}/advertencias/${Date.now()}-${file.name}`;
      const { error: upErr } = await supabase.storage.from("documentos").upload(path, file);
      if (upErr) {
        toast.error("Falha no upload: " + upErr.message);
        return;
      }
      documento_url = path;
    }

    const { error } = await supabase.from("funcionario_advertencias").insert({
      tenant_id: tenantId,
      funcionario_id: form.funcionario_id,
      tipo: form.tipo,
      motivo: form.motivo,
      descricao: form.descricao || null,
      data_ocorrencia: form.data_ocorrencia,
      suspensao_dias: form.tipo === "suspensao" ? form.suspensao_dias : 0,
      documento_url,
    });
    if (error) return toast.error(error.message);
    toast.success("Advertência registrada");
    setOpen(false);
    setForm({
      funcionario_id: "",
      tipo: "verbal",
      motivo: "",
      descricao: "",
      data_ocorrencia: "",
      suspensao_dias: 0,
    });
    setFile(null);
    load();
  }

  async function marcarCiencia(id: string) {
    await supabase
      .from("funcionario_advertencias")
      .update({ ciencia_funcionario: true })
      .eq("id", id);
    toast.success("Ciência registrada");
    load();
  }

  const tipoCor: Record<string, string> = {
    verbal: "bg-amber-100 text-amber-700",
    escrita: "bg-orange-100 text-orange-700",
    suspensao: "bg-rose-100 text-rose-700",
    justa_causa: "bg-red-200 text-red-900",
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-black flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-rose-600" /> Advertências
          </h1>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Nova Advertência
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Registrar advertência</DialogTitle>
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
                  <Label>Tipo</Label>
                  <Select
                    value={form.tipo}
                    onValueChange={(v) => setForm((f) => ({ ...f, tipo: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="verbal">Verbal</SelectItem>
                      <SelectItem value="escrita">Escrita</SelectItem>
                      <SelectItem value="suspensao">Suspensão</SelectItem>
                      <SelectItem value="justa_causa">Justa causa</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Data da ocorrência</Label>
                  <Input
                    type="date"
                    value={form.data_ocorrencia}
                    onChange={(e) => setForm((f) => ({ ...f, data_ocorrencia: e.target.value }))}
                  />
                </div>
              </div>
              {form.tipo === "suspensao" && (
                <div>
                  <Label>Dias de suspensão</Label>
                  <Input
                    type="number"
                    value={form.suspensao_dias}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, suspensao_dias: Number(e.target.value) }))
                    }
                  />
                </div>
              )}
              <div>
                <Label>Motivo</Label>
                <Input
                  value={form.motivo}
                  onChange={(e) => setForm((f) => ({ ...f, motivo: e.target.value }))}
                  placeholder="Ex: Atraso reiterado"
                />
              </div>
              <div>
                <Label>Descrição</Label>
                <Textarea
                  rows={4}
                  value={form.descricao}
                  onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
                  placeholder="Detalhamento do ocorrido…"
                />
              </div>
              <div>
                <Label>Documento assinado (PDF/imagem)</Label>
                <Input
                  type="file"
                  accept="application/pdf,image/*"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button onClick={salvar}>Registrar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Histórico</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Funcionário</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Motivo</TableHead>
                <TableHead>Doc</TableHead>
                <TableHead>Ciência</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-slate-400 py-8">
                    Sem advertências registradas.
                  </TableCell>
                </TableRow>
              )}
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-sm">
                    {new Date(r.data_advertencia).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell className="font-medium">{r.funcionarios?.nome ?? "—"}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={tipoCor[r.tipo] || ""}>
                      {r.tipo}
                      {r.suspensao_dias ? ` (${r.suspensao_dias}d)` : ""}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm">{r.motivo}</TableCell>
                  <TableCell>
                    {r.documento_url ? <FileText className="w-4 h-4 text-indigo-500" /> : "—"}
                  </TableCell>
                  <TableCell>
                    {r.ciencia_funcionario ? (
                      <Badge className="bg-emerald-100 text-emerald-700" variant="secondary">
                        Sim
                      </Badge>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => marcarCiencia(r.id)}>
                        Marcar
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

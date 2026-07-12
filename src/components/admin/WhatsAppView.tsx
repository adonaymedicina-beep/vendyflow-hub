/**
 * VENDY360-DOC — Admin · WhatsApp (Z-API)
 * Arquivo: src/components/admin/WhatsAppView.tsx
 *
 * Aba do painel /admin onde o super admin cadastra/atualiza as credenciais
 * Z-API de cada tenant. O lojista NÃO digita tokens — ele apenas escaneia
 * o QR Code (feito via AnyDesk no painel da Z-API pela equipe Vendy360).
 */

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  listarTenantsZapi,
  listarLojasDoTenant,
  salvarZapiTenant,
  removerZapiTenant,
  testarStatusZapi,
} from "@/lib/admin/zapi-admin.functions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Smartphone,
  Search,
  Settings as SettingsIcon,
  Trash2,
  Activity,
  Plus,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

type Row = {
  id: string;
  store_name: string;
  slug: string;
  plan: string | null;
  status: string | null;
  zapi: any | null;
};

export function WhatsAppView() {
  const qc = useQueryClient();
  const fnList = useServerFn(listarTenantsZapi);
  const fnLojas = useServerFn(listarLojasDoTenant);
  const fnSave = useServerFn(salvarZapiTenant);
  const fnDelete = useServerFn(removerZapiTenant);
  const fnStatus = useServerFn(testarStatusZapi);

  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["admin-zapi-tenants"],
    queryFn: () => fnList(),
  });

  const filtered = (rows as Row[]).filter(
    (r) =>
      r.store_name?.toLowerCase().includes(search.toLowerCase()) ||
      r.slug?.toLowerCase().includes(search.toLowerCase()),
  );

  const del = useMutation({
    mutationFn: (id: string) => fnDelete({ data: { id } }),
    onSuccess: () => {
      toast.success("Configuração removida");
      qc.invalidateQueries({ queryKey: ["admin-zapi-tenants"] });
    },
    onError: (e: any) => toast.error(e?.message || "Falha ao remover"),
  });

  const test = useMutation({
    mutationFn: (id: string) => fnStatus({ data: { id } }),
    onSuccess: (r: any) => {
      if (r.ok) toast.success(`Z-API respondeu: ${JSON.stringify(r.body).slice(0, 120)}`);
      else toast.error(`Status ${r.status}: ${JSON.stringify(r.body).slice(0, 120)}`);
    },
    onError: (e: any) => toast.error(e?.message || "Falha"),
  });

  return (
    <div className="space-y-6">
      <header className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-3">
            <Smartphone className="w-7 h-7 text-blue-600" /> WhatsApp · Z-API
          </h1>
          <p className="text-slate-500 text-sm font-bold mt-1">
            Cadastre as credenciais Z-API de cada assinante. O lojista apenas escaneia o QR Code.
          </p>
        </div>
        <div className="relative w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Buscar tenant..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
      </header>

      {isLoading && <p className="text-sm text-slate-500">Carregando...</p>}

      <div className="grid gap-3">
        {filtered.map((r) => (
          <Card key={r.id} className="border-slate-100">
            <CardContent className="p-5 flex flex-wrap items-center gap-4">
              <div className="flex-1 min-w-[200px]">
                <div className="flex items-center gap-2">
                  <p className="font-black text-slate-900">{r.store_name}</p>
                  <Badge variant="outline" className="text-[10px]">
                    {r.plan || "—"}
                  </Badge>
                  <Badge
                    variant={r.status === "active" ? "default" : "secondary"}
                    className="text-[10px]"
                  >
                    {r.status || "—"}
                  </Badge>
                </div>
                <p className="text-xs text-slate-400 font-mono mt-0.5">{r.slug}</p>
              </div>

              <div className="min-w-[180px]">
                {r.zapi ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                    <div>
                      <p className="text-xs font-black text-slate-700">
                        {r.zapi.numero_whatsapp || "Sem número"}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">{r.zapi.instance_id}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-slate-400">
                    <XCircle className="w-4 h-4" />
                    <span className="text-xs font-bold">Sem configuração</span>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                {r.zapi && (
                  <>
                    <Button size="sm" variant="outline" onClick={() => test.mutate(r.zapi.id)}>
                      <Activity className="w-3.5 h-3.5 mr-1" /> Testar
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 hover:text-red-700"
                      onClick={() => {
                        if (confirm("Remover configuração Z-API deste tenant?"))
                          del.mutate(r.zapi.id);
                      }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </>
                )}
                <Button size="sm" onClick={() => setEditing(r)}>
                  {r.zapi ? (
                    <>
                      <SettingsIcon className="w-3.5 h-3.5 mr-1" />
                      Editar
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Configurar
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
        {!isLoading && filtered.length === 0 && (
          <Card>
            <CardContent className="py-10 text-center text-sm text-slate-500">
              Nenhum tenant encontrado.
            </CardContent>
          </Card>
        )}
      </div>

      {editing && (
        <EditDialog
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            qc.invalidateQueries({ queryKey: ["admin-zapi-tenants"] });
          }}
          fnLojas={fnLojas}
          fnSave={fnSave}
        />
      )}
    </div>
  );
}

function EditDialog({
  row,
  onClose,
  onSaved,
  fnLojas,
  fnSave,
}: {
  row: Row;
  onClose: () => void;
  onSaved: () => void;
  fnLojas: any;
  fnSave: any;
}) {
  const z = row.zapi;
  const [form, setForm] = useState({
    loja_id: z?.loja_id || "",
    instance_id: z?.instance_id || "",
    token: z?.token || "",
    client_token: z?.client_token || "",
    numero_whatsapp: z?.numero_whatsapp || "",
    modo: (z?.modo || "ambos") as "vendas" | "atendimento" | "ambos",
    ia_ativa: z?.ia_ativa ?? true,
    is_active: z?.is_active ?? true,
  });
  const [saving, setSaving] = useState(false);

  const { data: lojas = [] } = useQuery({
    queryKey: ["admin-zapi-lojas", row.id],
    queryFn: () => fnLojas({ data: { tenant_id: row.id } }),
  });

  async function save() {
    if (!form.loja_id) return toast.error("Selecione uma loja");
    if (!form.instance_id || !form.token || !form.client_token) {
      return toast.error("Instance ID, Token e Client-Token são obrigatórios");
    }
    setSaving(true);
    try {
      await fnSave({ data: { tenant_id: row.id, ...form } });
      toast.success("Configuração salva!");
      onSaved();
    } catch (e: any) {
      toast.error(e?.message || "Falha ao salvar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Z-API · {row.store_name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <Label>Loja vinculada *</Label>
            <Select value={form.loja_id} onValueChange={(v) => setForm({ ...form, loja_id: v })}>
              <SelectTrigger>
                <SelectValue placeholder="Selecionar loja" />
              </SelectTrigger>
              <SelectContent>
                {(lojas as any[]).map((l) => (
                  <SelectItem key={l.id} value={l.id}>
                    {l.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Instance ID *</Label>
            <Input
              value={form.instance_id}
              onChange={(e) => setForm({ ...form, instance_id: e.target.value })}
              placeholder="3D...."
            />
          </div>
          <div>
            <Label>Token *</Label>
            <Input
              value={form.token}
              onChange={(e) => setForm({ ...form, token: e.target.value })}
              placeholder="Token da instância"
            />
          </div>
          <div>
            <Label>Client-Token (segurança) *</Label>
            <Input
              value={form.client_token}
              onChange={(e) => setForm({ ...form, client_token: e.target.value })}
              placeholder="F....."
            />
          </div>
          <div>
            <Label>Número WhatsApp (opcional)</Label>
            <Input
              value={form.numero_whatsapp}
              onChange={(e) => setForm({ ...form, numero_whatsapp: e.target.value })}
              placeholder="5511999999999"
            />
          </div>

          <div>
            <Label>Modo de operação</Label>
            <Select value={form.modo} onValueChange={(v: any) => setForm({ ...form, modo: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ambos">Vendas + Atendimento</SelectItem>
                <SelectItem value="vendas">Apenas Vendas</SelectItem>
                <SelectItem value="atendimento">Apenas Atendimento</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between border rounded-lg p-3">
            <div>
              <p className="text-sm font-bold">IA Lu-Bot ativa</p>
              <p className="text-xs text-slate-500">Responde automaticamente neste número</p>
            </div>
            <Switch
              checked={form.ia_ativa}
              onCheckedChange={(v) => setForm({ ...form, ia_ativa: v })}
            />
          </div>
          <div className="flex items-center justify-between border rounded-lg p-3">
            <div>
              <p className="text-sm font-bold">Instância ativa</p>
              <p className="text-xs text-slate-500">Desative para suspender o atendimento</p>
            </div>
            <Switch
              checked={form.is_active}
              onCheckedChange={(v) => setForm({ ...form, is_active: v })}
            />
          </div>

          <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-xs text-blue-900">
            <strong>Webhook para colar na Z-API:</strong>
            <code className="block mt-1 break-all font-mono text-[10px]">
              {typeof window !== "undefined" ? window.location.origin : ""}
              /api/public/whatsapp/webhook
            </code>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

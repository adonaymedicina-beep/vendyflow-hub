/**
 * VENDY360-DOC — Configurações — Lojas
 * Arquivo: src/routes/app/configuracoes.lojas.tsx
 *
 * Cadastro de filiais/lojas do tenant.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { IconBuilding, IconPlus, IconPencil, IconTrash, IconStar, IconLock } from "@tabler/icons-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/configuracoes/lojas")({
  component: LojasPage,
});

type Loja = {
  id: string;
  tenant_id: string;
  nome: string;
  slug: string;
  ativa: boolean;
  is_principal: boolean;
  telefone_contato: string | null;
  cnpj_especifico: string | null;
  endereco: any;
  created_at: string;
};

function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 50);
}

function LojasPage() {
  const { tenantId, checkFeature } = useTenant();
  const qc = useQueryClient();
  const isMultiLoja = checkFeature("multi_loja");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Loja | null>(null);

  const { data: lojas, isLoading } = useQuery({
    queryKey: ["lojas-admin", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("lojas")
        .select("*")
        .eq("tenant_id", tenantId)
        .order("is_principal", { ascending: false })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Loja[];
    },
    enabled: !!tenantId,
  });

  const lojasList = lojas ?? [];
  const canCreateMore = isMultiLoja || lojasList.length < 1;

  const upsertMut = useMutation({
    mutationFn: async (payload: Partial<Loja> & { nome: string }) => {
      if (!tenantId) throw new Error("Sem tenant");
      const base = {
        tenant_id: tenantId,
        nome: payload.nome,
        slug: payload.slug || slugify(payload.nome),
        telefone_contato: payload.telefone_contato || null,
        cnpj_especifico: payload.cnpj_especifico || null,
        ativa: payload.ativa ?? true,
      };
      if (editing) {
        const { error } = await supabase
          .from("lojas")
          .update(base)
          .eq("id", editing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("lojas").insert({
          ...base,
          is_principal: lojasList.length === 0,
        });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lojas-admin", tenantId] });
      qc.invalidateQueries({ queryKey: ["lojas", tenantId] });
      toast.success(editing ? "Loja atualizada" : "Loja cadastrada");
      setDialogOpen(false);
      setEditing(null);
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao salvar"),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("lojas").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lojas-admin", tenantId] });
      qc.invalidateQueries({ queryKey: ["lojas", tenantId] });
      toast.success("Loja removida");
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao remover"),
  });

  const setPrincipalMut = useMutation({
    mutationFn: async (id: string) => {
      if (!tenantId) throw new Error("Sem tenant");
      await supabase
        .from("lojas")
        .update({ is_principal: false })
        .eq("tenant_id", tenantId);
      const { error } = await supabase
        .from("lojas")
        .update({ is_principal: true })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lojas-admin", tenantId] });
      qc.invalidateQueries({ queryKey: ["lojas", tenantId] });
      toast.success("Loja principal definida");
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Minhas Lojas</h1>
          <p className="text-sm text-muted-foreground font-medium">
            Gerencie suas unidades, estoques e configurações por loja.
          </p>
        </div>
        <Dialog
          open={dialogOpen}
          onOpenChange={(o) => {
            setDialogOpen(o);
            if (!o) setEditing(null);
          }}
        >
          <DialogTrigger asChild>
            <Button disabled={!canCreateMore} className="gap-2">
              <IconPlus size={16} />
              Nova Loja
            </Button>
          </DialogTrigger>
          <LojaDialog
            editing={editing}
            onSubmit={(payload) => upsertMut.mutate(payload)}
            isSaving={upsertMut.isPending}
          />
        </Dialog>
      </div>

      {!isMultiLoja && lojasList.length >= 1 && (
        <Card className="border-amber-200 bg-amber-50 dark:bg-amber-950/20">
          <CardContent className="p-4 flex items-center gap-3">
            <IconLock className="text-amber-600 shrink-0" size={20} />
            <div className="text-sm">
              <strong>Multi-loja é exclusivo do plano Empresarial.</strong>{" "}
              Faça upgrade para cadastrar mais unidades.
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {isLoading && (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        )}
        {!isLoading && lojasList.length === 0 && (
          <Card className="col-span-full">
            <CardContent className="p-12 text-center">
              <IconBuilding className="mx-auto text-muted-foreground mb-3" size={48} />
              <p className="font-semibold mb-1">Nenhuma loja cadastrada</p>
              <p className="text-sm text-muted-foreground mb-4">
                Cadastre sua primeira loja para começar.
              </p>
              <Button onClick={() => setDialogOpen(true)}>
                <IconPlus className="mr-2" size={16} />
                Cadastrar loja
              </Button>
            </CardContent>
          </Card>
        )}
        {lojasList.map((loja) => (
          <Card key={loja.id} className="relative">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <IconBuilding className="text-primary" size={20} />
                  </div>
                  <div>
                    <CardTitle className="text-base">{loja.nome}</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {loja.slug}
                    </p>
                  </div>
                </div>
                {loja.is_principal && (
                  <Badge variant="secondary" className="gap-1">
                    <IconStar size={12} /> Principal
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              {loja.telefone_contato && (
                <p>
                  <span className="text-muted-foreground">Telefone:</span>{" "}
                  {loja.telefone_contato}
                </p>
              )}
              {loja.cnpj_especifico && (
                <p>
                  <span className="text-muted-foreground">CNPJ:</span>{" "}
                  {loja.cnpj_especifico}
                </p>
              )}
              <Badge
                variant={loja.ativa ? "default" : "outline"}
                className="text-xs"
              >
                {loja.ativa ? "Ativa" : "Inativa"}
              </Badge>

              <div className="flex gap-2 pt-2 border-t">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEditing(loja);
                    setDialogOpen(true);
                  }}
                >
                  <IconPencil className="mr-1" size={12} /> Editar
                </Button>
                {!loja.is_principal && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setPrincipalMut.mutate(loja.id)}
                  >
                    <IconStar className="mr-1" size={12} /> Principal
                  </Button>
                )}
                {!loja.is_principal && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => {
                      if (confirm(`Remover loja "${loja.nome}"?`))
                        deleteMut.mutate(loja.id);
                    }}
                  >
                    <IconTrash size={12} />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function LojaDialog({
  editing,
  onSubmit,
  isSaving,
}: {
  editing: Loja | null;
  onSubmit: (p: any) => void;
  isSaving: boolean;
}) {
  const [nome, setNome] = useState(editing?.nome ?? "");
  const [telefone, setTelefone] = useState(editing?.telefone_contato ?? "");
  const [cnpj, setCnpj] = useState(editing?.cnpj_especifico ?? "");

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{editing ? "Editar loja" : "Nova loja"}</DialogTitle>
      </DialogHeader>
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label>Nome da loja *</Label>
          <Input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex: Filial Centro"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Telefone</Label>
          <Input
            value={telefone}
            onChange={(e) => setTelefone(e.target.value)}
            placeholder="(11) 99999-9999"
          />
        </div>
        <div className="space-y-1.5">
          <Label>CNPJ específico (opcional)</Label>
          <Input
            value={cnpj}
            onChange={(e) => setCnpj(e.target.value)}
            placeholder="00.000.000/0001-00"
          />
        </div>
      </div>
      <DialogFooter>
        <Button
          disabled={!nome.trim() || isSaving}
          onClick={() =>
            onSubmit({
              nome: nome.trim(),
              telefone_contato: telefone.trim(),
              cnpj_especifico: cnpj.trim(),
            })
          }
        >
          {isSaving ? "Salvando..." : editing ? "Salvar" : "Cadastrar"}
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

/**
 * VENDY360-DOC — Configurações — Lojas
 * Arquivo: src/routes/app/configuracoes.lojas.tsx
 *
 * Cadastro de filiais/lojas do tenant.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, V2Card } from "@/components/layout/v2";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Lock } from "lucide-react";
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
        const { error } = await supabase.from("lojas").update(base).eq("id", editing.id);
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
      await supabase.from("lojas").update({ is_principal: false }).eq("tenant_id", tenantId);
      const { error } = await supabase.from("lojas").update({ is_principal: true }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lojas-admin", tenantId] });
      qc.invalidateQueries({ queryKey: ["lojas", tenantId] });
      toast.success("Loja principal definida");
    },
  });

  const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
  const { data: rede } = useQuery({
    queryKey: ["lojas-rede", tenantId, inicioMes],
    enabled: !!tenantId,
    queryFn: async () => {
      const [{ data: prods }, { data: vendas }, { count: equipe }] = await Promise.all([
        supabase
          .from("produtos")
          .select("loja_id, produto_variantes(estoque)")
          .eq("tenant_id", tenantId!)
          .eq("ativo", true)
          .limit(5000),
        supabase
          .from("vendas")
          .select("loja_id, total, status")
          .eq("tenant_id", tenantId!)
          .gte("created_at", inicioMes)
          .limit(5000),
        supabase
          .from("funcionarios")
          .select("id", { count: "exact", head: true })
          .eq("tenant_id", tenantId!)
          .eq("status", "ativo"),
      ]);
      return {
        prods: (prods ?? []) as any[],
        vendas: (vendas ?? []) as any[],
        equipe: equipe ?? 0,
      };
    },
  });

  const principalId = lojasList.find((l) => l.is_principal)?.id ?? lojasList[0]?.id;
  const estoquePorLoja = (id: string) =>
    (rede?.prods ?? [])
      .filter((p) => (p.loja_id ?? principalId) === id)
      .reduce(
        (n, p) =>
          n + (p.produto_variantes ?? []).reduce((m: number, v: any) => m + (v.estoque ?? 0), 0),
        0,
      );
  const vendasPorLoja = (id: string) =>
    (rede?.vendas ?? [])
      .filter((v) => v.status !== "cancelada" && (v.loja_id ?? principalId) === id)
      .reduce((n, v) => n + (v.total ?? 0), 0);
  const totalRede = lojasList.reduce((n, l) => n + vendasPorLoja(l.id), 0);
  const comVendas = lojasList.filter((l) => vendasPorLoja(l.id) > 0).length;
  const melhor = [...lojasList].sort((a, b) => vendasPorLoja(b.id) - vendasPorLoja(a.id))[0];
  const brl = (c: number) =>
    (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Lojas"
        sub="Mais de uma loja na mesma conta, cada uma com seu estoque."
        actions={
          <Dialog
            open={dialogOpen}
            onOpenChange={(o) => {
              setDialogOpen(o);
              if (!o) setEditing(null);
            }}
          >
            <DialogTrigger asChild>
              <Button
                disabled={!canCreateMore}
                className="h-10 rounded-lg bg-[#1A56DB] font-semibold hover:bg-[#1A44B4]"
              >
                Nova loja
              </Button>
            </DialogTrigger>
            <LojaDialog
              key={editing?.id ?? "nova"}
              editing={editing}
              onSubmit={(payload) => upsertMut.mutate(payload)}
              isSaving={upsertMut.isPending}
            />
          </Dialog>
        }
      />

      {!isMultiLoja && lojasList.length >= 1 && (
        <div className="flex items-center gap-3 rounded-lg bg-[#FFFAEB] px-4 py-3 text-sm text-[#B54708]">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            <b>Multi-loja é exclusivo do plano Empresarial.</b> Faça upgrade para cadastrar mais
            unidades.
          </span>
        </div>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <V2Card
          title="Lojas da conta"
          right={`${lojasList.length} ${lojasList.length === 1 ? "loja" : "lojas"}`}
        >
          {isLoading ? (
            <p className="py-4 text-sm text-[#667085]">Carregando…</p>
          ) : lojasList.length === 0 ? (
            <p className="py-4 text-sm text-[#667085]">
              Nenhuma loja cadastrada. Use “Nova loja” para começar.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-[#667085]">
                  <th className="pb-2 font-normal">Loja</th>
                  <th className="pb-2 font-normal">Cidade</th>
                  <th className="pb-2 font-normal">Equipe</th>
                  <th className="pb-2 font-normal">Estoque</th>
                  <th className="pb-2" />
                </tr>
              </thead>
              <tbody>
                {lojasList.map((loja) => (
                  <tr key={loja.id} className="border-t border-[#EAECF0]">
                    <td className="py-2.5 font-medium text-[#101828]">
                      {loja.nome}
                      {loja.is_principal && (
                        <span className="ml-2 rounded-full bg-[#EEF3FF] px-2 py-0.5 text-xs font-semibold text-[#1A44B4]">
                          Principal
                        </span>
                      )}
                      {!loja.ativa && <span className="ml-2 text-xs text-[#667085]">inativa</span>}
                    </td>
                    <td className="py-2.5 text-[#475467]">{loja.endereco?.cidade ?? "—"}</td>
                    <td className="py-2.5 text-[#475467]">
                      {lojasList.length === 1 ? (rede?.equipe ?? "—") : "—"}
                    </td>
                    <td className="py-2.5 text-[#475467]">
                      {rede ? `${estoquePorLoja(loja.id)} peças` : "—"}
                    </td>
                    <td className="space-x-3 py-2.5 text-right text-[13px]">
                      <button
                        type="button"
                        className="font-medium text-[#1A56DB] hover:underline"
                        onClick={() => {
                          setEditing(loja);
                          setDialogOpen(true);
                        }}
                      >
                        Editar
                      </button>
                      {!loja.is_principal && (
                        <>
                          <button
                            type="button"
                            className="font-medium text-[#1A56DB] hover:underline"
                            onClick={() => setPrincipalMut.mutate(loja.id)}
                          >
                            Tornar principal
                          </button>
                          <button
                            type="button"
                            className="font-medium text-[#B42318] hover:underline"
                            onClick={() => {
                              if (confirm(`Remover loja "${loja.nome}"?`))
                                deleteMut.mutate(loja.id);
                            }}
                          >
                            Remover
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </V2Card>

        <V2Card title="Visão da rede">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[#E4E7EC] bg-[#E4E7EC]">
            <div className="bg-white px-3.5 py-3">
              <div className="text-[13px] text-[#475467]">Vendas do mês</div>
              <div className="text-lg font-semibold text-[#101828]">{brl(totalRede)}</div>
              <div className="text-xs text-[#667085]">
                {comVendas} {comVendas === 1 ? "loja" : "lojas"}
              </div>
            </div>
            <div className="bg-white px-3.5 py-3">
              <div className="text-[13px] text-[#475467]">Melhor loja</div>
              <div className="truncate text-lg font-semibold text-[#101828]">
                {melhor && totalRede > 0 ? melhor.nome : "—"}
              </div>
              <div className="text-xs text-[#667085]">
                {melhor && totalRede > 0
                  ? `${Math.round((vendasPorLoja(melhor.id) / totalRede) * 100)}% das vendas`
                  : "sem vendas no mês"}
              </div>
            </div>
          </div>
          <div className="mt-3 rounded-lg bg-[#EEF3FF] px-3 py-2.5 text-xs text-[#1A44B4]">
            Estoque, clientes e equipe de cada loja ficam separados. A dona vê tudo, a gerente só a
            loja dela.
          </div>
        </V2Card>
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

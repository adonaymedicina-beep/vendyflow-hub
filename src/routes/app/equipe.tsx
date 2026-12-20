/**
 * VENDY360-DOC — Equipe e Permissões
 * Arquivo: src/routes/app/equipe.tsx
 *
 * Convites de usuários, atribuição de papéis (roles).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { PageHeader, V2Card, Pill, GridTable } from "@/components/layout/v2";
import { can, type Resource } from "@/lib/permissions";
import { createFileRoute } from "@tanstack/react-router";
import {
  ShieldCheck,
  Check,
  UserPlus,
  Search,
  Lock,
  Shield,
  Mail,
  UserCog,
  MoreVertical,
  Loader2,
  Trash2,
} from "lucide-react";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { inviteTeamMember } from "@/lib/team-invite.functions";
import { deactivateTeamMember } from "@/lib/team-admin.functions";

import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/equipe")({
  component: Equipe,
});

const ROLE_MAP: Record<string, { label: string; color: string; Icon: any }> = {
  admin: { label: "Administrador", color: "bg-red-100 text-red-600", Icon: Shield },
  gerente: { label: "Gerente", color: "bg-blue-100 text-blue-600", Icon: UserCog },
  vendedor: { label: "Vendedor", color: "bg-emerald-100 text-emerald-600", Icon: ShieldCheck },
  caixa: { label: "Caixa", color: "bg-amber-100 text-amber-600", Icon: Lock },
};

function Equipe() {
  const { tenantId } = useTenant();
  const queryClient = useQueryClient();
  const invite = useServerFn(inviteTeamMember);
  const deactivate = useServerFn(deactivateTeamMember);

  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"admin" | "gerente" | "vendedor" | "caixa">("vendedor");
  const [comissao, setComissao] = useState("5");

  const { data: membros, isLoading } = useQuery({
    queryKey: ["tenant_members", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("tenant_members")
        .select("id, user_id, role, nome, avatar_url, ativo, created_at, comissao_percentual")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!tenantId,
  });

  const inviteMutation = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("Sem tenant");
      return invite({
        data: { tenantId, nome, email, role, comissao: Number(comissao) || 5 },
      });
    },
    onSuccess: () => {
      toast.success("Convite enviado");
      queryClient.invalidateQueries({ queryKey: ["tenant_members"] });
      setOpen(false);
      setNome("");
      setEmail("");
      setRole("vendedor");
      setComissao("5");
    },
    onError: (e: any) => toast.error(e.message || "Erro ao convidar"),
  });

  const roleMutation = useMutation({
    mutationFn: async ({ id, newRole }: { id: string; newRole: string }) => {
      const { error } = await supabase
        .from("tenant_members")
        .update({ role: newRole })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenant_members"] });
      toast.success("Cargo atualizado");
    },
    onError: (e: any) => toast.error(e.message || "Erro"),
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      // Soft-delete + revogação global da sessão do alvo via Admin API.
      // Sem isso, o JWT em uso continua válido até expirar.
      await deactivate({ data: { memberId: id } });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tenant_members"] });
      toast.success("Membro removido e sessão encerrada");
    },
    onError: (e: any) => toast.error(e.message || "Erro"),
  });

  const filtered = useMemo(() => {
    const list = membros ?? [];
    if (!search) return list;
    const q = search.toLowerCase();
    return list.filter((m: any) => m.nome?.toLowerCase().includes(q));
  }, [membros, search]);

  const AREAS: [string, Resource[]][] = [
    ["Vender e usar o caixa", ["pdv", "caixa"]],
    ["Ver e editar produtos", ["produtos", "estoque.escrita"]],
    ["Ver clientes", ["crm"]],
    ["Dinheiro e relatórios", ["financeiro.dashboard"]],
    ["Equipe e folha", ["rh.folha"]],
    ["Configurações e plano", ["configuracoes", "assinatura"]],
  ];
  const FUNCOES = ["admin", "gerente", "vendedor", "caixa"] as const;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Acessos"
        sub="Quem enxerga e faz o quê, sem entregar a chave de tudo."
        actions={
          <Button
            onClick={() => setOpen(true)}
            className="h-10 gap-2 rounded-lg text-white"
            style={{ background: "#1A56DB" }}
          >
            <UserPlus className="h-4 w-4" /> Convidar
          </Button>
        }
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <V2Card title="O que cada função pode fazer">
          <GridTable
            cols={[
              ["Área", "1.3fr"],
              ["Dona", "80px"],
              ["Gerente", "80px"],
              ["Vendedora", "90px"],
              ["Caixa", "70px"],
            ]}
            rows={AREAS.map(([nome, recursos]) => ({
              key: nome,
              cells: [
                nome,
                ...FUNCOES.map((fn) =>
                  recursos.every((r) => can(fn, r)) ? (
                    <Check key={fn} className="h-4 w-4 text-[#067647]" strokeWidth={2.4} />
                  ) : (
                    <span key={fn} className="text-[#98A2B3]">
                      —
                    </span>
                  ),
                ),
              ],
            }))}
          />
        </V2Card>

        <V2Card
          title="Pessoas com acesso"
          right={`${filtered.length} ${filtered.length === 1 ? "pessoa" : "pessoas"}`}
        >
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98A2B3]" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome..."
              className="h-10 rounded-lg pl-9"
            />
          </div>
          {isLoading ? (
            <div className="flex items-center justify-center p-10 text-[#98A2B3]">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : filtered.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#667085]">Nenhum membro encontrado.</p>
          ) : (
            filtered.map((m: any) => {
              const r = ROLE_MAP[m.role] ?? ROLE_MAP.vendedor;
              return (
                <div
                  key={m.id}
                  className="flex items-center gap-3 border-b border-[#EAECF0] py-2.5 last:border-0"
                >
                  <div className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-sm font-semibold text-[#1A44B4]">
                    {(m.nome ?? "?")[0]?.toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{m.nome ?? "Sem nome"}</div>
                    <div className="text-xs text-[#667085]">
                      Comissão {m.comissao_percentual ?? 5}%{m.ativo ? "" : " · inativo"}
                    </div>
                  </div>
                  <Pill tone="blue">{r.label}</Pill>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-[#667085]">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {(["admin", "gerente", "vendedor", "caixa"] as const).map((newRole) => (
                        <DropdownMenuItem
                          key={newRole}
                          disabled={m.role === newRole}
                          onClick={() => roleMutation.mutate({ id: m.id, newRole })}
                        >
                          Definir como {ROLE_MAP[newRole].label}
                        </DropdownMenuItem>
                      ))}
                      <DropdownMenuItem
                        className="text-red-600"
                        onClick={() => removeMutation.mutate(m.id)}
                      >
                        <Trash2 className="mr-2 h-3.5 w-3.5" /> Remover
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              );
            })
          )}
        </V2Card>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Convidar Membro</DialogTitle>
            <DialogDescription>O membro receberá um e-mail de convite.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-xs font-bold text-slate-500 mb-1 block">Nome</label>
              <Input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Juliana"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 mb-1 block">E-mail</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@exemplo.com"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 mb-1 block">Cargo</label>
              <Select value={role} onValueChange={(v) => setRole(v as any)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Administrador</SelectItem>
                  <SelectItem value="gerente">Gerente</SelectItem>
                  <SelectItem value="vendedor">Vendedor</SelectItem>
                  <SelectItem value="caixa">Caixa</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 mb-1 block">Comissão (%)</label>
              <Input
                type="number"
                min={0}
                max={100}
                value={comissao}
                onChange={(e) => setComissao(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => inviteMutation.mutate()}
              disabled={inviteMutation.isPending || !email || !nome}
              className="bg-slate-900 hover:bg-slate-800 text-white"
            >
              {inviteMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Enviar Convite"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

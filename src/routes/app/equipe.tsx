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

import { createFileRoute } from "@tanstack/react-router";
import {
  ShieldCheck,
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

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-600">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Equipe & Acessos</h1>
          </div>
        </div>
        <Button
          onClick={() => setOpen(true)}
          className="bg-slate-900 hover:bg-slate-800 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-slate-200"
        >
          <UserPlus className="w-5 h-5" /> Convidar Membro
        </Button>
      </div>

      <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
        <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
          <div className="relative w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nome..."
              className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl"
            />
          </div>
          <Badge variant="outline" className="font-bold border-slate-100">
            {filtered.length} membros
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[500px]">
            {isLoading ? (
              <div className="p-12 flex items-center justify-center text-slate-400">
                <Loader2 className="w-5 h-5 animate-spin" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-12 text-center text-sm font-bold text-slate-400">
                Nenhum membro encontrado.
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {filtered.map((m: any) => {
                  const r = ROLE_MAP[m.role] ?? ROLE_MAP.vendedor;
                  const Icon = r.Icon;
                  return (
                    <div
                      key={m.id}
                      className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black">
                          {(m.nome ?? "?")[0]?.toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-black text-slate-900 flex items-center gap-2">
                            {m.nome ?? "Sem nome"}
                            <Badge
                              className={cn(
                                "font-black text-[9px] uppercase tracking-widest px-2 py-0.5 border-none flex items-center gap-1",
                                r.color,
                              )}
                            >
                              <Icon className="w-3 h-3" /> {r.label}
                            </Badge>
                          </h4>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                            Comissão: {m.comissao_percentual ?? 5}%
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <Badge
                          className={cn(
                            "font-black text-[10px] uppercase tracking-widest px-3 py-1 border-none",
                            m.ativo
                              ? "bg-emerald-100 text-emerald-600"
                              : "bg-slate-100 text-slate-400",
                          )}
                        >
                          {m.ativo ? "ativo" : "inativo"}
                        </Badge>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-10 w-10 text-slate-400"
                            >
                              <MoreVertical className="w-4 h-4" />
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
                              <Trash2 className="w-3.5 h-3.5 mr-2" /> Remover
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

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

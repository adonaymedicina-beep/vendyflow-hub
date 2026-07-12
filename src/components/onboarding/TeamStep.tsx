/**
 * VENDY360-DOC — Etapa do Onboarding — TeamStep
 * Arquivo: src/components/onboarding/TeamStep.tsx
 *
 * Passo do wizard de onboarding pós-cadastro.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFeatureLimit } from "@/lib/plan-features";
import { inviteTeamMember } from "@/lib/team-invite.functions";
import { useOnboardingDraft } from "@/lib/onboarding-progress";

interface Props {
  tenantId: string;
  onComplete: () => void;
}

type Cargo = "vendedor" | "gerente" | "caixa";

const PRESETS: Record<Cargo, Record<string, boolean>> = {
  vendedor: {
    vendas: true,
    estoque: true,
    relatorios: false,
    clientes: false,
    financeiro: false,
    cancelar: false,
  },
  gerente: {
    vendas: true,
    estoque: true,
    relatorios: true,
    clientes: true,
    financeiro: true,
    cancelar: false,
  },
  caixa: {
    vendas: true,
    estoque: false,
    relatorios: false,
    clientes: false,
    financeiro: false,
    cancelar: false,
  },
};

const PERMS: { k: string; l: string }[] = [
  { k: "vendas", l: "Realizar vendas" },
  { k: "estoque", l: "Ver estoque" },
  { k: "relatorios", l: "Ver relatórios" },
  { k: "clientes", l: "Gerenciar clientes" },
  { k: "financeiro", l: "Acessar financeiro" },
  { k: "cancelar", l: "Cancelar vendas" },
];

export function TeamStep({ tenantId, onComplete }: Props) {
  const qc = useQueryClient();
  const { data: limit } = useFeatureLimit("usuarios_limit");
  const invite = useServerFn(inviteTeamMember);
  const [form, setForm, clearDraft] = useOnboardingDraft(tenantId, "team", {
    nome: "",
    email: "",
    cargo: "vendedor" as Cargo,
    comissao: "5",
    perms: PRESETS.vendedor,
  });
  const [inviting, setInviting] = useState(false);
  const [finishing, setFinishing] = useState(false);

  const { data: membros = [] } = useQuery({
    queryKey: ["onboarding-membros", tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tenant_members")
        .select("id, role, user_id, nome, comissao_percentual")
        .eq("tenant_id", tenantId);
      if (error) throw error;
      return data ?? [];
    },
  });

  function setCargo(c: Cargo) {
    setForm((f) => ({ ...f, cargo: c, perms: PRESETS[c] }));
  }
  function togglePerm(k: string) {
    setForm((f) => ({ ...f, perms: { ...f.perms, [k]: !f.perms[k] } }));
  }

  async function handleInvite() {
    if (!form.nome.trim() || !form.email.trim()) return toast.error("Preencha nome e e-mail");
    if (limit != null && limit !== -1 && membros.length >= limit) {
      return toast.error(`Limite de ${limit} usuários atingido no seu plano`);
    }
    setInviting(true);
    try {
      await invite({
        data: {
          tenantId,
          email: form.email.trim(),
          nome: form.nome.trim(),
          role: form.cargo,
          comissao: Number(form.comissao) || 0,
        },
      });
      toast.success("Convite enviado para " + form.email);
      clearDraft();
      setForm({ nome: "", email: "", cargo: "vendedor", comissao: "5", perms: PRESETS.vendedor });
      qc.invalidateQueries({ queryKey: ["onboarding-membros", tenantId] });
    } catch (e: any) {
      toast.error(e?.message || "Falha ao enviar convite");
    } finally {
      setInviting(false);
    }
  }

  async function handleRemove(id: string, role: string) {
    if (role === "admin") return;
    // Soft delete — preserva histórico e permite reativar. Igual ao fluxo em /app/equipe.
    const { error } = await supabase.from("tenant_members").update({ ativo: false }).eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["onboarding-membros", tenantId] });
  }

  async function handleFinish() {
    setFinishing(true);
    try {
      await supabase
        .from("onboarding_steps")
        .upsert({ tenant_id: tenantId, step: "team" }, { onConflict: "tenant_id,step" });
      clearDraft();
      onComplete();
    } finally {
      setFinishing(false);
    }
  }

  const used = membros.length;
  const total = limit === -1 || limit === null ? "∞" : limit;
  const pct = limit && limit > 0 ? Math.min(100, (used / limit) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
          <span>Membros do plano</span>
          <span>
            {used} de {total}
          </span>
        </div>
        <Progress value={pct} className="h-1" />
      </div>

      <div className="space-y-2">
        {membros.map((m: any) => (
          <div
            key={m.id}
            className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-black text-xs">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-sm">{m.nome || m.user_id.slice(0, 8)}</div>
                <div className="text-xs text-slate-500">Comissão {m.comissao_percentual ?? 0}%</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge
                className={
                  m.role === "admin" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"
                }
              >
                {m.role === "admin" ? "Proprietário" : m.role}
              </Badge>
              {m.role !== "admin" && (
                <Button size="sm" variant="ghost" onClick={() => handleRemove(m.id, m.role)}>
                  <Trash2 className="w-4 h-4 text-red-500" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="border rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label>Nome completo *</Label>
            <Input
              value={form.nome}
              onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))}
              className="h-11 mt-1"
            />
          </div>
          <div className="col-span-2">
            <Label>E-mail *</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="h-11 mt-1"
            />
          </div>
          <div>
            <Label>Cargo</Label>
            <Select value={form.cargo} onValueChange={(v) => setCargo(v as Cargo)}>
              <SelectTrigger className="h-11 mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="vendedor">Vendedor</SelectItem>
                <SelectItem value="gerente">Gerente</SelectItem>
                <SelectItem value="caixa">Operador de Caixa</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Comissão (%)</Label>
            <Input
              type="number"
              value={form.comissao}
              onChange={(e) => setForm((f) => ({ ...f, comissao: e.target.value }))}
              className="h-11 mt-1"
            />
          </div>
        </div>

        <div>
          <Label className="mb-2 block">Permissões</Label>
          <div className="grid grid-cols-2 gap-2">
            {PERMS.map((p) => (
              <label key={p.k} className="flex items-center gap-2 text-sm">
                <Checkbox checked={form.perms[p.k]} onCheckedChange={() => togglePerm(p.k)} />
                <span>{p.l}</span>
              </label>
            ))}
          </div>
        </div>

        <Button
          onClick={handleInvite}
          disabled={inviting}
          className="w-full bg-blue-600 text-white"
        >
          {inviting ? <Loader2 className="w-4 h-4 animate-spin" /> : "+ Convidar membro"}
        </Button>
      </div>

      <div className="flex justify-end">
        <Button
          onClick={handleFinish}
          disabled={finishing}
          className="bg-blue-600 text-white h-11 px-6 font-bold"
        >
          {finishing ? <Loader2 className="w-4 h-4 animate-spin" /> : "Concluir etapa →"}
        </Button>
      </div>
    </div>
  );
}

/**
 * VENDY360-DOC — Hook useLuFaq
 * Arquivo: src/hooks/useLuFaq.ts
 *
 * Lista e mutations das perguntas frequentes da Lu Bot (tabela lubot_faq),
 * sempre escopadas ao tenant atual via useTenant().
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { toast } from "sonner";

export interface LuFaqRow {
  id: string;
  tenant_id: string;
  loja_id: string | null;
  pergunta: string;
  resposta: string;
  ativo: boolean;
  ordem: number;
  created_at: string;
}

export interface LuFaqInput {
  pergunta: string;
  resposta: string;
  ativo?: boolean;
  ordem?: number;
  loja_id?: string | null;
}

export function useLuFaq() {
  const { tenantId } = useTenant();

  return useQuery({
    queryKey: ["lubot_faq", tenantId],
    enabled: !!tenantId,
    queryFn: async (): Promise<LuFaqRow[]> => {
      const { data, error } = await supabase
        .from("lubot_faq")
        .select("*")
        .eq("tenant_id", tenantId!)
        .order("ordem", { ascending: true })
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as LuFaqRow[];
    },
  });
}

export function useCreateLuFaq() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: LuFaqInput) => {
      if (!tenantId) throw new Error("Tenant não encontrado");
      const { error } = await supabase.from("lubot_faq").insert({
        tenant_id: tenantId,
        loja_id: input.loja_id ?? null,
        pergunta: input.pergunta,
        resposta: input.resposta,
        ativo: input.ativo ?? true,
        ordem: input.ordem ?? 0,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lubot_faq", tenantId] });
      toast.success("Pergunta adicionada");
    },
    onError: (err: any) => toast.error(err?.message ?? "Erro ao adicionar"),
  });
}

export function useUpdateLuFaq() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...patch }: Partial<LuFaqInput> & { id: string }) => {
      if (!tenantId) throw new Error("Tenant não encontrado");
      const { error } = await supabase
        .from("lubot_faq")
        .update(patch)
        .eq("id", id)
        .eq("tenant_id", tenantId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lubot_faq", tenantId] });
      toast.success("Pergunta atualizada");
    },
    onError: (err: any) => toast.error(err?.message ?? "Erro ao atualizar"),
  });
}

export function useDeleteLuFaq() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      if (!tenantId) throw new Error("Tenant não encontrado");
      const { error } = await supabase
        .from("lubot_faq")
        .delete()
        .eq("id", id)
        .eq("tenant_id", tenantId);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["lubot_faq", tenantId] });
      toast.success("Pergunta excluída");
    },
    onError: (err: any) => toast.error(err?.message ?? "Erro ao excluir"),
  });
}

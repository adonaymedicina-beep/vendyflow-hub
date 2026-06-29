/**
 * VENDY360-DOC — Personalização do Dashboard
 * Arquivo: src/components/dashboard/CustomizeDashboardSheet.tsx
 *
 * Sheet lateral que permite escolher até 8 KPIs visíveis; persiste em dashboard_preferences.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetFooter,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  CARDS_REGISTRY,
  DEFAULT_CARDS,
  MAX_CARDS,
  type CardKey,
  type CardSection,
} from "./cards-registry";

const SECTIONS: CardSection[] = ["Vendas", "Clientes", "Estoque", "Financeiro"];

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  selected: CardKey[];
  lojaId?: string | null;
}

export function CustomizeDashboardSheet({ open, onOpenChange, selected, lojaId }: Props) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [local, setLocal] = useState<CardKey[]>(selected);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setLocal(selected);
  }, [open, selected]);

  const toggle = (key: CardKey, on: boolean) => {
    if (on) {
      if (local.includes(key)) return;
      if (local.length >= MAX_CARDS) {
        toast.error(`Limite de ${MAX_CARDS} indicadores atingido`);
        return;
      }
      setLocal([...local, key]);
    } else {
      setLocal(local.filter((k) => k !== key));
    }
  };

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      if (local.length === 0) {
        toast.error("Selecione ao menos 1 indicador");
        setSaving(false);
        return;
      }
      const { error } = await supabase
        .from("dashboard_preferences" as any)
        .upsert(
          {
            user_id: user.id,
            loja_id: lojaId ?? null,
            selected_cards: local,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id,loja_id" },
        );
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["dashboard-preferences"] });
      toast.success("Preferências salvas");
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.message ?? "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="p-6 border-b border-[#E5E7EB]">
          <SheetTitle className="text-[18px] font-extrabold text-[#0D1117]">
            Personalizar Dashboard
          </SheetTitle>
          <SheetDescription className="text-[13px] text-[#6B7280]">
            Selecione os indicadores que deseja visualizar
          </SheetDescription>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {SECTIONS.map((section) => {
            const items = CARDS_REGISTRY.filter((c) => c.section === section);
            if (items.length === 0) return null;
            return (
              <div key={section}>
                <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#6B7280] mb-3">
                  {section}
                </h3>
                <div className="space-y-2">
                  {items
                    .sort((a, b) => Number(!!b.isDefault) - Number(!!a.isDefault))
                    .map((card) => {
                      const isOn = local.includes(card.key) || !!card.isDefault;
                      const locked = !!card.isDefault;
                      return (
                        <div
                          key={card.key}
                          className="flex items-center gap-3 p-3 rounded-[10px] border border-[#E5E7EB] hover:bg-[#F9FAFB]"
                        >
                          <div
                            className="h-8 w-8 rounded-[8px] flex items-center justify-center shrink-0"
                            style={{ background: card.iconBg, color: card.iconStroke }}
                          >
                            {card.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[13px] font-semibold text-[#0D1117] truncate">
                                {card.label}
                              </span>
                              {locked && (
                                <Badge className="bg-[#EEF2FF] text-[#4F3EF5] hover:bg-[#EEF2FF] border-0 text-[9px] font-bold px-1.5 py-0">
                                  Padrão
                                </Badge>
                              )}
                            </div>
                          </div>
                          <Switch
                            checked={isOn}
                            disabled={locked}
                            onCheckedChange={(v) => toggle(card.key, v)}
                          />
                        </div>
                      );
                    })}
                </div>
              </div>
            );
          })}
        </div>

        <SheetFooter className="p-6 border-t border-[#E5E7EB] flex-row gap-2 sm:justify-end">
          <Button variant="ghost" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            style={{ background: "#4F3EF5" }}
            className="text-white hover:opacity-90"
          >
            {saving ? "Salvando…" : "Salvar"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

export function useDashboardPreferences(lojaId?: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["dashboard-preferences", user?.id, lojaId ?? null],
    queryFn: async (): Promise<CardKey[]> => {
      if (!user) return DEFAULT_CARDS;
      const q = supabase
        .from("dashboard_preferences" as any)
        .select("selected_cards")
        .eq("user_id", user.id);
      const { data } = lojaId
        ? await q.eq("loja_id", lojaId).maybeSingle()
        : await q.is("loja_id", null).maybeSingle();
      const cards = (data as any)?.selected_cards as CardKey[] | undefined;
      if (!cards || cards.length === 0) return DEFAULT_CARDS;
      // Garantir que os padrão estão sempre primeiro
      const extras = cards.filter((k) => !DEFAULT_CARDS.includes(k));
      return [...DEFAULT_CARDS, ...extras].slice(0, MAX_CARDS);
    },
    enabled: !!user,
  });
}

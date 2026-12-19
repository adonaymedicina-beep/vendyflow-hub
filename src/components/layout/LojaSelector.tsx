/**
 * VENDY360-DOC — Seletor de Loja
 * Arquivo: src/components/layout/LojaSelector.tsx
 *
 * Dropdown para alternar entre as filiais do tenant (multi-loja).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React from "react";
import { Building2, ChevronDown, Globe, PlusCircle, Check } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useMultiLojaStore } from "@/hooks/use-multi-loja";

export function LojaSelector({ nomeLoja }: { nomeLoja?: string } = {}) {
  const { tenantId, checkFeature } = useTenant();
  const rawSelectedLojaId = useMultiLojaStore((s) => s.selectedLojaId);
  const setSelectedLojaId = useMultiLojaStore((s) => s.setSelectedLojaId);
  const selectedLojaId = typeof rawSelectedLojaId === "string" ? rawSelectedLojaId : null;
  const navigate = useNavigate();
  const isMultiLoja = !!checkFeature("multi_loja");

  const lojasQuery = useQuery({
    queryKey: ["lojas", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("lojas")
        .select("*")
        .eq("tenant_id", tenantId)
        .eq("ativa", true);

      if (error) throw error;
      return data ?? [];
    },
    enabled: !!tenantId,
  });
  const lojas = Array.isArray(lojasQuery.data) ? lojasQuery.data : [];

  const selectedLoja = lojas?.find((l) => l.id === selectedLojaId);

  if (!isMultiLoja) {
    return (
      <div className="px-3 py-3">
        <div className="flex items-center gap-2.5 px-2.5 py-2 border border-[#E4E7EC] rounded-[10px]">
          <div className="w-7 h-7 rounded-lg bg-[#101828] text-white font-semibold flex items-center justify-center text-sm shrink-0">
            {(nomeLoja ?? "L").charAt(0).toUpperCase()}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-semibold truncate">{nomeLoja ?? "Minha loja"}</span>
            <span className="text-xs text-[#667085]">Loja própria</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="w-full flex items-center justify-between p-2 h-auto hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800"
          >
            <div className="flex items-center gap-3 text-left">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold shrink-0">
                {selectedLojaId ? <Building2 className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className="text-sm font-bold tracking-tight dark:text-white truncate">
                  {selectedLojaId ? String(selectedLoja?.nome ?? "") : "Consolidado"}
                </span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  {selectedLojaId ? "Loja Ativa" : "Todas as Lojas"}
                </span>
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="start">
          <DropdownMenuLabel>Selecionar Loja</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setSelectedLojaId(null)}
            className="flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4" />
              <span>Consolidado</span>
            </div>
            {!selectedLojaId && <Check className="w-4 h-4 text-blue-600" />}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {lojas?.map((loja) => (
            <DropdownMenuItem
              key={loja.id}
              onClick={() => setSelectedLojaId(loja.id)}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4" />
                <span>{String(loja.nome ?? "")}</span>
              </div>
              {selectedLojaId === loja.id && <Check className="w-4 h-4 text-blue-600" />}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-blue-600 font-medium"
            onClick={() => navigate({ to: "/app/configuracoes/lojas" })}
          >
            <PlusCircle className="w-4 h-4 mr-2" />
            Nova Loja
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

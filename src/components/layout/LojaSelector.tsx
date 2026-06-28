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
import { IconBuilding, IconChevronDown, IconWorld, IconCirclePlus, IconCheck } from "@tabler/icons-react";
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
import { Logo } from "@/components/Logo";


export function LojaSelector() {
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

  const selectedLoja = lojas?.find(l => l.id === selectedLojaId);

  if (!isMultiLoja) {
    return (
      <div className="p-4 flex items-center justify-center overflow-hidden">
        <Logo height={96} className="max-w-full" />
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
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-semibold shrink-0">
                {selectedLojaId ? <IconBuilding size={16} /> : <IconWorld size={16} />}
              </div>
              <div className="flex flex-col overflow-hidden">
                <span className="text-sm font-semibold tracking-tight dark:text-white truncate">
                  {selectedLojaId ? String(selectedLoja?.nome ?? "") : "Consolidado"}
                </span>
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                  {selectedLojaId ? "Loja Ativa" : "Todas as Lojas"}
                </span>
              </div>
            </div>
            <IconChevronDown className="text-slate-400 shrink-0 ml-2" size={16} />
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
              <IconWorld size={16} />
              <span>Consolidado</span>
            </div>
            {!selectedLojaId && <IconCheck className="text-blue-600" size={16} />}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {lojas?.map((loja) => (
            <DropdownMenuItem 
              key={loja.id}
              onClick={() => setSelectedLojaId(loja.id)}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <IconBuilding size={16} />
                <span>{String(loja.nome ?? "")}</span>
              </div>
              {selectedLojaId === loja.id && <IconCheck className="text-blue-600" size={16} />}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-blue-600 font-medium"
            onClick={() => navigate({ to: "/app/configuracoes/lojas" })}
          >
            <IconCirclePlus className="mr-2" size={16} />
            Nova Loja
          </DropdownMenuItem>

        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

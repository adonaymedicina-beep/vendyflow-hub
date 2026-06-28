/**
 * VENDY360-DOC — Botão Flutuante Lu
 * Arquivo: src/components/lubot/LuFloatingButton.tsx
 *
 * (Atualmente desabilitado) Chat flutuante da IA Lu.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import React, { useState } from "react";
import { Link } from "@tanstack/react-router";
import { IconSparkles, IconX, IconSend, IconChevronLeft } from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/Logo";

export const LuFloatingButton: React.FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Painel expandido */}
      {open && (
        <div
          className={cn(
            "fixed bottom-20 right-4 z-50 w-[min(260px,calc(100vw-2rem))] rounded-2xl overflow-hidden",
            "bg-white dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800",
            "shadow-[0_14px_50px_-10px_rgba(37,99,235,0.35)] dark:shadow-[0_14px_50px_-10px_rgba(37,99,235,0.5)]",
            "animate-in slide-in-from-right-4 fade-in duration-300",
          )}
        >
          <div className="relative bg-gradient-to-br from-primary via-[oklch(0.55_0.22_263)] to-[oklch(0.42_0.20_270)] px-3.5 pt-3.5 pb-4">
            <div className="absolute inset-0 opacity-20 [background:radial-gradient(circle_at_30%_20%,white,transparent_60%)]" />
            <button
              onClick={() => setOpen(false)}
              className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur transition"
              aria-label="Fechar"
            >
              <IconX className="w-2.5 h-2.5" />
            </button>

            <div className="relative flex items-center gap-2">
              <div className="relative">
                <div className="w-8 h-8 rounded-xl bg-white shadow-md flex items-center justify-center p-1">
                  <Logo height={20} />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-white text-xs leading-tight">Oi, sou a Lu! 👋</p>
                <p className="text-[8px] font-semibold text-white/80 uppercase tracking-[0.12em] mt-0.5">
                  Assistente IA · Vendy360
                </p>
              </div>
            </div>
          </div>

          <div className="p-3.5 space-y-2.5">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-snug">
              Posso lançar despesas, gerar relatórios e consultar o caixa.
              <span className="font-semibold text-slate-900 dark:text-white"> É só me pedir!</span>
            </p>

            <div className="grid grid-cols-2 gap-1.5">
              {["Vendas de hoje", "Saldo do caixa", "Lançar despesa", "Contas pendentes"].map((s) => (
                <IconLink
                  key={s}
                  to="/app/assistente"
                  onClick={() => setOpen(false)}
                  className="text-xs font-semibold text-slate-700 dark:text-slate-200 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-primary hover:text-primary hover:bg-primary/5 transition text-left"
                >
                  {s}
                </IconLink>
              ))}
            </div>

            <IconLink
              to="/app/assistente"
              onClick={() => setOpen(false)}
              className="group flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-gradient-to-r from-primary to-[oklch(0.55_0.22_263)] text-primary-foreground font-semibold text-xs uppercase tracking-[0.14em] shadow-md shadow-primary/30 hover:shadow-lg hover:shadow-primary/40 transition-all hover:-translate-y-0.5"
            >
              <IconSparkles className="w-2.5 h-2.5" />
              Conversar com a Lu
              <IconSend className="w-2.5 h-2.5 -rotate-45 group-hover:translate-x-0.5 transition" />
            </IconLink>
          </div>
        </div>
      )}

      {/* Aba minimizada lateral — sempre visível, discreta */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className={cn(
            "fixed right-0 top-1/2 -translate-y-1/2 z-50 group",
            "flex items-center gap-1.5 pl-2 pr-1.5 py-3",
            "rounded-l-xl rounded-r-none",
            "bg-gradient-to-b from-primary to-[oklch(0.45_0.22_270)]",
            "text-primary-foreground shadow-lg shadow-primary/30",
            "hover:pl-3 hover:pr-2 transition-all duration-200",
            "ring-1 ring-white/30",
          )}
          aria-label="Abrir Lu Assistente"
        >
          <IconChevronLeft className="opacity-80 group-hover:-translate-x-0.5 transition" size={12} />
          <span className="[writing-mode:vertical-rl] rotate-180 font-semibold text-xs uppercase tracking-[0.18em]">
            Lu · IA
          </span>
          <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        </button>
      )}
    </>
  );
};

import React, { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Sparkles, X, Send, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/Logo";

export const LuFloatingButton: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [pulse, setPulse] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => setPulse(false), 6000);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      {open && (
        <div
          className={cn(
            "fixed bottom-20 right-6 sm:right-24 z-50 w-[min(238px,calc(100vw-2rem))] rounded-2xl overflow-hidden",
            "bg-white dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800",
            "shadow-[0_14px_50px_-10px_rgba(37,99,235,0.35)] dark:shadow-[0_14px_50px_-10px_rgba(37,99,235,0.5)]",
            "animate-in slide-in-from-bottom-4 fade-in duration-300",
          )}
        >
          {/* Header com gradient da marca */}
          <div className="relative bg-gradient-to-br from-primary via-[oklch(0.55_0.22_263)] to-[oklch(0.42_0.20_270)] px-3.5 pt-3.5 pb-4">
            <div className="absolute inset-0 opacity-20 [background:radial-gradient(circle_at_30%_20%,white,transparent_60%)]" />
            <button
              onClick={() => setOpen(false)}
              className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur transition"
              aria-label="Fechar"
            >
              <X className="w-2.5 h-2.5" />
            </button>

            <div className="relative flex items-center gap-2">
              <div className="relative">
                <div className="w-8 h-8 rounded-xl bg-white shadow-md flex items-center justify-center p-1">
                  <Logo height={20} />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white" />
              </div>
              <div className="min-w-0">
                <p className="font-black text-white text-[11px] leading-tight">Oi, sou a Lu! 👋</p>
                <p className="text-[8px] font-bold text-white/80 uppercase tracking-[0.12em] mt-0.5">
                  Assistente IA · Vendy360
                </p>
              </div>
            </div>
          </div>

          {/* Conteúdo */}
          <div className="p-3.5 space-y-2.5">
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              Posso lançar despesas, gerar relatórios e consultar o caixa.
              <span className="font-bold text-slate-900 dark:text-white"> É só me pedir!</span>
            </p>

            <div className="grid grid-cols-2 gap-1.5">
              {[
                "Vendas de hoje",
                "Saldo do caixa",
                "Lançar despesa",
                "Contas pendentes",
              ].map((s) => (
                <Link
                  key={s}
                  to="/app/assistente"
                  onClick={() => setOpen(false)}
                  className="text-[9px] font-semibold text-slate-700 dark:text-slate-200 px-2 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-primary hover:text-primary hover:bg-primary/5 transition text-left"
                >
                  {s}
                </Link>
              ))}
            </div>

            <Link
              to="/app/assistente"
              onClick={() => setOpen(false)}
              className="group flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-gradient-to-r from-primary to-[oklch(0.55_0.22_263)] text-primary-foreground font-black text-[9px] uppercase tracking-[0.14em] shadow-md shadow-primary/30 hover:shadow-lg hover:shadow-primary/40 transition-all hover:-translate-y-0.5"
            >
              <Sparkles className="w-2.5 h-2.5" />
              Conversar com a Lu
              <Send className="w-2.5 h-2.5 -rotate-45 group-hover:translate-x-0.5 transition" />
            </Link>
          </div>
        </div>

      )}

      <button
        onClick={() => { setOpen((v) => !v); setPulse(false); }}
        className={cn(
          "fixed bottom-6 right-24 z-50 group",
          "w-14 h-14 rounded-2xl flex items-center justify-center",
          "bg-gradient-to-br from-primary via-[oklch(0.52_0.22_263)] to-[oklch(0.40_0.20_270)]",
          "text-primary-foreground shadow-[0_10px_30px_-5px_rgba(37,99,235,0.5)]",
          "hover:scale-110 hover:rotate-3 transition-all duration-300",
          "ring-2 ring-white/60 dark:ring-slate-900",
        )}
        aria-label="Abrir Lu Assistente"
      >
        {pulse && (
          <span className="absolute inset-0 rounded-2xl bg-primary animate-ping opacity-40" />
        )}
        <span className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-white/0 via-white/20 to-white/0 opacity-0 group-hover:opacity-100 transition" />
        {open ? (
          <X className="w-6 h-6 relative" />
        ) : (
          <MessageCircle className="w-6 h-6 relative" fill="currentColor" fillOpacity={0.15} />
        )}
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-white animate-pulse" />
      </button>
    </>
  );
};

import React, { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bot, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const LuFloatingButton: React.FC = () => {
  const [open, setOpen] = useState(false);

  return (
    <>
      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-72 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-5 animate-in slide-in-from-bottom-4 fade-in duration-300">
          <button
            onClick={() => setOpen(false)}
            className="absolute top-3 right-3 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-black text-sm text-slate-900 dark:text-white">Oi, sou a Lu!</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sua assistente IA</p>
            </div>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mb-4 leading-relaxed">
            Posso lançar despesas, gerar relatórios, consultar caixa e muito mais. É só me pedir!
          </p>
          <Link
            to="/app/assistente"
            onClick={() => setOpen(false)}
            className="block w-full text-center py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-black text-xs uppercase tracking-widest hover:opacity-90 transition"
          >
            <Sparkles className="w-3 h-3 inline mr-1" /> Conversar com a Lu
          </Link>
        </div>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "fixed bottom-6 right-24 z-50 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all",
          "bg-gradient-to-br from-violet-600 via-fuchsia-600 to-pink-600 text-white",
          "hover:scale-110 hover:shadow-fuchsia-500/50",
        )}
        aria-label="Abrir Lu Assistente"
      >
        <Bot className="w-6 h-6" />
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 border-2 border-white animate-pulse" />
      </button>
    </>
  );
};

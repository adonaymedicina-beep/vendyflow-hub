/**
 * VENDY360-DOC — Banner de Cookies (LGPD)
 * Arquivo: src/components/CookieBanner.tsx
 *
 * Banner inferior de consentimento de cookies — exige aceite/recusa antes de continuar.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Cookie } from "lucide-react";

const STORAGE_KEY = "vendy360_cookie_consent_v1";

export function CookieBanner() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const consent = localStorage.getItem(STORAGE_KEY);
    if (!consent) setShow(true);
  }, []);

  const accept = (level: "all" | "essential") => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ level, ts: Date.now() }));
    setShow(false);
  };

  if (!show) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:right-auto md:left-6 md:bottom-6 md:max-w-md z-[100] bg-white border border-slate-200 rounded-2xl shadow-2xl p-5 animate-in slide-in-from-bottom-4">
      <div className="flex items-start gap-3 mb-3">
        <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 shrink-0">
          <Cookie className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-black text-slate-900 text-sm">Usamos cookies</h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Usamos cookies essenciais para o funcionamento do site. Saiba mais na nossa{" "}
            <Link to="/privacidade" className="text-blue-600 font-bold underline">
              Política de Privacidade
            </Link>
            .
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button
          size="sm"
          variant="outline"
          className="flex-1 font-bold text-xs"
          onClick={() => accept("essential")}
        >
          Apenas essenciais
        </Button>
        <Button
          size="sm"
          className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
          onClick={() => accept("all")}
        >
          Aceitar todos
        </Button>
      </div>
    </div>
  );
}

/**
 * VENDY360-DOC — Modal de Indicação
 * Arquivo: src/components/dashboard/ReferralModal.tsx
 *
 * Aparece 1×/semana após login com link personalizado de indicação e compartilhamento.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Gift, Link as LinkIcon, Share2, UserCheck, Copy, Check } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/hooks/use-tenant";
import { supabase } from "@/integrations/supabase/client";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const STORAGE_PREFIX = "vendy360_referral_last_shown_";

export function ReferralModal() {
  const { user } = useAuth();
  const { tenant } = useTenant();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data: referralCode } = useQuery({
    queryKey: ["referral-code", tenant?.id],
    queryFn: async () => {
      if (!tenant?.id) return null;
      const { data } = await supabase
        .from("referral_configs")
        .select("code")
        .eq("tenant_id", tenant.id)
        .maybeSingle();
      return data?.code ?? (tenant as any)?.slug ?? tenant.id.slice(0, 8);
    },
    enabled: !!tenant?.id,
  });

  useEffect(() => {
    if (!user?.id) return;
    const key = `${STORAGE_PREFIX}${user.id}`;
    const last = localStorage.getItem(key);
    const now = Date.now();
    const shouldShow = !last || now - parseInt(last, 10) > WEEK_MS;
    if (!shouldShow) return;
    const t = setTimeout(() => setOpen(true), 1500);
    return () => clearTimeout(t);
  }, [user?.id]);

  const markShown = () => {
    if (!user?.id) return;
    localStorage.setItem(`${STORAGE_PREFIX}${user.id}`, Date.now().toString());
  };

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) markShown();
  };

  const link = `https://vendy360.com.br/ref/${referralCode ?? ""}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard indisponível — ignora silenciosamente
    }
  };

  const handleShare = () => {
    const msg = `Ei! Estou usando o Vendy360 para gerenciar minha loja e está incrível. Você pode testar grátis por 14 dias: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
    markShown();
    setOpen(false);
  };

  const handleRemindLater = () => {
    markShown();
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        className="sm:max-w-md"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <DialogHeader className="items-center text-center space-y-3">
          <span className="text-[11px] font-semibold text-[#4F3EF5] bg-purple-50 rounded-full px-2.5 py-0.5">
            Programa de Indicação
          </span>
          <div className="h-20 w-20 rounded-full bg-purple-50 flex items-center justify-center">
            <Gift className="h-12 w-12 text-[#4F3EF5]" />
          </div>
          <DialogTitle className="text-xl font-bold text-center">
            Indique e ganhe 1 mês grátis
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground text-center">
            Para cada amigo que assinar qualquer plano, você ganha 1 mês de Premium automaticamente.
            Sem limite de indicações.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-xl border border-purple-200 bg-purple-50/60 p-4 space-y-2">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-[#4F3EF5]">
            <LinkIcon className="h-4 w-4" />
            Seu link exclusivo de indicação
          </div>
          <div className="flex items-center gap-2">
            <Input readOnly value={link} className="bg-white text-[12px]" />
            <Button
              type="button"
              onClick={handleCopy}
              className="bg-[#4F3EF5] hover:bg-[#3F30D5] text-white shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 mr-1" /> Copiado
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-1" /> Copiar
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 py-2">
          {[
            { icon: Share2, label: "Compartilhe seu link" },
            { icon: UserCheck, label: "Amigo assina qualquer plano" },
            { icon: Gift, label: "Você ganha 1 mês grátis" },
          ].map(({ icon: Icon, label }, i) => (
            <div key={i} className="flex flex-col items-center text-center gap-2">
              <div className="h-9 w-9 rounded-full bg-purple-50 flex items-center justify-center">
                <Icon className="h-4 w-4 text-[#4F3EF5]" />
              </div>
              <span className="text-[11px] text-[#374151] leading-tight">{label}</span>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <Button
            onClick={handleShare}
            className="w-full bg-[#4F3EF5] hover:bg-[#3F30D5] text-white font-semibold"
          >
            Compartilhar agora
          </Button>
          <Button
            variant="ghost"
            onClick={handleRemindLater}
            className="w-full text-muted-foreground"
          >
            Lembrar depois
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

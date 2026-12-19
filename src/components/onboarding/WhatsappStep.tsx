/**
 * VENDY360-DOC — Etapa do Onboarding — WhatsappStep
 * Arquivo: src/components/onboarding/WhatsappStep.tsx
 *
 * Passo do wizard de onboarding pós-cadastro.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Lock, Loader2, Check, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useFeature } from "@/lib/plan-features";
import { useOnboardingDraft } from "@/lib/onboarding-progress";

interface Props {
  tenantId: string;
  tenant: any;
  onComplete: () => void;
}

function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10)
    return d.replace(/^(\d{0,2})(\d{0,4})(\d{0,4}).*/, (_, a, b, c) =>
      [a && `(${a}`, a && a.length === 2 ? ") " : "", b, c && `-${c}`].filter(Boolean).join(""),
    );
  return d.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, "($1) $2-$3");
}

export function WhatsappStep({ tenantId, tenant, onComplete }: Props) {
  const navigate = useNavigate();
  const { data: hasZapi, isLoading } = useFeature("zapi_propria");
  const [draft, setDraft, clearDraft] = useOnboardingDraft(tenantId, "whatsapp", {
    fase: tenant?.zapi_instance_id ? "conectado" : "numero",
    phone: "",
    confirmacao: true,
    cobranca: true,
    aniversario: true,
    campanhas: false,
  });
  const [saving, setSaving] = useState(false);
  const fase = draft.fase as "numero" | "qrcode" | "conectado";
  const auto = {
    confirmacao: draft.confirmacao,
    cobranca: draft.cobranca,
    aniversario: draft.aniversario,
    campanhas: draft.campanhas,
  };

  async function markDone() {
    await supabase
      .from("onboarding_steps")
      .upsert({ tenant_id: tenantId, step: "whatsapp" }, { onConflict: "tenant_id,step" });
    clearDraft();
    onComplete();
  }

  async function handleFinishConnected() {
    setSaving(true);
    try {
      const { data: t } = await supabase
        .from("tenants")
        .select("settings")
        .eq("id", tenantId)
        .maybeSingle();
      const settings = (t?.settings as any) || {};
      await supabase
        .from("tenants")
        .update({ settings: { ...settings, automacoes_wpp: auto } })
        .eq("id", tenantId);
      await markDone();
    } catch (e: any) {
      toast.error(e?.message || "Falha ao salvar");
    } finally {
      setSaving(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (!hasZapi) {
    return (
      <div className="text-center py-8 space-y-4">
        <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8 text-slate-400" />
        </div>
        <div>
          <h3 className="font-black text-lg">WhatsApp automático disponível no Profissional</h3>
          <p className="text-sm text-slate-500 mt-1">
            Atualize para conectar o WhatsApp da loja e ativar o Lu-Bot de atendimento automático.
          </p>
        </div>
        <div className="flex justify-center gap-3">
          <Button
            onClick={async () => {
              await markDone();
              navigate({ to: "/app/configuracoes" });
            }}
            className="bg-blue-600 text-white"
          >
            Ver planos
          </Button>
          <Button variant="ghost" onClick={markDone}>
            Pular
          </Button>
        </div>
      </div>
    );
  }

  if (fase === "numero") {
    return (
      <div className="space-y-5">
        <div>
          <Label>WhatsApp da loja</Label>
          <div className="flex gap-2 mt-1">
            <div className="h-11 px-3 rounded-lg border bg-slate-50 flex items-center font-bold text-sm">
              +55
            </div>
            <Input
              value={draft.phone}
              onChange={(e) => setDraft((d) => ({ ...d, phone: maskPhone(e.target.value) }))}
              placeholder="(99) 99999-9999"
              className="h-11 flex-1"
            />
          </div>
        </div>
        <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-900">
          ⚠️ Use um número exclusivo da loja — não pode ser o WhatsApp pessoal.
        </div>
        <Button
          onClick={() => setDraft((d) => ({ ...d, fase: "qrcode" }))}
          disabled={draft.phone.length < 14}
          className="w-full bg-blue-600 text-white h-11 font-bold"
        >
          Conectar via QR Code →
        </Button>
      </div>
    );
  }

  if (fase === "qrcode") {
    return (
      <div className="space-y-5 text-center">
        <div className="w-[180px] h-[180px] mx-auto rounded-2xl border-2 border-dashed border-slate-300 flex items-center justify-center p-4 text-xs text-slate-400 font-bold">
          A leitura do QR Code é feita em Lu Bot → Números, depois de concluir o cadastro
        </div>
        <ol className="text-left text-sm text-slate-600 space-y-1 max-w-xs mx-auto">
          <li>1. Abra o WhatsApp no celular da loja</li>
          <li>2. Toque em ⋯ &gt; Aparelhos conectados</li>
          <li>3. Aponte para o QR Code acima</li>
        </ol>
        <div className="flex justify-center gap-3">
          <Button variant="outline" onClick={() => setDraft((d) => ({ ...d, fase: "numero" }))}>
            ← Voltar
          </Button>
          {import.meta.env.DEV ? (
            <Button
              onClick={() => setDraft((d) => ({ ...d, fase: "conectado" }))}
              className="bg-blue-600 text-white"
            >
              Simular conexão (teste)
            </Button>
          ) : (
            <Button onClick={markDone} className="bg-blue-600 text-white">
              Conectar depois
            </Button>
          )}
        </div>
      </div>
    );
  }

  // conectado
  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-green-50 border border-green-200 p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-green-500 flex items-center justify-center">
          <Check className="w-5 h-5 text-white" />
        </div>
        <div>
          <div className="font-black text-green-900">WhatsApp conectado!</div>
          <div className="text-xs text-green-700 flex items-center gap-1">
            <MessageCircle className="w-3 h-3" /> Pronto para automações
          </div>
        </div>
      </div>

      <div className="space-y-3">
        {[
          { k: "confirmacao", l: "Confirmação de venda por WhatsApp" },
          { k: "cobranca", l: "Lembrete de cobrança" },
          { k: "aniversario", l: "Aviso de aniversário do cliente" },
          { k: "campanhas", l: "Campanhas e promoções" },
        ].map((it) => (
          <div key={it.k} className="flex items-center justify-between border rounded-xl px-4 py-3">
            <span className="text-sm font-bold">{it.l}</span>
            <Switch
              checked={(auto as any)[it.k]}
              onCheckedChange={(v) => setDraft((d) => ({ ...d, [it.k]: v }))}
            />
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <Button
          onClick={handleFinishConnected}
          disabled={saving}
          className="bg-blue-600 text-white h-11 px-6 font-bold"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Concluir →"}
        </Button>
      </div>
    </div>
  );
}

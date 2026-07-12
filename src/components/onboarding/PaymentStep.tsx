/**
 * VENDY360-DOC — Etapa do Onboarding — PaymentStep
 * Arquivo: src/components/onboarding/PaymentStep.tsx
 *
 * Passo do wizard de onboarding pós-cadastro.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useEffect, useState } from "react";
import { Loader2, Banknote, QrCode, CreditCard, FileText, Gift, Wallet } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  clearOnboardingDraft,
  hasOnboardingDraft,
  useOnboardingDraft,
} from "@/lib/onboarding-progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Props {
  tenantId: string;
  onComplete: () => void;
}

interface Toggles {
  dinheiro: boolean;
  pix: boolean;
  chave_pix: string;
  debito: boolean;
  credito: boolean;
  max_parcelas: number;
  crediario: boolean;
  vale_presente: boolean;
}

const DEFAULTS: Toggles = {
  dinheiro: true,
  pix: true,
  chave_pix: "",
  debito: true,
  credito: true,
  max_parcelas: 12,
  crediario: false,
  vale_presente: false,
};

export function PaymentStep({ tenantId, onComplete }: Props) {
  const [t, setT] = useOnboardingDraft<Toggles>(tenantId, "payment", DEFAULTS);
  const [maquininhas, setMaquininhas] = useState<any[]>([]);
  const [novaMaq, setNovaMaq] = useState({ nome: "", bandeira: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: tenant } = await supabase
        .from("tenants")
        .select("settings")
        .eq("id", tenantId)
        .maybeSingle();
      const p = (tenant?.settings as any)?.pagamentos;
      if (p && !hasOnboardingDraft(tenantId, "payment")) setT({ ...DEFAULTS, ...p });
      const { data: maqs } = await supabase
        .from("financeiro_taxas_maquininhas")
        .select("id, nome_maquininha, metodo")
        .eq("tenant_id", tenantId);
      setMaquininhas(maqs ?? []);
    })();
  }, [tenantId]);

  const set = <K extends keyof Toggles>(k: K, v: Toggles[K]) => setT((s) => ({ ...s, [k]: v }));

  async function handleAddMaq() {
    if (!novaMaq.nome.trim()) return toast.error("Informe o nome");
    const { data, error } = await supabase
      .from("financeiro_taxas_maquininhas")
      .insert({
        tenant_id: tenantId,
        nome_maquininha: novaMaq.nome.trim(),
        metodo: novaMaq.bandeira || "debito",
        taxa_porcentagem: 0,
      } as any)
      .select()
      .single();
    if (error) return toast.error(error.message);
    setMaquininhas((m) => [...m, data]);
    setNovaMaq({ nome: "", bandeira: "" });
  }

  async function handleSave() {
    setSaving(true);
    try {
      const { data: tenant } = await supabase
        .from("tenants")
        .select("settings")
        .eq("id", tenantId)
        .maybeSingle();
      const settings = (tenant?.settings as any) || {};
      const { error } = await supabase
        .from("tenants")
        .update({ settings: { ...settings, pagamentos: t } })
        .eq("id", tenantId);
      if (error) throw error;
      await supabase
        .from("onboarding_steps")
        .upsert({ tenant_id: tenantId, step: "payment" }, { onConflict: "tenant_id,step" });
      clearOnboardingDraft(tenantId, "payment");
      toast.success("Formas de pagamento salvas!");
      onComplete();
    } catch (e: any) {
      toast.error(e?.message || "Falha ao salvar");
    } finally {
      setSaving(false);
    }
  }

  const Card = ({ icon: Icon, title, desc, value, onChange, children }: any) => (
    <div className="border rounded-2xl p-4 flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex gap-3">
          <Icon className="w-5 h-5 text-blue-600 mt-0.5" />
          <div>
            <div className="font-bold text-sm">{title}</div>
            <div className="text-xs text-slate-500">{desc}</div>
          </div>
        </div>
        <Switch checked={value} onCheckedChange={onChange} />
      </div>
      {value && children}
    </div>
  );

  return (
    <div className="space-y-4">
      <Card
        icon={Banknote}
        title="Dinheiro"
        desc="Troco calculado automaticamente"
        value={t.dinheiro}
        onChange={(v: boolean) => set("dinheiro", v)}
      />
      <Card
        icon={QrCode}
        title="PIX"
        desc="Chave Pix configurada automaticamente"
        value={t.pix}
        onChange={(v: boolean) => set("pix", v)}
      >
        <div>
          <Label>Chave Pix</Label>
          <Input
            value={t.chave_pix}
            onChange={(e) => set("chave_pix", e.target.value)}
            placeholder="CPF, CNPJ, e-mail ou telefone"
            className="h-11 mt-1"
          />
        </div>
      </Card>
      <Card
        icon={CreditCard}
        title="Cartão de Débito"
        desc="Integrado com suas maquininhas"
        value={t.debito}
        onChange={(v: boolean) => set("debito", v)}
      />
      <Card
        icon={CreditCard}
        title="Cartão de Crédito"
        desc="Parcelamento em até 12x"
        value={t.credito}
        onChange={(v: boolean) => set("credito", v)}
      >
        <div>
          <Label>Máximo de parcelas</Label>
          <Select
            value={String(t.max_parcelas)}
            onValueChange={(v) => set("max_parcelas", Number(v))}
          >
            <SelectTrigger className="h-11 mt-1">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[2, 3, 6, 10, 12].map((n) => (
                <SelectItem key={n} value={String(n)}>
                  {n}x
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>
      <Card
        icon={FileText}
        title="Crediário"
        desc="Boletos automáticos via Asaas"
        value={t.crediario}
        onChange={(v: boolean) => set("crediario", v)}
      />
      <Card
        icon={Gift}
        title="Vale-presente"
        desc="Gerado pelo sistema"
        value={t.vale_presente}
        onChange={(v: boolean) => set("vale_presente", v)}
      />

      {(t.debito || t.credito) && (
        <div className="border rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Wallet className="w-4 h-4" /> Suas maquininhas
          </div>
          {maquininhas.map((m) => (
            <div
              key={m.id}
              className="flex justify-between bg-slate-50 rounded-xl px-3 py-2 text-sm"
            >
              <span>{m.nome_maquininha}</span>
              <span className="text-slate-500">{m.metodo}</span>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-2">
            <Input
              placeholder="Nome"
              value={novaMaq.nome}
              onChange={(e) => setNovaMaq((n) => ({ ...n, nome: e.target.value }))}
              className="h-10"
            />
            <Select
              value={novaMaq.bandeira}
              onValueChange={(v) => setNovaMaq((n) => ({ ...n, bandeira: v }))}
            >
              <SelectTrigger className="h-10">
                <SelectValue placeholder="Bandeira" />
              </SelectTrigger>
              <SelectContent>
                {["Stone", "Cielo", "PagSeguro", "Rede", "Getnet", "Outros"].map((b) => (
                  <SelectItem key={b} value={b}>
                    {b}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button variant="outline" onClick={handleAddMaq} className="w-full">
            + Adicionar maquininha
          </Button>
        </div>
      )}

      <div className="flex justify-end pt-2">
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-blue-600 text-white h-11 px-6 font-bold"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Salvar e continuar →"}
        </Button>
      </div>
    </div>
  );
}

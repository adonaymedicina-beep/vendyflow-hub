/**
 * VENDY360-DOC — Etapa do Onboarding — StoreDataStep
 * Arquivo: src/components/onboarding/StoreDataStep.tsx
 *
 * Passo do wizard de onboarding pós-cadastro.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { useOnboardingDraft } from "@/lib/onboarding-progress";

const SEGMENTOS = [
  { v: "moda", l: "👗 Moda & Roupas" },
  { v: "calcados", l: "👟 Calçados" },
  { v: "cosmeticos", l: "💄 Cosméticos & Maquiagem" },
  { v: "acessorios", l: "💍 Acessórios" },
  { v: "multimarcas", l: "🛍️ Multimarcas" },
  { v: "praia", l: "👙 Moda Praia" },
  { v: "masculina", l: "👔 Moda Masculina" },
  { v: "infantil", l: "👶 Moda Infantil" },
];

const UFS = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
];

function maskPhone(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 10)
    return d.replace(/^(\d{0,2})(\d{0,4})(\d{0,4}).*/, (_, a, b, c) =>
      [a && `(${a}`, a && a.length === 2 ? ") " : "", b, c && `-${c}`].filter(Boolean).join(""),
    );
  return d.replace(/^(\d{2})(\d{5})(\d{0,4}).*/, "($1) $2-$3");
}
function maskCep(v: string) {
  return v
    .replace(/\D/g, "")
    .slice(0, 8)
    .replace(/^(\d{5})(\d)/, "$1-$2");
}
function maskCpfCnpj(v: string, tipo: "cpf" | "cnpj") {
  const d = v.replace(/\D/g, "");
  if (tipo === "cpf") {
    return d
      .slice(0, 11)
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }
  return d
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

interface Props {
  tenantId: string;
  initial: any;
  onComplete: () => void;
  onSkip?: () => void;
}

export function StoreDataStep({ tenantId, initial, onComplete }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoPath, setLogoPath] = useState<string | null>(initial?.logo_url ?? null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const settings = initial?.settings ?? {};
  const address = initial?.address ?? {};

  const [form, setForm, clearDraft] = useOnboardingDraft(tenantId, "store_data", {
    store_name: initial?.store_name ?? "",
    segmento: settings.segmento ?? "",
    whatsapp: initial?.whatsapp_phone ?? "",
    email: settings.email_contato ?? "",
    cep: address.cep ?? "",
    numero: address.numero ?? "",
    rua: address.rua ?? "",
    bairro: address.bairro ?? "",
    cidade: address.cidade ?? "",
    estado: address.estado ?? "",
    abre: settings.horario?.abre ?? "08:00",
    fecha: settings.horario?.fecha ?? "18:00",
    tipo_doc:
      (initial?.document?.replace(/\D/g, "").length ?? 0) > 11 ? "cnpj" : ("cpf" as "cpf" | "cnpj"),
    documento: initial?.document ?? "",
  });

  useEffect(() => {
    // Load preview signed URL if logoPath exists
    if (logoPath && !logoPreview) {
      supabase.storage
        .from("tenant-assets")
        .createSignedUrl(logoPath, 3600)
        .then(({ data }) => {
          if (data?.signedUrl) setLogoPreview(data.signedUrl);
        });
    }
  }, [logoPath]);

  const set = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function handleLogoUpload(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Selecione uma imagem válida");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Imagem muito grande (máx 2MB)");
      return;
    }
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "png";
      const path = `logos/${tenantId}/logo-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from("tenant-assets")
        .upload(path, file, { upsert: true });
      if (error) throw error;
      setLogoPath(path);
      const { data } = await supabase.storage.from("tenant-assets").createSignedUrl(path, 3600);
      if (data?.signedUrl) setLogoPreview(data.signedUrl);
      toast.success("Logo enviada!");
    } catch (e) {
      console.error(e);
      toast.error("Falha ao enviar logo");
    } finally {
      setUploading(false);
    }
  }

  async function fetchCep(cep: string) {
    const digits = cep.replace(/\D/g, "");
    if (digits.length !== 8) return;
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const j = await res.json();
      if (j.erro) return;
      setForm((f) => ({
        ...f,
        rua: j.logradouro || f.rua,
        bairro: j.bairro || f.bairro,
        cidade: j.localidade || f.cidade,
        estado: j.uf || f.estado,
      }));
    } catch {
      // silent
    }
  }

  function validate() {
    const e: Record<string, string> = {};
    if (!form.store_name.trim()) e.store_name = "Informe o nome da loja";
    if (!form.segmento) e.segmento = "Selecione um segmento";
    if (form.whatsapp.replace(/\D/g, "").length < 10) e.whatsapp = "WhatsApp inválido";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit() {
    if (!validate()) return;
    setSaving(true);
    try {
      const { error: upErr } = await supabase
        .from("tenants")
        .update({
          store_name: form.store_name.trim(),
          whatsapp_phone: form.whatsapp,
          document: form.documento,
          logo_url: logoPath,
          address: {
            cep: form.cep,
            numero: form.numero,
            rua: form.rua,
            bairro: form.bairro,
            cidade: form.cidade,
            estado: form.estado,
          },
          settings: {
            ...settings,
            segmento: form.segmento,
            email_contato: form.email,
            horario: { abre: form.abre, fecha: form.fecha },
          },
        })
        .eq("id", tenantId);
      if (upErr) throw upErr;

      const { error: stepErr } = await supabase
        .from("onboarding_steps")
        .upsert({ tenant_id: tenantId, step: "store_data" }, { onConflict: "tenant_id,step" });
      if (stepErr) throw stepErr;

      toast.success("Dados da loja salvos!");
      clearDraft();
      onComplete();
    } catch (e) {
      console.error(e);
      toast.error("Não foi possível salvar. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Logo */}
      <div>
        <Label className="mb-2 block">Logo da loja</Label>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleLogoUpload(e.target.files[0])}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="w-[120px] h-[120px] rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 hover:bg-slate-100 flex flex-col items-center justify-center transition-colors overflow-hidden relative"
        >
          {uploading ? (
            <Loader2 className="w-6 h-6 animate-spin text-slate-400" />
          ) : logoPreview ? (
            <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
          ) : (
            <>
              <Camera className="w-6 h-6 text-slate-400" />
              <span className="text-[11px] text-slate-400 font-medium mt-1">
                Clique para enviar
              </span>
            </>
          )}
        </button>
      </div>

      {/* Nome + segmento */}
      <div className="space-y-4">
        <div>
          <Label>Nome fantasia da loja *</Label>
          <Input
            value={form.store_name}
            onChange={(e) => set("store_name", e.target.value)}
            placeholder="Ex: Boutique da Maria"
            className={cn("h-11 mt-1", errors.store_name && "border-red-500")}
          />
          {errors.store_name && <p className="text-xs text-red-600 mt-1">{errors.store_name}</p>}
        </div>
        <div>
          <Label>Segmento *</Label>
          <Select value={form.segmento} onValueChange={(v) => set("segmento", v)}>
            <SelectTrigger className={cn("h-11 mt-1", errors.segmento && "border-red-500")}>
              <SelectValue placeholder="Selecione o segmento" />
            </SelectTrigger>
            <SelectContent>
              {SEGMENTOS.map((s) => (
                <SelectItem key={s.v} value={s.v}>
                  {s.l}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.segmento && <p className="text-xs text-red-600 mt-1">{errors.segmento}</p>}
        </div>
      </div>

      {/* Contato */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>WhatsApp da loja *</Label>
          <Input
            value={form.whatsapp}
            onChange={(e) => set("whatsapp", maskPhone(e.target.value))}
            placeholder="(99) 99999-9999"
            className={cn("h-11 mt-1", errors.whatsapp && "border-red-500")}
          />
          {errors.whatsapp && <p className="text-xs text-red-600 mt-1">{errors.whatsapp}</p>}
        </div>
        <div>
          <Label>E-mail de contato</Label>
          <Input
            type="email"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="loja@email.com"
            className="h-11 mt-1"
          />
        </div>
      </div>

      {/* Endereço */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>CEP</Label>
          <Input
            value={form.cep}
            onChange={(e) => set("cep", maskCep(e.target.value))}
            onBlur={(e) => fetchCep(e.target.value)}
            placeholder="00000-000"
            className="h-11 mt-1"
          />
        </div>
        <div>
          <Label>Número</Label>
          <Input
            value={form.numero}
            onChange={(e) => set("numero", e.target.value)}
            placeholder="Ex: 123"
            className="h-11 mt-1"
          />
        </div>
        <div className="col-span-2">
          <Label>Rua / Logradouro</Label>
          <Input
            value={form.rua}
            onChange={(e) => set("rua", e.target.value)}
            className="h-11 mt-1"
          />
        </div>
        <div>
          <Label>Bairro</Label>
          <Input
            value={form.bairro}
            onChange={(e) => set("bairro", e.target.value)}
            className="h-11 mt-1"
          />
        </div>
        <div>
          <Label>Cidade</Label>
          <Input
            value={form.cidade}
            onChange={(e) => set("cidade", e.target.value)}
            className="h-11 mt-1"
          />
        </div>
        <div className="col-span-2">
          <Label>Estado</Label>
          <Select value={form.estado} onValueChange={(v) => set("estado", v)}>
            <SelectTrigger className="h-11 mt-1">
              <SelectValue placeholder="UF" />
            </SelectTrigger>
            <SelectContent>
              {UFS.map((u) => (
                <SelectItem key={u} value={u}>
                  {u}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Horário */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Abre às</Label>
          <Input
            type="time"
            value={form.abre}
            onChange={(e) => set("abre", e.target.value)}
            className="h-11 mt-1"
          />
        </div>
        <div>
          <Label>Fecha às</Label>
          <Input
            type="time"
            value={form.fecha}
            onChange={(e) => set("fecha", e.target.value)}
            className="h-11 mt-1"
          />
        </div>
      </div>

      {/* Documento */}
      <div className="space-y-2">
        <Label>Documento</Label>
        <div className="flex gap-3 mb-2">
          {(["cpf", "cnpj"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setForm((f) => ({ ...f, tipo_doc: t, documento: "" }))}
              className={cn(
                "flex-1 h-10 rounded-lg border text-sm font-medium transition-colors",
                form.tipo_doc === t
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-slate-200 text-slate-600",
              )}
            >
              {t === "cpf" ? "Pessoa Física (CPF)" : "Pessoa Jurídica (CNPJ)"}
            </button>
          ))}
        </div>
        <Input
          value={form.documento}
          onChange={(e) => set("documento", maskCpfCnpj(e.target.value, form.tipo_doc))}
          placeholder={form.tipo_doc === "cpf" ? "000.000.000-00" : "00.000.000/0000-00"}
          className="h-11"
        />
      </div>

      {/* Tip */}
      <div className="rounded-xl bg-blue-50 border border-blue-200 border-l-4 border-l-blue-600 px-4 py-3 text-sm text-blue-900">
        💡 Uma logo profissional aumenta a confiança do cliente em até 40%.
      </div>

      {/* Action */}
      <div className="flex justify-end pt-2">
        <Button
          onClick={handleSubmit}
          disabled={saving}
          className="bg-blue-600 hover:bg-blue-700 text-white h-11 px-6 font-bold min-w-[180px]"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "Salvar e continuar →"}
        </Button>
      </div>
    </div>
  );
}

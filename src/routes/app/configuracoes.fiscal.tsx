/**
 * VENDY360-DOC — Configurações › Fiscal
 * Arquivo: src/routes/app/configuracoes.fiscal.tsx
 *
 * Tela de configuração fiscal (NFC-e via Focus NFe).
 * - Switch "ativo" controla emissão.
 * - Upload do certificado A1 (.pfx) vai pra edge function focus-nfe-upload-certificate;
 *   o arquivo e a senha NUNCA são persistidos no banco.
 */

import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  IconCertificate,
  IconBuildingStore,
  IconUpload,
  IconLoader2,
  IconCheck,
} from "@tabler/icons-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTenant } from "@/hooks/use-tenant";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export const Route = createFileRoute("/app/configuracoes/fiscal")({
  component: ConfiguracoesFiscalPage,
});

// ---------- Constantes ----------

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

const REGIMES = [
  { value: "simples_nacional", label: "Simples Nacional" },
  { value: "lucro_presumido", label: "Lucro Presumido" },
  { value: "lucro_real", label: "Lucro Real" },
] as const;

type Regime = (typeof REGIMES)[number]["value"];

// ---------- Helpers ----------

function maskCNPJ(v: string): string {
  const d = v.replace(/\D/g, "").slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, "$1.$2")
    .replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1/$2")
    .replace(/(\d{4})(\d)/, "$1-$2");
}

function maskCEP(v: string): string {
  return v
    .replace(/\D/g, "")
    .slice(0, 8)
    .replace(/^(\d{5})(\d)/, "$1-$2");
}

function validaCNPJ(cnpj: string): boolean {
  const d = cnpj.replace(/\D/g, "");
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const calc = (base: string, pesos: number[]) => {
    const sum = base.split("").reduce((acc, n, i) => acc + parseInt(n, 10) * pesos[i], 0);
    const r = sum % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const p1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const p2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const d1 = calc(d.slice(0, 12), p1);
  const d2 = calc(d.slice(0, 12) + d1, p2);
  return d1 === parseInt(d[12], 10) && d2 === parseInt(d[13], 10);
}

async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = reader.result as string;
      resolve(res.split(",")[1] ?? "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ---------- Tipos ----------

interface FiscalForm {
  ativo: boolean;
  cnpj: string;
  razao_social: string;
  nome_fantasia: string;
  inscricao_estadual: string;
  regime_tributario: Regime | "";
  uf: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  cep: string;
  ambiente: "homologacao" | "producao";
}

const EMPTY: FiscalForm = {
  ativo: false,
  cnpj: "",
  razao_social: "",
  nome_fantasia: "",
  inscricao_estadual: "",
  regime_tributario: "",
  uf: "",
  logradouro: "",
  numero: "",
  complemento: "",
  bairro: "",
  cidade: "",
  cep: "",
  ambiente: "homologacao",
};

// ---------- Componente ----------

function ConfiguracoesFiscalPage() {
  const { tenantId, tenant } = useTenant();
  const qc = useQueryClient();
  const [form, setForm] = React.useState<FiscalForm>(EMPTY);
  const [pfxFile, setPfxFile] = React.useState<File | null>(null);
  const [pfxSenha, setPfxSenha] = React.useState("");

  // Limites do plano (limite_notas_mes pode vir do plan_prices/features; usamos fallback do banco)
  const limiteFromPlan: number | null =
    (tenant?.features as Record<string, any> | undefined)?.limite_notas_mes ?? null;

  // Query: configuracoes_fiscais
  const { data: cfg, isLoading } = useQuery({
    queryKey: ["configuracoes_fiscais", tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data, error } = await supabase
        .from("configuracoes_fiscais")
        .select("*")
        .eq("tenant_id", tenantId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  // Hidrata o form quando a query carrega
  React.useEffect(() => {
    if (!cfg) return;
    setForm({
      ativo: !!cfg.ativo,
      cnpj: maskCNPJ(cfg.cnpj ?? ""),
      razao_social: cfg.razao_social ?? "",
      nome_fantasia: cfg.nome_fantasia ?? "",
      inscricao_estadual: cfg.inscricao_estadual ?? "",
      regime_tributario: (cfg.regime_tributario as Regime) ?? "",
      uf: cfg.uf ?? "",
      logradouro: cfg.logradouro ?? "",
      numero: cfg.numero ?? "",
      complemento: cfg.complemento ?? "",
      bairro: cfg.bairro ?? "",
      cidade: cfg.cidade ?? "",
      cep: maskCEP(cfg.cep ?? ""),
      ambiente: ((cfg as any).ambiente as "homologacao" | "producao") ?? "homologacao",
    });
  }, [cfg]);

  const set = <K extends keyof FiscalForm>(k: K, v: FiscalForm[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  // Salvar dados da empresa (sem o certificado — esse vai pela edge function)
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("Sem tenant");
      if (!validaCNPJ(form.cnpj)) throw new Error("CNPJ inválido");

      const payload = {
        tenant_id: tenantId,
        ativo: form.ativo,
        cnpj: form.cnpj.replace(/\D/g, ""),
        razao_social: form.razao_social.trim(),
        nome_fantasia: form.nome_fantasia.trim() || null,
        inscricao_estadual: form.inscricao_estadual.trim() || null,
        regime_tributario: form.regime_tributario as Regime,
        uf: form.uf,
        logradouro: form.logradouro || null,
        numero: form.numero || null,
        complemento: form.complemento || null,
        bairro: form.bairro || null,
        cidade: form.cidade || null,
        cep: form.cep ? form.cep.replace(/\D/g, "") : null,
        ambiente: form.ambiente,
      };

      const { error } = await supabase
        .from("configuracoes_fiscais")
        .upsert(payload, { onConflict: "tenant_id" });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Configurações fiscais salvas.");
      qc.invalidateQueries({ queryKey: ["configuracoes_fiscais", tenantId] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao salvar"),
  });

  // Upload do certificado A1 via edge function
  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!pfxFile) throw new Error("Selecione o arquivo .pfx");
      if (!pfxSenha) throw new Error("Informe a senha do certificado");
      if (!cfg) throw new Error("Salve os dados da empresa antes de enviar o certificado.");
      if (!validaCNPJ(form.cnpj)) throw new Error("CNPJ inválido");

      const pfx_base64 = await fileToBase64(pfxFile);
      const { data, error } = await supabase.functions.invoke("focus-nfe-upload-certificate", {
        body: {
          pfx_base64,
          senha: pfxSenha,
          cnpj: form.cnpj.replace(/\D/g, ""),
          razao_social: form.razao_social,
          nome_fantasia: form.nome_fantasia || null,
          inscricao_estadual: form.inscricao_estadual || null,
          regime_tributario: form.regime_tributario,
          uf: form.uf,
          logradouro: form.logradouro || null,
          numero: form.numero || null,
          complemento: form.complemento || null,
          bairro: form.bairro || null,
          cidade: form.cidade || null,
          cep: form.cep ? form.cep.replace(/\D/g, "") : null,
          ambiente: form.ambiente,
        },
      });
      if (error) throw error;
      if ((data as any)?.error) throw new Error((data as any).message ?? (data as any).error);
    },
    onSuccess: () => {
      toast.success("Certificado enviado e validado.");
      setPfxFile(null);
      setPfxSenha("");
      qc.invalidateQueries({ queryKey: ["configuracoes_fiscais", tenantId] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Falha no upload do certificado"),
  });

  const obrigatoriosOk =
    form.razao_social.trim().length >= 2 &&
    validaCNPJ(form.cnpj) &&
    !!form.regime_tributario &&
    !!form.uf;

  const limite = cfg?.limite_notas_mes ?? limiteFromPlan ?? 150;
  const emitidas = cfg?.notas_emitidas_mes_atual ?? 0;
  const pct = limite > 0 ? Math.min(100, (emitidas / limite) * 100) : 0;

  // Badge de status do certificado
  const status = cfg?.certificado_status ?? "pendente";
  const badge = (() => {
    switch (status) {
      case "valido":
        return {
          label: "Certificado válido",
          bg: "bg-[#1A56DB]/10",
          fg: "text-[#1A56DB]",
          border: "border-[#1A56DB]/30",
        };
      case "vencido":
        return {
          label: "Certificado vencido",
          bg: "bg-red-50",
          fg: "text-red-700",
          border: "border-red-200",
        };
      case "invalido":
        return {
          label: "Certificado inválido",
          bg: "bg-red-50",
          fg: "text-red-700",
          border: "border-red-200",
        };
      default:
        return {
          label: "Certificado pendente",
          bg: "bg-amber-50",
          fg: "text-amber-700",
          border: "border-amber-200",
        };
    }
  })();

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-600">
          <IconBuildingStore className="w-6 h-6" stroke={1.5} />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Configuração Fiscal
          </h1>
          <p className="text-sm text-slate-500">Emissão de NFC-e via Focus NFe</p>
        </div>
      </div>

      {/* Switch ativo */}
      <Card className="border border-slate-200 rounded-2xl p-6">
        <div className="flex items-start justify-between gap-6">
          <div className="space-y-1">
            <Label className="text-sm font-semibold text-slate-900">
              Ativar emissão de notas fiscais
            </Label>
            <p className="text-xs text-slate-500">
              Quando desligado, a loja não emite NFC-e. Você pode preparar os dados e ativar depois.
            </p>
          </div>
          <Switch checked={form.ativo} onCheckedChange={(v) => set("ativo", v)} />
        </div>
      </Card>

      {/* Ambiente de emissão */}
      <div className="flex items-center justify-between rounded-[14px] border border-[#E7E7EC] p-4 mt-3">
        <div>
          <p className="text-sm font-semibold">Ambiente de emissão</p>
          <p className="text-[12px] text-slate-500">
            {form.ambiente === "producao"
              ? "PRODUÇÃO — as notas têm valor fiscal real."
              : "Homologação — ambiente de teste, sem valor fiscal."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[12px]">Homologação</span>
          <Switch
            checked={form.ambiente === "producao"}
            onCheckedChange={(v) => {
              set("ambiente", v ? "producao" : "homologacao");
              if (v) {
                toast.message(
                  "Ao ativar produção, reenvie o certificado para registrá-lo no ambiente de produção.",
                );
              }
            }}
          />
          <span className="text-[12px] font-semibold">Produção</span>
        </div>
      </div>

      {!form.ativo ? (
        <Card className="border border-amber-200 bg-amber-50/40 rounded-2xl p-6">
          <p className="text-sm text-amber-800 font-semibold">
            Emissão de notas desativada. Ative no topo desta página para configurar e começar a
            emitir NFC-e.
          </p>
        </Card>
      ) : (
        <>
          {/* Dados da empresa */}
          <Card className="border border-slate-200 rounded-2xl p-6 space-y-5">
            <h2 className="text-sm font-semibold text-slate-900">Dados da empresa</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Razão social *">
                <Input
                  value={form.razao_social}
                  onChange={(e) => set("razao_social", e.target.value)}
                  className="h-10"
                />
              </Field>
              <Field label="Nome fantasia">
                <Input
                  value={form.nome_fantasia}
                  onChange={(e) => set("nome_fantasia", e.target.value)}
                  className="h-10"
                />
              </Field>
              <Field
                label="CNPJ *"
                hint={form.cnpj && !validaCNPJ(form.cnpj) ? "CNPJ inválido" : undefined}
              >
                <Input
                  value={form.cnpj}
                  onChange={(e) => set("cnpj", maskCNPJ(e.target.value))}
                  placeholder="00.000.000/0000-00"
                  className="h-10"
                />
              </Field>
              <Field label="Inscrição estadual">
                <Input
                  value={form.inscricao_estadual}
                  onChange={(e) => set("inscricao_estadual", e.target.value)}
                  className="h-10"
                />
              </Field>
              <Field label="Regime tributário *">
                <Select
                  value={form.regime_tributario}
                  onValueChange={(v) => set("regime_tributario", v as Regime)}
                >
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {REGIMES.map((r) => (
                      <SelectItem key={r.value} value={r.value}>
                        {r.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="UF *">
                <Select value={form.uf} onValueChange={(v) => set("uf", v)}>
                  <SelectTrigger className="h-10">
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    {UFS.map((u) => (
                      <SelectItem key={u} value={u}>
                        {u}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
              <div className="md:col-span-3">
                <Field label="Logradouro">
                  <Input
                    value={form.logradouro}
                    onChange={(e) => set("logradouro", e.target.value)}
                    className="h-10"
                  />
                </Field>
              </div>
              <div className="md:col-span-1">
                <Field label="Número">
                  <Input
                    value={form.numero}
                    onChange={(e) => set("numero", e.target.value)}
                    className="h-10"
                  />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="Complemento">
                  <Input
                    value={form.complemento}
                    onChange={(e) => set("complemento", e.target.value)}
                    className="h-10"
                  />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="Bairro">
                  <Input
                    value={form.bairro}
                    onChange={(e) => set("bairro", e.target.value)}
                    className="h-10"
                  />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="Cidade">
                  <Input
                    value={form.cidade}
                    onChange={(e) => set("cidade", e.target.value)}
                    className="h-10"
                  />
                </Field>
              </div>
              <div className="md:col-span-2">
                <Field label="CEP">
                  <Input
                    value={form.cep}
                    onChange={(e) => set("cep", maskCEP(e.target.value))}
                    placeholder="00000-000"
                    className="h-10"
                  />
                </Field>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                onClick={() => saveMutation.mutate()}
                disabled={!obrigatoriosOk || saveMutation.isPending || isLoading}
                className="bg-[#1A56DB] hover:bg-[#3d30d4] text-white font-semibold h-10 rounded-xl"
              >
                {saveMutation.isPending ? (
                  <>
                    <IconLoader2 className="w-4 h-4 mr-2 animate-spin" stroke={1.5} /> Salvando...
                  </>
                ) : (
                  <>
                    <IconCheck className="w-4 h-4 mr-2" stroke={1.5} /> Salvar
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* Certificado A1 */}
          <Card className="border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <IconCertificate className="w-5 h-5 text-slate-600" stroke={1.5} />
                <h2 className="text-sm font-semibold text-slate-900">
                  Certificado Digital A1 (.pfx)
                </h2>
              </div>
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-full border ${badge.bg} ${badge.fg} ${badge.border}`}
              >
                {badge.label}
                {cfg?.certificado_validade
                  ? ` · até ${new Date(cfg.certificado_validade).toLocaleDateString("pt-BR")}`
                  : ""}
              </span>
            </div>

            <p className="text-xs text-slate-500">
              O arquivo e a senha são enviados diretamente para o Focus NFe e{" "}
              <strong>não são armazenados</strong> no Vendy360. Após o envio, mantemos somente o
              identificador e a validade do certificado.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Field label="Arquivo .pfx">
                <Input
                  type="file"
                  accept=".pfx,application/x-pkcs12"
                  onChange={(e) => setPfxFile(e.target.files?.[0] ?? null)}
                  className="h-10"
                />
              </Field>
              <Field label="Senha do certificado">
                <Input
                  type="password"
                  value={pfxSenha}
                  onChange={(e) => setPfxSenha(e.target.value)}
                  autoComplete="new-password"
                  className="h-10"
                />
              </Field>
            </div>

            <div className="flex justify-end">
              <Button
                onClick={() => uploadMutation.mutate()}
                disabled={!pfxFile || !pfxSenha || uploadMutation.isPending || !cfg}
                className="bg-slate-900 hover:bg-slate-800 text-white font-semibold h-10 rounded-xl"
              >
                {uploadMutation.isPending ? (
                  <>
                    <IconLoader2 className="w-4 h-4 mr-2 animate-spin" stroke={1.5} /> Enviando...
                  </>
                ) : (
                  <>
                    <IconUpload className="w-4 h-4 mr-2" stroke={1.5} /> Enviar certificado
                  </>
                )}
              </Button>
            </div>
          </Card>

          {/* Consumo do plano */}
          <Card className="border border-slate-200 rounded-2xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Notas emitidas neste mês</h2>
              <span className="text-xs font-semibold text-slate-600">
                {emitidas} / {limite}
              </span>
            </div>
            <Progress value={pct} className="h-2" />
            <p className="text-xs text-slate-500">
              O limite mensal é definido pelo seu plano e zera automaticamente todo dia 1.
            </p>
          </Card>
        </>
      )}
    </div>
  );
}

// ---------- Field helper ----------

function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-semibold text-slate-700">{label}</Label>
      {children}
      {hint && <p className="text-xs font-semibold text-red-600">{hint}</p>}
    </div>
  );
}

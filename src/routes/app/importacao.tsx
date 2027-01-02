/**
 * VENDY360-DOC — Importação em massa
 * Arquivo: src/routes/app/importacao.tsx
 *
 * Upload de planilhas para importar produtos, clientes e fornecedores.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import {
  Upload,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Download,
  History,
  Loader2,
  Table,
  Box,
  Users,
  ChevronRight,
  FileSpreadsheet,
  FileIcon,
  X,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useQueryClient } from "@tanstack/react-query";
import type { Json } from "@/integrations/supabase/types";
import {
  ehFormatoEstoque,
  emLotes,
  lerPlanilhaEstoque,
  parseCsv,
  type ErroLinha,
} from "@/lib/importar-estoque";
import { ScrollArea } from "@/components/ui/scroll-area";

export const Route = createFileRoute("/app/importacao")({
  component: Importacao,
});

type Step = "type" | "upload" | "mapping" | "preview" | "processing" | "result";

interface FieldMapping {
  [key: string]: string;
}

type MigrationJobStatus =
  | "draft"
  | "pending"
  | "processing"
  | "completed"
  | "error"
  | "pendente"
  | "processando"
  | "concluido"
  | "erro";

type MigrationJobProgress = {
  status?: MigrationJobStatus | string | null;
  total_linhas?: number | null;
  importadas?: number | null;
  erros?: number | null;
};

const FIELD_OPTIONS: Record<string, { label: string; required?: boolean }[]> = {
  clientes: [
    { label: "nome", required: true },
    { label: "documento" },
    { label: "email" },
    { label: "whatsapp", required: true },
    { label: "data_nascimento" },
  ],
  produtos: [
    { label: "Nome do Produto", required: true },
    { label: "Valor de Venda", required: true },
    { label: "Valor de Custo", required: true },
    { label: "Quantidade em Estoque", required: true },
    { label: "Cor" },
    { label: "Tamanho" },
    { label: "Variante" },
    { label: "Código de Barras" },
    { label: "SKU" },
    { label: "Categoria" },
    { label: "Marca" },
    { label: "Fornecedor" },
    { label: "NCM" },
  ],
  funcionarios: [
    { label: "nome", required: true },
    { label: "cpf", required: true },
    { label: "cargo" },
    { label: "salario_base" },
    { label: "data_admissao" },
    { label: "tipo_contrato" },
  ],
  estoque: [
    { label: "loja_id", required: true },
    { label: "variante_id", required: true },
    { label: "quantidade", required: true },
  ],
};

function Importacao() {
  const { tenantId } = useTenant();
  const [step, setStep] = useState<Step>("type");
  const [importType, setImportType] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [columns, setColumns] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<any[]>([]);
  const [mapping, setMapping] = useState<FieldMapping>({});
  const [progress, setProgress] = useState(0);
  const [totalRows, setTotalRows] = useState(0);
  const [importadas, setImportadas] = useState(0);
  const [erros, setErros] = useState(0);
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();
  const [resumo, setResumo] = useState<{
    novos: number;
    variacoes: number;
    atualizados: number;
    semEstoque: number;
    divergentes: number;
    erros: { nome?: string; linhas: number[]; motivo: string }[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const applyJobProgress = (job: MigrationJobProgress) => {
    const importadasAtual = job.importadas || 0;
    const errosAtual = job.erros || 0;
    const total = job.total_linhas || totalRows || 1;
    const current = importadasAtual + errosAtual;

    setImportadas(importadasAtual);
    setErros(errosAtual);
    setProgress(Math.min(100, Math.round((current / total) * 100)));

    if (job.status === "completed" || job.status === "concluido") {
      setProgress(100);
      setLoading(false);
      setStep("result");
    }

    if (job.status === "error" || job.status === "erro") {
      setLoading(false);
      toast.error("A importação falhou. Baixe o log de erros para revisar os registros.");
      setStep("result");
    }
  };

  const refreshJobProgress = async (currentJobId: string) => {
    const { data, error } = await supabase
      .from("migration_jobs")
      .select("status,total_linhas,importadas,erros")
      .eq("id", currentJobId)
      .single();

    if (error) throw error;
    applyJobProgress(data as MigrationJobProgress);
    return data as MigrationJobProgress;
  };

  const downloadTemplateProdutos = () => {
    const headers = [
      "Nome do Produto",
      "Cor",
      "Tamanho",
      "Valor de Venda",
      "Valor de Custo",
      "Quantidade em Estoque",
      "Código de Barras",
      "SKU",
      "Categoria",
      "Marca",
      "Fornecedor",
      "NCM",
    ];
    const exemplos = [
      [
        "Camiseta Basic",
        "Preto",
        "M",
        "49,90",
        "20,00",
        "10",
        "",
        "",
        "Camisetas",
        "Vendy",
        "Fornecedor X",
        "6109.10.00",
      ],
      [
        "Camiseta Basic",
        "Preto",
        "G",
        "49,90",
        "20,00",
        "8",
        "",
        "",
        "Camisetas",
        "Vendy",
        "Fornecedor X",
        "6109.10.00",
      ],
      [
        "Camiseta Basic",
        "Branco",
        "M",
        "49,90",
        "20,00",
        "5",
        "",
        "",
        "Camisetas",
        "Vendy",
        "Fornecedor X",
        "6109.10.00",
      ],
      [
        "Calça Jeans Slim",
        "Azul",
        "40",
        "199,90",
        "80,00",
        "3",
        "",
        "",
        "Calças",
        "Vendy",
        "",
        "6203.42.00",
      ],
    ];
    const sanitizeCsvField = (c: unknown) => {
      let s = String(c ?? "");
      if (/^[=+\-@]/.test(s)) s = "'" + s;
      return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const linhas = [headers, ...exemplos].map((r) => r.map(sanitizeCsvField).join(";"));

    const csv = "\uFEFF" + linhas.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "modelo-produtos-vendy360.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (jobId && step === "processing") {
      let stopped = false;

      const channel = supabase
        .channel(`migration-job-${jobId}`)
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "migration_jobs",
            filter: `id=eq.${jobId}`,
          },
          (payload) => {
            const newJob = payload.new as any;
            applyJobProgress(newJob);
          },
        )
        .subscribe();

      const poll = async () => {
        try {
          const job = await refreshJobProgress(jobId);
          if (
            stopped ||
            job.status === "completed" ||
            job.status === "concluido" ||
            job.status === "error" ||
            job.status === "erro"
          ) {
            return;
          }
        } catch (error) {
          console.error(error);
        }
      };

      void poll();
      const intervalId = window.setInterval(() => {
        void poll();
      }, 2_000);

      return () => {
        stopped = true;
        window.clearInterval(intervalId);
        supabase.removeChannel(channel);
      };
    }
  }, [jobId, step, totalRows]);

  /**
   * Planilha no formato do relatório de estoque (Produto; SKU; Código; Categoria; Marca;
   * Variante; Preço; Custo; Estoque; Mínimo): sobe na hora, sem tela de colunas.
   * Devolve true se reconheceu o formato e já tratou o arquivo.
   */
  const importarRelatorioEstoque = async (arquivo: File): Promise<boolean> => {
    let matriz: string[][];
    if (/\.(xlsx|xls)$/i.test(arquivo.name)) {
      const XLSX = await import("xlsx");
      const wb = XLSX.read(await arquivo.arrayBuffer(), { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      matriz = (XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: "" }) as unknown[][])
        .map((l) => l.map((c) => String(c ?? "")))
        .filter((l) => l.some((c) => c.trim() !== ""));
    } else {
      matriz = parseCsv(await arquivo.text());
    }
    if (!ehFormatoEstoque(matriz)) return false;

    const lida = lerPlanilhaEstoque(matriz);
    setTotalRows(lida.totalLinhas);
    setStep("processing");
    setProgress(0);

    const acum = { novos: 0, variacoes: 0, atualizados: 0, semEstoque: 0 };
    const errosRpc: { nome?: string; linhas: number[]; motivo: string }[] = lida.errosLinha.map(
      (e: ErroLinha) => ({ linhas: [e.linha], motivo: e.motivo }),
    );
    const lotes = emLotes(lida.produtos, 40);
    for (let i = 0; i < lotes.length; i++) {
      const { data, error } = await supabase.rpc("importar_produtos_planilha", {
        _produtos: lotes[i] as unknown as Json,
        _etiquetar: true,
      });
      if (error) {
        for (const p of lotes[i])
          errosRpc.push({
            nome: p.nome,
            linhas: p.variantes.map((v) => v.linha),
            motivo: error.message,
          });
      } else {
        const r = data as {
          produtos_novos: number;
          variacoes_novas: number;
          atualizados: number;
          ignorados_sem_estoque: number;
          erros: { nome: string; linhas: number[]; motivo: string }[];
        };
        acum.novos += r.produtos_novos;
        acum.variacoes += r.variacoes_novas;
        acum.atualizados += r.atualizados;
        acum.semEstoque += r.ignorados_sem_estoque;
        errosRpc.push(...r.erros);
      }
      setProgress(Math.round(((i + 1) / lotes.length) * 100));
    }

    setImportadas(acum.novos + acum.atualizados);
    setErros(errosRpc.length);
    setResumo({ ...acum, divergentes: lida.precosDivergentes, erros: errosRpc });
    setProgress(100);
    setStep("result");
    queryClient.invalidateQueries();
    return true;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error("Arquivo muito grande. Limite de 10MB.");
      return;
    }

    setFile(selectedFile);
    setLoading(true);
    setResumo(null);

    try {
      if (importType === "produtos") {
        try {
          if (await importarRelatorioEstoque(selectedFile)) {
            setLoading(false);
            e.target.value = "";
            return;
          }
        } catch (err) {
          setLoading(false);
          setStep("upload");
          toast.error(err instanceof Error ? err.message : "Não foi possível ler a planilha.");
          e.target.value = "";
          return;
        }
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");

      const fileExt = selectedFile.name.split(".").pop();
      const fileName = `${tenantId}/${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from("migrations")
        .upload(fileName, selectedFile);

      if (uploadError) throw uploadError;

      const { data: jobData, error: jobError } = await supabase
        .from("migration_jobs")
        .insert({
          tenant_id: tenantId as string,
          tipo: importType as string,
          status: "draft",
          arquivo_url: fileName,
          criado_por: user.id,
        })
        .select()
        .single();

      if (jobError) throw jobError;
      setJobId(jobData.id);

      // Call edge function for preview
      const { data: previewData, error: previewError } = await supabase.functions.invoke(
        "process-migration",
        {
          body: { jobId: jobData.id, action: "preview" },
        },
      );

      if (previewError) throw previewError;

      setColumns(previewData.columns);
      setPreviewRows(previewData.previewRows);
      setTotalRows(previewData.totalRows);

      // Auto mapping: para produtos usa aliases; para os demais usa match simples
      const ALIASES_PRODUTOS: Record<string, string[]> = {
        "Nome do Produto": ["nome do produto", "nome", "produto", "descricao", "descrição"],
        Cor: ["cor", "color"],
        Tamanho: ["tamanho", "size", "numeracao", "numeração"],
        Variante: ["variante", "variacao", "variação", "variant"],
        "Valor de Venda": [
          "valor de venda",
          "preco de venda",
          "preço de venda",
          "preco",
          "preço",
          "preco venda",
        ],
        "Valor de Custo": [
          "valor de custo",
          "preco de custo",
          "preço de custo",
          "custo",
          "preco custo",
        ],
        "Quantidade em Estoque": ["quantidade em estoque", "estoque", "quantidade", "qtd", "qtde"],
        "Código de Barras": ["codigo de barras", "código de barras", "ean", "barras"],
        SKU: ["sku", "codigo", "código"],
        Categoria: ["categoria"],
        Marca: ["marca"],
        Fornecedor: ["fornecedor"],
        NCM: ["ncm"],
      };
      const ALIASES_CLIENTES: Record<string, string[]> = {
        nome: ["nome", "cliente", "nome cliente", "nome completo"],
        documento: ["documento", "cpf", "cnpj", "cpf cnpj"],
        email: ["email", "e mail", "e-mail"],
        whatsapp: ["whatsapp", "telefone", "celular", "fone", "contato"],
        data_nascimento: ["data nascimento", "nascimento", "aniversario", "aniversário"],
      };
      const norm = (s: string) =>
        s
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, " ")
          .trim()
          .replace(/\s+/g, " ");
      const initialMapping: FieldMapping = {};
      FIELD_OPTIONS[importType!].forEach((field) => {
        if (importType === "produtos") {
          const aliases = ALIASES_PRODUTOS[field.label] ?? [field.label];
          const match = previewData.columns.find((col: string) =>
            aliases.some((a) => norm(col) === norm(a)),
          );
          if (match) initialMapping[field.label] = match;
        } else if (importType === "clientes") {
          const aliases = ALIASES_CLIENTES[field.label] ?? [field.label];
          const match = previewData.columns.find((col: string) =>
            aliases.some((a) => norm(col) === norm(a)),
          );
          if (match) initialMapping[field.label] = match;
        } else {
          const match = previewData.columns.find(
            (col: string) =>
              col.toLowerCase().includes(field.label.toLowerCase()) ||
              field.label.toLowerCase().includes(col.toLowerCase()),
          );
          if (match) initialMapping[field.label] = match;
        }
      });
      setMapping(initialMapping);

      setStep("mapping");
    } catch (error: any) {
      console.error(error);
      toast.error("Erro no upload: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const startImport = async () => {
    setLoading(true);
    try {
      // Validate mapping
      const requiredFields = (FIELD_OPTIONS[importType as keyof typeof FIELD_OPTIONS] || []).filter(
        (f) => f.required,
      );
      const missingFields = requiredFields.filter((f) => !mapping[f.label]);

      if (missingFields.length > 0) {
        toast.error(
          `Campos obrigatórios não mapeados: ${missingFields.map((f) => f.label).join(", ")}`,
        );
        setLoading(false);
        return;
      }

      await supabase
        .from("migration_jobs")
        .update({ mapeamento: mapping, status: "pending" })
        .eq("id", jobId!);

      setStep("processing");
      setProgress(0);
      setImportadas(0);
      setErros(0);
      setLoading(false);

      // Call edge function to start import
      void supabase.functions
        .invoke("process-migration", {
          body: { jobId: jobId!, action: "import" },
        })
        .then(({ error }) => {
          if (error) console.error("process-migration error:", error);
          return refreshJobProgress(jobId!);
        })
        .catch((error: any) => {
          // A função pode continuar rodando no servidor mesmo se a conexão do
          // browser cair. Não mostramos erro aqui; o polling do useEffect
          // atualiza o progresso e detecta a conclusão.
          console.error("invoke process-migration falhou (polling assume):", error);
        });
    } catch (error: any) {
      toast.error("Erro ao iniciar importação: " + error.message);
      setLoading(false);
    }
  };

  const types = [
    {
      id: "clientes",
      title: "Clientes",
      icon: <Users className="w-6 h-6" />,
      desc: "Nome, CPF, WhatsApp e Email",
    },
    {
      id: "produtos",
      title: "Produtos",
      icon: <Box className="w-6 h-6" />,
      desc: "Nome, SKU, Preço e Categoria",
    },
    {
      id: "estoque",
      title: "Estoque",
      icon: <Table className="w-6 h-6" />,
      desc: "Quantidade por Variante",
    },
    {
      id: "funcionarios",
      title: "Funcionários",
      icon: <Users className="w-6 h-6" />,
      desc: "Dados cadastrais e contrato",
    },
  ];

  const CAMPOS = FIELD_OPTIONS[importType as keyof typeof FIELD_OPTIONS] || [];
  const etapaAtual =
    step === "type" || step === "upload" ? 1 : step === "mapping" || step === "preview" ? 2 : 3;
  const tipoLabel: Record<string, string> = {
    produtos: "produtos",
    clientes: "clientes",
    estoque: "linhas de estoque",
    funcionarios: "funcionários",
  };

  return (
    <div className="space-y-5 pb-20">
      {/* Cabeçalho */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-[#101828]">Importação</h1>
        </div>
        <div className="flex gap-2">
          {importType === "produtos" && (
            <Button
              variant="outline"
              type="button"
              onClick={downloadTemplateProdutos}
              className="rounded-lg gap-2"
            >
              <Download className="w-4 h-4" /> Baixar modelo
            </Button>
          )}
          {step !== "type" && step !== "processing" && (
            <Button variant="outline" onClick={() => setStep("type")} className="rounded-lg">
              Cancelar
            </Button>
          )}
        </div>
      </div>

      {/* Etapas */}
      <div className="flex flex-wrap gap-2" aria-label="Etapas da importação">
        {[
          { n: 1, label: "Enviar planilha", on: step === "type" || step === "upload" },
          { n: 2, label: "Conferir colunas", on: step === "mapping" || step === "preview" },
          { n: 3, label: "Importar", on: step === "processing" || step === "result" },
        ].map((e) => {
          const atual = e.on;
          const feita = e.n < etapaAtual;
          return (
            <div
              key={e.n}
              className={cn(
                "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold",
                atual
                  ? "border-[#1A56DB] bg-[#EEF3FF] text-[#1A44B4]"
                  : "border-[#E4E7EC] bg-white text-[#667085]",
              )}
            >
              <span>
                {e.n}. {e.label}
              </span>
              {feita && <span className="text-xs font-medium text-emerald-600">feita</span>}
              {atual && <span className="text-xs font-medium">agora</span>}
            </div>
          );
        })}
      </div>

      {step === "type" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {types.map((t) => (
            <Card
              key={t.id}
              onClick={() => {
                setImportType(t.id);
                setStep("upload");
              }}
              className="border-none shadow-sm bg-white hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer p-8 rounded-[32px] group border border-transparent"
            >
              <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-blue-600 group-hover:text-white transition-all mb-6">
                {t.icon}
              </div>
              <h3 className="text-xl font-black text-slate-900 mb-2">{t.title}</h3>
              <p className="text-sm font-bold text-slate-500 leading-relaxed">{t.desc}</p>
              <div className="mt-6 flex items-center text-blue-600 font-black text-xs uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all">
                Selecionar <ChevronRight className="w-4 h-4 ml-1" />
              </div>
            </Card>
          ))}
        </div>
      )}

      {step === "upload" && (
        <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
          <div className="p-12 text-center">
            <div
              onClick={() => fileInputRef.current?.click()}
              className="w-full max-w-xl mx-auto border-4 border-dashed border-slate-100 rounded-[40px] p-16 hover:border-blue-200 hover:bg-blue-50/30 transition-all cursor-pointer group"
            >
              <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-8 text-blue-600 group-hover:scale-110 transition-transform">
                {loading ? (
                  <Loader2 className="w-10 h-10 animate-spin" />
                ) : (
                  <Upload className="w-10 h-10" />
                )}
              </div>
              <h2 className="text-2xl font-black text-slate-900 mb-2">
                Clique para carregar o arquivo de {importType}
              </h2>
              <p className="text-slate-500 font-bold mb-8 italic">
                Arraste um arquivo .xlsx ou .csv (Máx 10MB)
              </p>
              <Input
                type="file"
                className="hidden"
                ref={fileInputRef}
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                disabled={loading}
              />
            </div>
            {importType === "produtos" && (
              <div className="max-w-xl mx-auto mt-8 space-y-4">
                <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-left">
                  <p className="text-sm font-bold text-amber-800 mb-1">Como montar sua planilha</p>
                  <p className="text-xs font-medium text-amber-700 leading-relaxed">
                    Cada linha é uma <b>variação</b> (Cor + Tamanho). Linhas com o mesmo
                    <b> Nome do Produto</b> viram <b>1 produto com várias variações</b>.
                    Obrigatórios: Nome, Cor, Tamanho, Valor de Venda, Valor de Custo, Quantidade. Se
                    SKU ou Código de Barras vierem vazios, geramos automaticamente.
                  </p>
                </div>
                <Button
                  variant="outline"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    downloadTemplateProdutos();
                  }}
                  className="rounded-xl font-black h-11 gap-2"
                >
                  <Download className="w-4 h-4" /> Baixar modelo (.csv)
                </Button>
              </div>
            )}
          </div>
        </Card>
      )}

      {step === "mapping" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E4E7EC] bg-white">
            <div className="flex items-center justify-between border-b border-[#E4E7EC] px-5 py-4">
              <h2 className="text-base font-semibold text-[#101828]">Conferir colunas</h2>
              <span className="rounded-full bg-[#EEF3FF] px-3 py-1 text-xs font-semibold text-[#1A44B4]">
                {totalRows} linhas
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="text-xs uppercase tracking-wide text-[#667085]">
                    <th className="px-5 py-3 font-semibold">Na sua planilha</th>
                    <th className="px-5 py-3 font-semibold">No Vendy360</th>
                    <th className="px-5 py-3 font-semibold">Exemplo</th>
                  </tr>
                </thead>
                <tbody>
                  {CAMPOS.map((field) => (
                    <tr key={field.label} className="border-t border-[#E4E7EC]">
                      <td className="px-5 py-3">
                        <select
                          aria-label={`Coluna da planilha para ${field.label}`}
                          className="h-10 w-full max-w-[260px] rounded-lg border border-[#E4E7EC] bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-[#1A56DB]"
                          value={mapping[field.label] || ""}
                          onChange={(e) =>
                            setMapping({ ...mapping, [field.label]: e.target.value })
                          }
                        >
                          <option value="">Ignorar</option>
                          {columns.map((col) => (
                            <option key={col} value={col}>
                              {col}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3 font-medium text-[#101828]">
                        {field.label.replace(/_/g, " ")}
                        {field.required && <span className="ml-1 text-red-500">*</span>}
                      </td>
                      <td className="px-5 py-3 text-[#475467]">
                        {mapping[field.label]
                          ? (previewRows[0]?.[mapping[field.label]]?.toString() ?? "—")
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-xl border border-[#E4E7EC] bg-[#EEF3FF] px-5 py-3 text-sm text-[#1A44B4]">
            Antes de importar, o sistema mostra o que vai mudar. Dá para desfazer em até 24 h.
          </div>

          <div className="rounded-xl border border-[#E4E7EC] bg-white">
            <div className="border-b border-[#E4E7EC] px-5 py-4">
              <h2 className="text-base font-semibold text-[#101828]">Prévia</h2>
              <p className="text-xs text-[#667085]">
                Os 5 primeiros registros como serão importados.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-xs uppercase tracking-wide text-[#667085]">
                    {CAMPOS.map((f) => (
                      <th key={f.label} className="min-w-[130px] px-4 py-3 font-semibold">
                        {f.label.replace(/_/g, " ")}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {previewRows.map((row, i) => (
                    <tr key={i} className="border-t border-[#E4E7EC]">
                      {CAMPOS.map((f) => (
                        <td key={f.label} className="px-4 py-3 text-[#475467]">
                          {mapping[f.label] ? row[mapping[f.label]]?.toString() || "—" : "—"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              onClick={startImport}
              disabled={loading}
              className="h-11 rounded-lg bg-[#1A56DB] px-6 font-semibold hover:bg-[#1A44B4]"
            >
              {loading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                `Importar ${totalRows} ${tipoLabel[importType || ""] || "registros"}`
              )}
            </Button>
          </div>
        </div>
      )}

      {step === "processing" && (
        <Card className="border-none shadow-sm bg-white rounded-[32px] p-16 text-center max-w-2xl mx-auto">
          <div className="relative w-32 h-32 mx-auto mb-12">
            <div className="absolute inset-0 border-8 border-slate-50 rounded-full"></div>
            <div
              className="absolute inset-0 border-8 border-blue-600 rounded-full"
              style={{ clipPath: `conic-gradient(transparent ${progress}%, #2563eb 0)` }}
            ></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-3xl font-black text-blue-600">{progress}%</span>
            </div>
          </div>

          <h2 className="text-3xl font-black text-slate-900 mb-4 uppercase tracking-tighter">
            Processando Migração
          </h2>
          <p className="text-slate-500 font-bold mb-12 max-w-sm mx-auto">
            Importando registros para sua conta. Isso pode levar alguns minutos dependendo do
            tamanho do arquivo.
          </p>

          <div className="grid grid-cols-2 gap-4 max-w-md mx-auto mb-8">
            <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
              <div className="text-2xl font-black text-emerald-600">{importadas}</div>
              <div className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">
                Sucesso
              </div>
            </div>
            <div className="bg-red-50 p-4 rounded-2xl border border-red-100">
              <div className="text-2xl font-black text-red-600">{erros}</div>
              <div className="text-[10px] font-black text-red-400 uppercase tracking-widest">
                Erros
              </div>
            </div>
          </div>

          <p className="text-xs font-black text-slate-400 animate-pulse">
            NÃO FECHE OU ATUALIZE ESTA PÁGINA
          </p>
        </Card>
      )}

      {step === "result" && (
        <div className="space-y-8 animate-in zoom-in-95 duration-500">
          {resumo && (
            <Card className="rounded-[24px] border border-[#E4E7EC] bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-[#101828]">Resultado da importação</h2>
              <ul className="grid gap-2 text-sm text-[#344054] sm:grid-cols-2">
                <li>
                  <b>{resumo.novos}</b> produtos novos ({resumo.variacoes} variações, já na fila de
                  etiquetas)
                </li>
                <li>
                  <b>{resumo.atualizados}</b> produtos já existentes atualizados (preço, custo e
                  mínimo)
                </li>
                <li>
                  <b>{resumo.semEstoque}</b> linhas com estoque zero não foram cadastradas
                </li>
                <li>
                  <b>{resumo.erros.length}</b> com erro
                </li>
              </ul>
              {resumo.divergentes > 0 && (
                <p className="mt-3 text-xs text-amber-700">
                  {resumo.divergentes} produtos tinham preços diferentes entre as variações; foi
                  usado o preço da primeira variação com estoque.
                </p>
              )}
              {resumo.erros.length > 0 && (
                <div className="mt-4 max-h-56 overflow-auto rounded-lg border border-red-100 bg-red-50 p-3 text-xs text-red-800">
                  {resumo.erros.slice(0, 50).map((er, i) => (
                    <p key={i}>
                      Linha {er.linhas.join(", ")}
                      {er.nome ? ` (${er.nome})` : ""}: {er.motivo}
                    </p>
                  ))}
                  {resumo.erros.length > 50 && <p>… e mais {resumo.erros.length - 50}.</p>}
                </div>
              )}
            </Card>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-none shadow-sm bg-emerald-50 rounded-[32px] p-10 border border-emerald-100 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <CheckCircle2 className="w-24 h-24 text-emerald-600" />
              </div>
              <Badge className="bg-emerald-600 text-white font-black border-none uppercase text-[8px] mb-4">
                MIGRAÇÃO CONCLUÍDA
              </Badge>
              <div className="text-5xl font-black text-emerald-600 mb-2">{importadas}</div>
              <p className="text-xs font-black uppercase tracking-widest text-emerald-400">
                Registros Importados
              </p>
            </Card>

            <Card className="border-none shadow-sm bg-red-50 rounded-[32px] p-10 border border-red-100 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <AlertCircle className="w-24 h-24 text-red-600" />
              </div>
              <Badge className="bg-red-600 text-white font-black border-none uppercase text-[8px] mb-4">
                REVISÃO NECESSÁRIA
              </Badge>
              <div className="text-5xl font-black text-red-600 mb-2">{erros}</div>
              <p className="text-xs font-black uppercase tracking-widest text-red-400">
                Erros Detectados
              </p>
            </Card>

            <Card className="border-none shadow-sm bg-slate-900 rounded-[32px] p-10 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <History className="w-24 h-24" />
              </div>
              <h3 className="text-xl font-black mb-8 relative z-10 uppercase tracking-tighter">
                Relatório Final
              </h3>
              <Button
                variant="outline"
                className="w-full bg-white/5 border-white/10 hover:bg-white/10 h-14 rounded-2xl font-black text-xs uppercase tracking-widest text-white relative z-10 mb-4"
                onClick={async () => {
                  if (!jobId || erros === 0) {
                    toast.info("Nenhum erro para exportar");
                    return;
                  }
                  const { data: rows } = await supabase
                    .from("migration_rows")
                    .select("linha, dados_originais, erro_msg")
                    .eq("job_id", jobId)
                    .in("status", ["error", "erro"]);
                  if (!rows || rows.length === 0) {
                    toast.info("Nenhum erro detalhado encontrado");
                    return;
                  }
                  const header = ["Linha", "Erro", "Dados"];
                  const sanitizeCsvField = (c: unknown) => {
                    let s = String(c ?? "");
                    if (/^[=+\-@]/.test(s)) s = "'" + s;
                    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
                  };
                  const csvRows = rows.map((e: any) =>
                    [
                      e.linha ?? "—",
                      (e.erro_msg ?? "Erro desconhecido").toString().replace(/;/g, ","),
                      JSON.stringify(e.dados_originais ?? {}).replace(/;/g, ","),
                    ]
                      .map(sanitizeCsvField)
                      .join(";"),
                  );
                  const csv = [header.map(sanitizeCsvField).join(";"), ...csvRows].join("\n");

                  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = `erros-importacao-${Date.now()}.csv`;
                  a.click();
                  URL.revokeObjectURL(url);
                  toast.success("Relatório de erros baixado");
                }}
              >
                <Download className="w-4 h-4 mr-2" /> Baixar Log de Erros
              </Button>
              <p className="text-[10px] text-slate-400 text-center font-bold">
                Arquivo .xlsx com detalhes de cada falha
              </p>
            </Card>
          </div>

          <div className="flex flex-col items-center gap-6 pt-12">
            <Button
              onClick={() => setStep("type")}
              className="h-16 px-16 rounded-[24px] font-black bg-blue-600 text-white shadow-2xl shadow-blue-500/40 hover:scale-105 transition-transform text-lg uppercase tracking-widest"
            >
              Nova Importação
            </Button>
            <Button
              variant="ghost"
              onClick={() => (window.location.href = "/app")}
              className="font-black text-slate-400"
            >
              Voltar ao Início
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * VENDY360-DOC — Importação em massa
 * Arquivo: src/routes/app/importacao.tsx
 *
 * Upload de planilhas para importar produtos, clientes e fornecedores.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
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

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (selectedFile.size > 10 * 1024 * 1024) {
      toast.error("Arquivo muito grande. Limite de 10MB.");
      return;
    }

    setFile(selectedFile);
    setLoading(true);

    try {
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

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <Upload className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900 uppercase">
              Importação de Dados
            </h1>
          </div>
        </div>
        {step !== "type" && step !== "processing" && (
          <Button
            variant="outline"
            onClick={() => setStep("type")}
            className="rounded-xl font-black"
          >
            Cancelar
          </Button>
        )}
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
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-8 border-b border-slate-50">
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="text-xl font-black uppercase tracking-tighter">
                      Mapeamento de Colunas
                    </CardTitle>
                    <CardDescription className="font-bold">
                      Associe os campos do sistema às colunas da sua planilha
                    </CardDescription>
                  </div>
                  <Badge className="bg-blue-50 text-blue-600 border-none font-black px-4 py-2 rounded-lg">
                    {totalRows} LINHAS DETECTADAS
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                <div className="space-y-4">
                  {(FIELD_OPTIONS[importType as keyof typeof FIELD_OPTIONS] || []).map(
                    (field, i) => (
                      <div
                        key={i}
                        className="flex flex-col md:flex-row md:items-center gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100"
                      >
                        <div className="flex-1">
                          <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-1">
                            {field.label}{" "}
                            {field.required && <span className="text-red-500">*</span>}
                          </label>
                          <div className="font-bold text-slate-900 capitalize">
                            {field.label.replace("_", " ")}
                          </div>
                        </div>
                        <ArrowRight className="hidden md:block w-4 h-4 text-slate-300" />
                        <div className="flex-1">
                          <select
                            className="w-full h-12 bg-white border border-slate-200 rounded-xl px-4 font-bold text-sm outline-none focus:ring-2 focus:ring-blue-500"
                            value={mapping[field.label] || ""}
                            onChange={(e) =>
                              setMapping({ ...mapping, [field.label]: e.target.value })
                            }
                          >
                            <option value="">-- Não importar --</option>
                            {columns.map((col) => (
                              <option key={col} value={col}>
                                {col}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-8 border-b border-slate-50">
                <CardTitle className="text-lg font-black uppercase tracking-tighter">
                  Prévia dos Dados
                </CardTitle>
                <CardDescription className="font-bold">
                  Veja como os 5 primeiros registros serão importados
                </CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="w-full">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/50">
                        {(FIELD_OPTIONS[importType as keyof typeof FIELD_OPTIONS] || []).map(
                          (f) => (
                            <th
                              key={f.label}
                              className="p-4 text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100 min-w-[150px]"
                            >
                              {f.label}
                            </th>
                          ),
                        )}
                      </tr>
                    </thead>
                    <tbody>
                      {previewRows.map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50/30 transition-colors">
                          {(FIELD_OPTIONS[importType as keyof typeof FIELD_OPTIONS] || []).map(
                            (f) => (
                              <td
                                key={f.label}
                                className="p-4 text-sm font-bold text-slate-600 border-b border-slate-50"
                              >
                                {mapping[f.label] ? row[mapping[f.label]]?.toString() || "-" : "-"}
                              </td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6">
            <Card className="border-none shadow-sm bg-slate-900 rounded-[32px] p-8 text-white sticky top-8">
              <h3 className="text-xl font-black mb-4 uppercase tracking-tighter">Resumo</h3>
              <div className="space-y-4 mb-8">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400 font-bold">Tipo:</span>
                  <span className="font-black uppercase">{importType}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400 font-bold">Total de Linhas:</span>
                  <span className="font-black">{totalRows}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400 font-bold">Campos Mapeados:</span>
                  <span className="font-black">
                    {Object.keys(mapping).length} de{" "}
                    {(FIELD_OPTIONS[importType as keyof typeof FIELD_OPTIONS] || []).length}
                  </span>
                </div>
              </div>
              <Button
                onClick={startImport}
                disabled={loading}
                className="w-full h-14 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-black uppercase tracking-widest shadow-lg shadow-blue-500/20"
              >
                {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : "Iniciar Importação"}
              </Button>
            </Card>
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

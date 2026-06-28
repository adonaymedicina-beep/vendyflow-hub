/**
 * VENDY360-DOC — Importação em massa
 * Arquivo: src/routes/app/importacao.tsx
 *
 * IconUpload de planilhas para importar produtos, clientes e fornecedores.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { IconUpload, IconCircleCheck, IconAlertCircle, IconArrowRight, IconDownload, IconHistory, IconLoader2, IconTable, IconBox, IconUsers, IconChevronRight, IconFileSpreadsheet, IconFile, IconX } from "@tabler/icons-react";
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

const FIELD_OPTIONS: Record<string, { label: string; required?: boolean }[]> = {
  clientes: [
    { label: "nome", required: true },
    { label: "documento" },
    { label: "email" },
    { label: "whatsapp", required: true },
    { label: "data_nascimento" },
  ],
  produtos: [
    { label: "nome", required: true },
    { label: "sku" },
    { label: "ean" },
    { label: "preco_custo" },
    { label: "preco_venda", required: true },
    { label: "descricao" },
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
  const [file, setFile] = useState<IconFile | null>(null);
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

  useEffect(() => {
    if (jobId && step === "processing") {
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
            setImportadas(newJob.importadas || 0);
            setErros(newJob.erros || 0);
            const total = newJob.total_linhas || 1;
            const current = (newJob.importadas || 0) + (newJob.erros || 0);
            setProgress(Math.round((current / total) * 100));
            
            if (newJob.status === "completed") {
              setStep("result");
            }
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    }
  }, [jobId, step]);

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
      const { data: { user } } = await supabase.auth.getUser();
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
      const { data: previewData, error: previewError } = await supabase.functions.invoke("process-migration", {
        body: { jobId: jobData.id, action: "preview" },
      });

      if (previewError) throw previewError;

      setColumns(previewData.columns);
      setPreviewRows(previewData.previewRows);
      setTotalRows(previewData.totalRows);
      
      // Auto mapping
      const initialMapping: FieldMapping = {};
      FIELD_OPTIONS[importType!].forEach(field => {
        const match = previewData.columns.find((col: string) => 
          col.toLowerCase().includes(field.label.toLowerCase()) || 
          field.label.toLowerCase().includes(col.toLowerCase())
        );
        if (match) initialMapping[field.label] = match;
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
      const requiredFields = (FIELD_OPTIONS[importType as keyof typeof FIELD_OPTIONS] || []).filter(f => f.required);
      const missingFields = requiredFields.filter(f => !mapping[f.label]);
      
      if (missingFields.length > 0) {
        toast.error(`Campos obrigatórios não mapeados: ${missingFields.map(f => f.label).join(", ")}`);
        setLoading(false);
        return;
      }

      await supabase
        .from("migration_jobs")
        .update({ mapeamento: mapping, status: "pending" })
        .eq("id", jobId!);

      setStep("processing");
      setProgress(0);

      // Call edge function to start import
      supabase.functions.invoke("process-migration", {
        body: { jobId: jobId!, action: "import" },
      });
      
    } catch (error: any) {
      toast.error("Erro ao iniciar importação: " + error.message);
      setLoading(false);
    }
  };

  const types = [
    { id: "clientes", title: "Clientes", icon: <IconUsers size={24} />, desc: "Nome, CPF, WhatsApp e Email" },
    { id: "produtos", title: "Produtos", icon: <IconBox size={24} />, desc: "Nome, SKU, Preço e Categoria" },
    { id: "estoque", title: "Estoque", icon: <IconTable size={24} />, desc: "Quantidade por Variante" },
    { id: "funcionarios", title: "Funcionários", icon: <IconUsers size={24} />, desc: "Dados cadastrais e contrato" },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <IconUpload size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 uppercase">Importação de Dados</h1>
            <p className="text-slate-500 font-semibold text-sm">Migre seus dados de planilhas de forma segura e rápida</p>
          </div>
        </div>
        {step !== "type" && step !== "processing" && (
          <Button variant="outline" onClick={() => setStep("type")} className="rounded-xl font-semibold">
            Cancelar
          </Button>
        )}
      </div>

      {step === "type" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
           {types.map((t) => (
             <Card 
               key={t.id} 
               onClick={() => { setImportType(t.id); setStep("upload"); }}
               className="border-none shadow-sm bg-white hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer p-8 rounded-[32px] group border border-transparent"
             >
                <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-blue-600 group-hover:text-white transition-all mb-6">
                   {t.icon}
                </div>
                <h3 className="text-xl font-semibold text-slate-900 mb-2">{t.title}</h3>
                <p className="text-sm font-semibold text-slate-500 leading-relaxed">{t.desc}</p>
                <div className="mt-6 flex items-center text-blue-600 font-semibold text-xs uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all">
                  Selecionar <IconChevronRight className="ml-1" size={16} />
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
                    {loading ? <IconLoader2 className="animate-spin" size={40} /> : <IconUpload size={40} />}
                </div>
                <h2 className="text-2xl font-semibold text-slate-900 mb-2">Clique para carregar o arquivo de {importType}</h2>
                <p className="text-slate-500 font-semibold mb-8 italic">Arraste um arquivo .xlsx ou .csv (Máx 10MB)</p>
                <Input 
                  type="file" 
                  className="hidden" 
                  ref={fileInputRef} 
                  accept=".xlsx,.xls,.csv" 
                  onChange={handleFileUpload}
                  disabled={loading}
                />
              </div>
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
                      <CardTitle className="text-xl font-semibold uppercase tracking-tighter">Mapeamento de Colunas</CardTitle>
                      <CardDescription className="font-semibold">Associe os campos do sistema às colunas da sua planilha</CardDescription>
                    </div>
                    <Badge className="bg-blue-50 text-blue-600 border-none font-semibold px-4 py-2 rounded-lg">
                      {totalRows} LINHAS DETECTADAS
                    </Badge>
                  </div>
               </CardHeader>
               <CardContent className="p-8 space-y-6">
                  <div className="space-y-4">
                    {(FIELD_OPTIONS[importType as keyof typeof FIELD_OPTIONS] || []).map((field, i) => (
                      <div key={i} className="flex flex-col md:flex-row md:items-center gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                         <div className="flex-1">
                            <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-1">
                              {field.label} {field.required && <span className="text-red-500">*</span>}
                            </label>
                            <div className="font-semibold text-slate-900 capitalize">{field.label.replace('_', ' ')}</div>
                         </div>
                         <IconArrowRight className="hidden md:block  text-slate-300" size={16} />
                         <div className="flex-1">
                            <select 
                              className="w-full h-12 bg-white border border-slate-200 rounded-xl px-4 font-semibold text-sm outline-none focus:ring-2 focus:ring-blue-500"
                              value={mapping[field.label] || ""}
                              onChange={(e) => setMapping({ ...mapping, [field.label]: e.target.value })}
                            >
                               <option value="">-- Não importar --</option>
                               {columns.map(col => (
                                 <option key={col} value={col}>{col}</option>
                               ))}
                            </select>
                         </div>
                      </div>
                    ))}
                  </div>
               </CardContent>
            </Card>

            <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
               <CardHeader className="p-8 border-b border-slate-50">
                  <CardTitle className="text-lg font-semibold uppercase tracking-tighter">Prévia dos Dados</CardTitle>
                  <CardDescription className="font-semibold">Veja como os 5 primeiros registros serão importados</CardDescription>
               </CardHeader>
               <CardContent className="p-0">
                  <ScrollArea className="w-full">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50">
                          {(FIELD_OPTIONS[importType as keyof typeof FIELD_OPTIONS] || []).map(f => (
                            <th key={f.label} className="p-4 text-xs font-semibold uppercase tracking-widest text-slate-400 border-b border-slate-100 min-w-[150px]">
                              {f.label}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {previewRows.map((row, i) => (
                          <tr key={i} className="hover:bg-slate-50/30 transition-colors">
                            {(FIELD_OPTIONS[importType as keyof typeof FIELD_OPTIONS] || []).map(f => (
                              <td key={f.label} className="p-4 text-sm font-semibold text-slate-600 border-b border-slate-50">
                                {mapping[f.label] ? row[mapping[f.label]]?.toString() || '-' : '-'}
                              </td>
                            ))}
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
              <h3 className="text-xl font-semibold mb-4 uppercase tracking-tighter">Resumo</h3>
              <div className="space-y-4 mb-8">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400 font-semibold">Tipo:</span>
                  <span className="font-semibold uppercase">{importType}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400 font-semibold">Total de Linhas:</span>
                  <span className="font-semibold">{totalRows}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-400 font-semibold">Campos Mapeados:</span>
                  <span className="font-semibold">{Object.keys(mapping).length} de {(FIELD_OPTIONS[importType as keyof typeof FIELD_OPTIONS] || []).length}</span>
                </div>
              </div>
              <Button 
                onClick={startImport} 
                disabled={loading}
                className="w-full h-14 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-semibold uppercase tracking-widest shadow-lg shadow-blue-500/20"
              >
                {loading ? <IconLoader2 className="animate-spin" size={24} /> : "Iniciar Importação"}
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
               <span className="text-3xl font-semibold text-blue-600">{progress}%</span>
             </div>
           </div>
           
           <h2 className="text-3xl font-semibold text-slate-900 mb-4 uppercase tracking-tighter">Processando Migração</h2>
           <p className="text-slate-500 font-semibold mb-12 max-w-sm mx-auto">
             Importando registros para sua conta. Isso pode levar alguns minutos dependendo do tamanho do arquivo.
           </p>

           <div className="grid grid-cols-2 gap-4 max-w-md mx-auto mb-8">
             <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
               <div className="text-2xl font-semibold text-emerald-600">{importadas}</div>
               <div className="text-xs font-semibold text-emerald-400 uppercase tracking-widest">Sucesso</div>
             </div>
             <div className="bg-red-50 p-4 rounded-2xl border border-red-100">
               <div className="text-2xl font-semibold text-red-600">{erros}</div>
               <div className="text-xs font-semibold text-red-400 uppercase tracking-widest">Erros</div>
             </div>
           </div>

           <p className="text-xs font-semibold text-slate-400 animate-pulse">
             NÃO FECHE OU ATUALIZE ESTA PÁGINA
           </p>
        </Card>
      )}

      {step === "result" && (
        <div className="space-y-8 animate-in zoom-in-95 duration-500">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="border-none shadow-sm bg-emerald-50 rounded-[32px] p-10 border border-emerald-100 relative overflow-hidden">
                 <div className="absolute top-0 right-0 p-4 opacity-10">
                    <IconCircleCheck className="text-emerald-600" size={96} />
                 </div>
                 <Badge className="bg-emerald-600 text-white font-semibold border-none uppercase text-[8px] mb-4">MIGRAÇÃO CONCLUÍDA</Badge>
                 <div className="text-5xl font-semibold text-emerald-600 mb-2">{importadas}</div>
                 <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">Registros Importados</p>
              </Card>

              <Card className="border-none shadow-sm bg-red-50 rounded-[32px] p-10 border border-red-100 relative overflow-hidden">
                 <div className="absolute top-0 right-0 p-4 opacity-10">
                    <IconAlertCircle className="text-red-600" size={96} />
                 </div>
                 <Badge className="bg-red-600 text-white font-semibold border-none uppercase text-[8px] mb-4">REVISÃO NECESSÁRIA</Badge>
                 <div className="text-5xl font-semibold text-red-600 mb-2">{erros}</div>
                 <p className="text-xs font-semibold uppercase tracking-widest text-red-400">Erros Detectados</p>
              </Card>

              <Card className="border-none shadow-sm bg-slate-900 rounded-[32px] p-10 text-white relative overflow-hidden">
                 <div className="absolute top-0 right-0 p-4 opacity-10">
                    <IconHistory size={96} />
                 </div>
                 <h3 className="text-xl font-semibold mb-8 relative z-10 uppercase tracking-tighter">Relatório Final</h3>
                 <Button
                   variant="outline"
                   className="w-full bg-white/5 border-white/10 hover:bg-white/10 h-14 rounded-2xl font-semibold text-xs uppercase tracking-widest text-white relative z-10 mb-4"
                   onClick={async () => {
                     if (!jobId || erros === 0) { toast.info("Nenhum erro para exportar"); return; }
                     const { data: rows } = await supabase
                       .from("migration_rows")
                       .select("linha_numero, dados, erro")
                       .eq("job_id", jobId)
                       .eq("status", "erro");
                     if (!rows || rows.length === 0) { toast.info("Nenhum erro detalhado encontrado"); return; }
                     const header = ["Linha", "Erro", "Dados"];
                     const csvRows = rows.map((e: any) => [
                       e.linha_numero ?? "—",
                       (e.erro ?? "Erro desconhecido").toString().replace(/;/g, ","),
                       JSON.stringify(e.dados ?? {}).replace(/;/g, ","),
                     ].join(";"));
                     const csv = [header.join(";"), ...csvRows].join("\n");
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
                    <IconDownload className="mr-2" size={16} /> Baixar Log de Erros
                 </Button>
                 <p className="text-xs text-slate-400 text-center font-semibold">Arquivo .xlsx com detalhes de cada falha</p>
              </Card>
           </div>
           
           <div className="flex flex-col items-center gap-6 pt-12">
              <Button 
                onClick={() => setStep("type")} 
                className="h-16 px-16 rounded-[24px] font-semibold bg-blue-600 text-white shadow-2xl shadow-blue-500/40 hover:scale-105 transition-transform text-lg uppercase tracking-widest"
              >
                Nova Importação
              </Button>
              <Button variant="ghost" onClick={() => window.location.href = '/app'} className="font-semibold text-slate-400">
                Voltar ao Início
              </Button>
           </div>
        </div>
      )}
    </div>
  );
}

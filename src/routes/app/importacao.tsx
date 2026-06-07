import { createFileRoute } from "@tanstack/react-router";
import { 
  Upload, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  Download, 
  History, 
  MoreVertical,
  Loader2,
  Table,
  Box,
  Users,
  Search,
  ChevronRight,
  Filter
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/importacao")({
  component: Importacao,
});

function Importacao() {
  const [step, setStep] = useState<"type" | "upload" | "mapping" | "validating" | "processing" | "result">("type");
  const [importType, setImportType] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const handleNext = () => {
    if (step === "type") setStep("upload");
    else if (step === "upload") setStep("mapping");
    else if (step === "mapping") {
      setStep("validating");
      setTimeout(() => setStep("processing"), 1500);
      const interval = setInterval(() => {
        setProgress(p => {
          if (p >= 100) {
            clearInterval(interval);
            setTimeout(() => setStep("result"), 500);
            return 100;
          }
          return p + 10;
        });
      }, 500);
    }
  };

  const types = [
    { id: "clientes", title: "Clientes", icon: <Users className="w-6 h-6" />, desc: "Nome, CPF, WhatsApp e Email" },
    { id: "produtos", title: "Produtos", icon: <Box className="w-6 h-6" />, desc: "Nome, SKU, Preço e Categoria" },
    { id: "estoque", title: "Estoque", icon: <Table className="w-6 h-6" />, desc: "Quantidade por Variante" },
    { id: "funcionarios", title: "Funcionários", icon: <Users className="w-6 h-6" />, desc: "Dados cadastrais e contrato" },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
          <Upload className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Módulo de Migração</h1>
          <p className="text-slate-500 font-bold text-sm">Importe dados de outros sistemas via Excel ou CSV</p>
        </div>
      </div>

      {step === "type" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
           {types.map((t) => (
             <Card 
               key={t.id} 
               onClick={() => { setImportType(t.id); handleNext(); }}
               className="border-none shadow-sm bg-white hover:shadow-md hover:border-blue-200 transition-all cursor-pointer p-8 rounded-[32px] group border border-transparent"
             >
                <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-all mb-6">
                   {t.icon}
                </div>
                <h3 className="text-xl font-black text-slate-900 mb-2">{t.title}</h3>
                <p className="text-sm font-bold text-slate-500">{t.desc}</p>
             </Card>
           ))}
        </div>
      )}

      {step === "upload" && (
        <Card className="border-none shadow-sm bg-white rounded-[32px] p-12 text-center border-2 border-dashed border-slate-200">
           <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-8 text-blue-600">
              <Upload className="w-10 h-10" />
           </div>
           <h2 className="text-2xl font-black text-slate-900 mb-2">Selecione seu arquivo {importType}</h2>
           <p className="text-slate-500 font-bold mb-8 italic">Formatos aceitos: .xlsx, .csv (Máx 10MB)</p>
           <div className="flex justify-center gap-4">
              <Button variant="outline" onClick={() => setStep("type")} className="h-12 px-8 rounded-xl font-black">Voltar</Button>
              <Button onClick={handleNext} className="h-12 px-8 rounded-xl font-black bg-blue-600 text-white shadow-lg">Carregar Arquivo</Button>
           </div>
        </Card>
      )}

      {step === "mapping" && (
        <div className="space-y-6">
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-8 border-b border-slate-50">
                 <CardTitle className="text-xl font-black">Mapeamento de Colunas</CardTitle>
                 <CardDescription className="font-bold">Associe as colunas do seu arquivo aos campos do Vendy360</CardDescription>
              </CardHeader>
              <CardContent className="p-8 space-y-6">
                 {[
                   { label: "Nome do Cliente*", file: "col_nome" },
                   { label: "WhatsApp*", file: "col_celular" },
                   { label: "CPF", file: "col_documento" },
                   { label: "E-mail", file: "col_email" },
                 ].map((field, i) => (
                   <div key={i} className="flex items-center gap-8">
                      <div className="flex-1">
                         <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">{field.label}</label>
                         <div className="h-12 bg-slate-100 rounded-xl flex items-center px-4 font-bold text-slate-400 text-sm">Automático</div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-slate-300 mt-6" />
                      <div className="flex-1">
                         <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Coluna no Arquivo</label>
                         <Input defaultValue={field.file} className="h-12 bg-slate-50 border-none font-bold rounded-xl" />
                      </div>
                   </div>
                 ))}
                 <div className="pt-8 flex justify-end gap-4">
                    <Button variant="ghost" onClick={() => setStep("upload")} className="font-black text-slate-400">Voltar</Button>
                    <Button onClick={handleNext} className="h-12 px-12 rounded-xl font-black bg-blue-600 text-white shadow-lg">Validar Dados</Button>
                 </div>
              </CardContent>
           </Card>
        </div>
      )}

      {(step === "validating" || step === "processing") && (
        <Card className="border-none shadow-sm bg-white rounded-[32px] p-12 text-center">
           <Loader2 className="w-16 h-16 text-blue-600 animate-spin mx-auto mb-8" />
           <h2 className="text-2xl font-black text-slate-900 mb-2">
             {step === "validating" ? "Validando Formatos..." : "Importando Registros..."}
           </h2>
           <p className="text-slate-500 font-bold mb-12">Estamos processando 142 linhas. Por favor, não feche esta página.</p>
           <div className="max-w-md mx-auto space-y-2">
              <div className="flex justify-between text-xs font-black uppercase tracking-widest text-blue-600">
                 <span>Progresso</span>
                 <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2 bg-blue-50" />
           </div>
        </Card>
      )}

      {step === "result" && (
        <div className="space-y-8">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="border-none shadow-sm bg-emerald-50 rounded-[32px] p-8 border border-emerald-100">
                 <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-emerald-600 shadow-sm">
                       <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <Badge className="bg-emerald-600 text-white font-black border-none uppercase text-[8px]">SUCESSO</Badge>
                 </div>
                 <div className="text-3xl font-black text-emerald-600">138</div>
                 <p className="text-xs font-black uppercase tracking-widest text-emerald-400">Importados</p>
              </Card>
              <Card className="border-none shadow-sm bg-red-50 rounded-[32px] p-8 border border-red-100">
                 <div className="flex justify-between items-start mb-4">
                    <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-red-600 shadow-sm">
                       <AlertCircle className="w-6 h-6" />
                    </div>
                    <Badge className="bg-red-600 text-white font-black border-none uppercase text-[8px]">REVISAR</Badge>
                 </div>
                 <div className="text-3xl font-black text-red-600">04</div>
                 <p className="text-xs font-black uppercase tracking-widest text-red-400">Erros Detectados</p>
              </Card>
              <Card className="border-none shadow-sm bg-slate-900 rounded-[32px] p-8 text-white relative overflow-hidden">
                 <div className="absolute top-0 right-0 p-4 opacity-10">
                    <History className="w-24 h-24" />
                 </div>
                 <h3 className="text-lg font-black mb-6 relative z-10">Relatório Final</h3>
                 <Button variant="outline" className="w-full bg-white/5 border-white/10 hover:bg-white/10 h-12 rounded-xl font-black text-xs uppercase tracking-widest text-white relative z-10">
                    Baixar Log de Erros (XLSX)
                 </Button>
              </Card>
           </div>
           
           <div className="flex justify-center pt-8">
              <Button onClick={() => setStep("type")} className="h-12 px-12 rounded-xl font-black bg-blue-600 text-white shadow-lg">Nova Importação</Button>
           </div>
        </div>
      )}
    </div>
  );
}

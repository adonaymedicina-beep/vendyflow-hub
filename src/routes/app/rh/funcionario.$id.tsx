/**
 * VENDY360-DOC — Ficha do Funcionário
 * Arquivo: src/routes/app/rh/funcionario.$id.tsx
 *
 * Detalhe individual: dados, histórico, advertências, férias.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { IconUser, IconFileText, IconCalendar, IconAlertTriangle, IconFingerprint, IconArrowLeft, IconUpload, IconDownload, IconPlus, IconTrash, IconCircleCheck, IconAlertCircle, IconClock, IconBriefcase, IconMapPin, IconPhone, IconMail, IconLoader2, IconCamera } from "@tabler/icons-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/rh/funcionario/$id")({
  component: FuncionarioPerfil,
});

function FuncionarioPerfil() {
  const params = Route.useParams() as { id?: string } | undefined;
  const id = params?.id ?? "";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("perfil");

  const { data: funcionario, isLoading } = useQuery({
    queryKey: ['funcionario', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('funcionarios')
        .select('*')
        .eq('id', id)
        .single();
      if (error) throw error;
      return data;
    }
  });

  const { data: documentos } = useQuery({
    queryKey: ['funcionario-docs', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('funcionario_documentos')
        .select('*')
        .eq('funcionario_id', id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!funcionario
  });

  const { data: ferias } = useQuery({
    queryKey: ['funcionario-ferias', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('funcionario_ferias')
        .select('*')
        .eq('funcionario_id', id)
        .order('periodo_aquisitivo_inicio', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!funcionario
  });

  const { data: advertencias } = useQuery({
    queryKey: ['funcionario-advertencias', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('funcionario_advertencias')
        .select('*')
        .eq('funcionario_id', id)
        .order('data_advertencia', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!funcionario
  });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `${id}/foto.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('funcionario_fotos')
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('funcionario_fotos')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('funcionarios')
        .update({ foto_url: publicUrl })
        .eq('id', id);

      if (updateError) throw updateError;

      queryClient.invalidateQueries({ queryKey: ['funcionario', id] });
      toast.success("Foto atualizada com sucesso!");
    } catch (error: any) {
      toast.error("Erro ao subir foto: " + error.message);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <IconLoader2 className="text-indigo-600 animate-spin" size={48} />
      </div>
    );
  }

  if (!funcionario) return <div>Funcionário não encontrado.</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Header / Top Nav */}
      <div className="flex items-center justify-between">
        <Button 
          variant="ghost" 
          onClick={() => navigate({ to: '/app/rh/funcionarios' })}
          className="text-slate-500 font-semibold hover:bg-slate-100 rounded-xl"
        >
          <IconArrowLeft className="mr-2" size={16} /> Voltar para lista
        </Button>
        <div className="flex gap-2">
           <Button variant="outline" className="rounded-xl font-semibold border-slate-200">Editar Perfil</Button>
           <Button className="bg-red-50 text-red-600 hover:bg-red-100 rounded-xl font-semibold border-none">Desligar</Button>
        </div>
      </div>

      {/* Profile Summary Card */}
      <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
        <CardContent className="p-8">
           <div className="flex flex-col md:flex-row gap-8 items-start">
              <div className="relative group">
                 <div className="w-32 h-32 bg-slate-100 rounded-[32px] overflow-hidden border-4 border-white shadow-xl flex items-center justify-center text-slate-400 font-semibold text-4xl uppercase">
                    {funcionario.foto_url ? (
                      <img src={funcionario.foto_url} alt={funcionario.nome} className="w-full h-full object-cover" />
                    ) : (
                      funcionario.nome?.[0] ?? "?"
                    )}
                 </div>
                 <label className="absolute bottom-0 right-0 w-10 h-10 bg-indigo-600 text-white rounded-2xl flex items-center justify-center cursor-pointer shadow-lg hover:scale-110 transition-transform">
                    <IconCamera size={20} />
                    <input type="file" className="hidden" accept="image/*" onChange={handlePhotoUpload} />
                 </label>
              </div>

              <div className="flex-1 space-y-4">
                 <div>
                    <div className="flex items-center gap-3 mb-1">
                       <h1 className="text-3xl font-semibold text-slate-900 tracking-tight">{funcionario.nome}</h1>
                       <Badge className="bg-emerald-100 text-emerald-600 font-semibold border-none px-3 py-1 uppercase text-xs tracking-widest">{funcionario.status}</Badge>
                    </div>
                    <p className="text-slate-400 font-semibold flex items-center gap-2">
                       <IconBriefcase size={16} /> {funcionario.cargo} · {funcionario.departamento}
                    </p>
                 </div>

                 <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-4 border-t border-slate-50">
                    <div>
                       <span className="text-xs font-semibold text-slate-300 uppercase tracking-widest block mb-1">CPF</span>
                       <span className="text-sm font-semibold text-slate-700">{funcionario.cpf}</span>
                    </div>
                    <div>
                       <span className="text-xs font-semibold text-slate-300 uppercase tracking-widest block mb-1">Admissão</span>
                       <span className="text-sm font-semibold text-slate-700">{funcionario.data_admissao ? format(new Date(funcionario.data_admissao), 'dd/MM/yyyy') : '--'}</span>
                    </div>
                    <div>
                       <span className="text-xs font-semibold text-slate-300 uppercase tracking-widest block mb-1">Salário</span>
                       <span className="text-sm font-semibold text-indigo-600">R$ {((funcionario.salario_base ?? 0) / 100).toFixed(2)}</span>
                    </div>
                    <div>
                       <span className="text-xs font-semibold text-slate-300 uppercase tracking-widest block mb-1">Carga Horária</span>
                       <span className="text-sm font-semibold text-slate-700">{funcionario.carga_horaria_semanal ?? 0}h / semana</span>
                    </div>
                 </div>
              </div>
           </div>
        </CardContent>
      </Card>

      {/* Tabs Section */}
      <Tabs defaultValue="perfil" className="space-y-6">
        <TabsList className="bg-slate-100 p-1 rounded-2xl w-full max-w-2xl">
          <TabsTrigger value="perfil" className="rounded-xl font-semibold text-xs uppercase data-[state=active]:bg-white data-[state=active]:text-indigo-600 px-6">Perfil</TabsTrigger>
          <TabsTrigger value="documentos" className="rounded-xl font-semibold text-xs uppercase data-[state=active]:bg-white data-[state=active]:text-indigo-600 px-6">Documentos</TabsTrigger>
          <TabsTrigger value="ferias" className="rounded-xl font-semibold text-xs uppercase data-[state=active]:bg-white data-[state=active]:text-indigo-600 px-6">Férias</TabsTrigger>
          <TabsTrigger value="ponto" className="rounded-xl font-semibold text-xs uppercase data-[state=active]:bg-white data-[state=active]:text-indigo-600 px-6">Ponto</TabsTrigger>
          <TabsTrigger value="historico" className="rounded-xl font-semibold text-xs uppercase data-[state=active]:bg-white data-[state=active]:text-indigo-600 px-6">Histórico/Adv</TabsTrigger>
        </TabsList>

        <TabsContent value="perfil" className="space-y-6">
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
                 <h3 className="text-lg font-semibold mb-6">Dados Pessoais</h3>
                 <div className="grid gap-4">
                    <div className="grid grid-cols-2 gap-4">
                       <div className="space-y-2">
                          <Label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Nascimento</Label>
                          <Input readOnly value={funcionario.data_nascimento ? format(new Date(funcionario.data_nascimento), 'dd/MM/yyyy') : ''} className="rounded-xl font-semibold bg-slate-50 border-none h-11" />
                       </div>
                       <div className="space-y-2">
                          <Label className="text-xs font-semibold uppercase tracking-widest text-slate-400">RG</Label>
                          <Input readOnly value={funcionario.rg || ''} className="rounded-xl font-semibold bg-slate-50 border-none h-11" />
                       </div>
                    </div>
                    <div className="space-y-2">
                       <Label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Email</Label>
                       <Input readOnly value={funcionario.email || ''} className="rounded-xl font-semibold bg-slate-50 border-none h-11" />
                    </div>
                    <div className="space-y-2">
                       <Label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Telefone</Label>
                       <Input readOnly value={funcionario.telefone || ''} className="rounded-xl font-semibold bg-slate-50 border-none h-11" />
                    </div>
                 </div>
              </Card>

              <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
                 <h3 className="text-lg font-semibold mb-6">Dados Bancários</h3>
                 {funcionario.dados_bancarios ? (
                   <div className="space-y-4">
                      <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                         <p className="text-xs font-semibold uppercase text-slate-400 mb-1">Banco</p>
                         <p className="font-semibold text-slate-700">{(funcionario.dados_bancarios as any).banco}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                         <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-xs font-semibold uppercase text-slate-400 mb-1">Agência</p>
                            <p className="font-semibold text-slate-700">{(funcionario.dados_bancarios as any).agencia}</p>
                         </div>
                         <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-xs font-semibold uppercase text-slate-400 mb-1">Conta</p>
                            <p className="font-semibold text-slate-700">{(funcionario.dados_bancarios as any).conta}</p>
                         </div>
                      </div>
                   </div>
                 ) : (
                   <div className="p-8 text-center border-2 border-dashed border-slate-100 rounded-[24px]">
                      <p className="text-slate-400 font-semibold text-sm">Nenhum dado bancário registrado.</p>
                      <Button variant="ghost" className="mt-4 text-indigo-600 font-semibold text-xs uppercase tracking-widest">Adicionar Dados</Button>
                   </div>
                 )}
              </Card>
           </div>
        </TabsContent>

        <TabsContent value="documentos" className="space-y-6">
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
                 <div>
                    <CardTitle className="text-lg font-semibold">Documentos Digitais</CardTitle>
                    <CardDescription className="text-xs font-semibold uppercase tracking-widest">Contratos, RG, CPF e Atestados</CardDescription>
                 </div>
                 <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl h-11 px-6 shadow-lg shadow-indigo-100 gap-2">
                    <IconPlus size={16} /> Adicionar Documento
                 </Button>
              </CardHeader>
              <CardContent className="p-0">
                 <div className="divide-y divide-slate-50">
                    {documentos?.map((doc) => (
                      <div key={doc.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors group">
                         <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                               <IconFileText size={24} />
                            </div>
                            <div>
                               <p className="font-semibold text-slate-900">{doc.tipo}</p>
                               <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                                 {doc.created_at ? format(new Date(doc.created_at), "dd 'de' MMM, yyyy", { locale: ptBR }) : '--'} · {(doc.tamanho_bytes ? doc.tamanho_bytes / 1024 : 0).toFixed(0)}KB
                               </p>
                            </div>
                         </div>
                         <div className="flex items-center gap-2">
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-400 hover:text-indigo-600" onClick={() => window.open(doc.url, '_blank')}>
                               <IconDownload size={16} />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-400 hover:text-red-500">
                               <IconTrash size={16} />
                            </Button>
                         </div>
                      </div>
                    ))}
                    {documentos?.length === 0 && (
                      <div className="p-12 text-center text-slate-400 font-semibold">Nenhum documento anexado.</div>
                    )}
                 </div>
              </CardContent>
           </Card>
        </TabsContent>

        <TabsContent value="ferias" className="space-y-6">
           <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="border-none shadow-sm bg-indigo-600 text-white rounded-[32px] p-8 flex flex-col justify-between overflow-hidden relative">
                 <div className="absolute top-0 right-0 p-6 opacity-10">
                    <IconCalendar size={96} />
                 </div>
                 <div className="relative z-10">
                    <p className="text-xs font-semibold uppercase tracking-widest text-indigo-200 mb-2">Saldo de Férias</p>
                    <h2 className="text-5xl font-semibold">22 <span className="text-xl opacity-50">dias</span></h2>
                 </div>
                 <div className="relative z-10 pt-8 border-t border-white/10 mt-8">
                    <p className="text-xs font-semibold text-indigo-100 leading-relaxed italic">
                       "Referente ao período aquisitivo: 10/01/2024 - 09/01/2025"
                    </p>
                 </div>
              </Card>

              <Card className="md:col-span-2 border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
                 <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
                    <div>
                       <CardTitle className="text-lg font-semibold text-slate-900">Histórico de Gozo</CardTitle>
                       <CardDescription className="text-xs font-semibold uppercase tracking-widest">Períodos usufruídos e agendados</CardDescription>
                    </div>
                    <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl h-11 px-6 shadow-lg shadow-indigo-100 gap-2">
                       Agendar Férias
                    </Button>
                 </CardHeader>
                 <CardContent className="p-0">
                    <div className="divide-y divide-slate-50">
                       {ferias?.map((f) => (
                         <div key={f.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                            <div className="flex items-center gap-4">
                               <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                                  <IconCalendar size={20} />
                               </div>
                               <div>
                                  <p className="font-semibold text-slate-900">{f.data_inicio_gozo ? format(new Date(f.data_inicio_gozo), 'dd/MM/yyyy') : '--'} - {f.data_fim_gozo ? format(new Date(f.data_fim_gozo), 'dd/MM/yyyy') : '--'}</p>
                                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">{f.dias_usufruidos} dias usufruídos</p>
                               </div>
                            </div>
                            <Badge className="bg-emerald-100 text-emerald-600 font-semibold border-none uppercase text-xs tracking-widest">{f.status}</Badge>
                         </div>
                       ))}
                       {ferias?.length === 0 && (
                          <div className="p-12 text-center text-slate-400 font-semibold">Nenhum histórico de férias registrado.</div>
                       )}
                    </div>
                 </CardContent>
              </Card>
           </div>
        </TabsContent>

        <TabsContent value="historico" className="space-y-6">
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
                 <div>
                    <CardTitle className="text-lg font-semibold text-slate-900">Advertências & Suspensões</CardTitle>
                    <CardDescription className="text-xs font-semibold uppercase tracking-widest">Registro de conduta e ocorrências</CardDescription>
                 </div>
                 <Button className="bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl h-11 px-6 shadow-lg shadow-red-100 gap-2">
                    <IconAlertTriangle size={16} /> Aplicar Medida
                 </Button>
              </CardHeader>
              <CardContent className="p-0">
                 <div className="divide-y divide-slate-50">
                    {advertencias?.map((adv) => (
                      <div key={adv.id} className="p-6 space-y-4 hover:bg-slate-50 transition-colors">
                         <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                               <Badge className={cn(
                                 "font-semibold text-xs uppercase px-3 py-1",
                                 adv.tipo === 'suspensao' ? "bg-red-100 text-red-600" : "bg-amber-100 text-amber-600"
                               )}>{adv.tipo}</Badge>
                               <span className="text-sm font-semibold text-slate-900">{adv.motivo}</span>
                            </div>
                            <span className="text-xs font-semibold text-slate-400">{adv.data_advertencia ? format(new Date(adv.data_advertencia), 'dd/MM/yyyy') : '--'}</span>
                         </div>
                         <p className="text-sm text-slate-600 font-medium leading-relaxed bg-white/50 p-4 rounded-2xl border border-slate-100 italic">
                            "{adv.descricao}"
                         </p>
                         <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                            <div className="flex items-center gap-4">
                               {adv.ciencia_funcionario ? (
                                 <Badge variant="outline" className="text-emerald-600 border-emerald-100 bg-emerald-50 text-xs font-semibold uppercase px-2"><IconCircleCheck className="mr-1" size={12} /> Funcionário Ciente</Badge>
                               ) : (
                                 <Badge variant="outline" className="text-slate-400 border-slate-100 text-xs font-semibold uppercase px-2">Aguardando Ciência</Badge>
                               )}
                               {adv.documento_url && (
                                 <Button variant="link" className="h-auto p-0 text-xs font-semibold text-indigo-600 uppercase tracking-widest" onClick={() => window.open(adv.documento_url!, '_blank')}>Ver Comprovante</Button>
                               )}
                            </div>
                         </div>
                      </div>
                    ))}
                    {advertencias?.length === 0 && (
                      <div className="p-12 text-center text-slate-400 font-semibold">Nenhuma ocorrência registrada.</div>
                    )}
                 </div>
              </CardContent>
           </Card>
        </TabsContent>

        <TabsContent value="ponto" className="space-y-6">
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-8 border-b border-slate-50">
                 <div className="flex items-center justify-between">
                    <div>
                       <CardTitle className="text-lg font-semibold text-slate-900">Extrato de Ponto</CardTitle>
                       <CardDescription className="text-xs font-semibold uppercase tracking-widest">Registros de jornada deste mês</CardDescription>
                    </div>
                    <Button variant="outline" className="rounded-xl border-slate-200 font-semibold gap-2 h-11 px-6">
                       <IconDownload size={16} /> Exportar Espelho
                    </Button>
                 </div>
              </CardHeader>
              <CardContent className="p-0">
                 <div className="p-12 text-center text-slate-400 font-semibold italic">
                    <IconFingerprint className="mx-auto mb-4 opacity-10" size={48} />
                    <p>Funcionalidade em desenvolvimento para visualização individual.</p>
                 </div>
              </CardContent>
           </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

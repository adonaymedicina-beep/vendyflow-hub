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
import {
  User,
  FileText,
  Calendar,
  AlertTriangle,
  ArrowLeft,
  Upload,
  Download,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Briefcase,
  MapPin,
  Phone,
  Mail,
  Loader2,
  Camera,
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toDateISO } from "@/lib/format";

export const Route = createFileRoute("/app/rh/funcionario/$id")({
  component: FuncionarioPerfil,
});

function FuncionarioPerfil() {
  const params = Route.useParams() as { id?: string } | undefined;
  const id = params?.id ?? "";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { tenantId } = useTenant();
  const [activeTab, setActiveTab] = useState("perfil");

  const { data: funcionario, isLoading } = useQuery({
    queryKey: ["funcionario", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("funcionarios").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  const { data: documentos } = useQuery({
    queryKey: ["funcionario-docs", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("funcionario_documentos")
        .select("*")
        .eq("funcionario_id", id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!funcionario,
  });

  const { data: ferias } = useQuery({
    queryKey: ["funcionario-ferias", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("funcionario_ferias")
        .select("*")
        .eq("funcionario_id", id)
        .order("periodo_aquisitivo_inicio", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!funcionario,
  });

  const { data: advertencias } = useQuery({
    queryKey: ["funcionario-advertencias", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("funcionario_advertencias")
        .select("*")
        .eq("funcionario_id", id)
        .order("data_advertencia", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!funcionario,
  });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const fileExt = file.name.split(".").pop();
      const filePath = `${id}/foto.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("funcionario_fotos")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const {
        data: { publicUrl },
      } = supabase.storage.from("funcionario_fotos").getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from("funcionarios")
        .update({ foto_url: publicUrl })
        .eq("id", id);

      if (updateError) throw updateError;

      queryClient.invalidateQueries({ queryKey: ["funcionario", id] });
      toast.success("Foto atualizada com sucesso!");
    } catch (error: any) {
      toast.error("Erro ao subir foto: " + error.message);
    }
  };

  const [editOpen, setEditOpen] = useState(false);
  const [desligarOpen, setDesligarOpen] = useState(false);
  const [bancoOpen, setBancoOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    nome: "",
    cargo: "",
    departamento: "",
    email: "",
    telefone: "",
    salario: "",
  });
  const [bancoForm, setBancoForm] = useState({ banco: "", agencia: "", conta: "", pix: "" });

  const abrirEdicao = () => {
    if (!funcionario) return;
    setEditForm({
      nome: funcionario.nome ?? "",
      cargo: funcionario.cargo ?? "",
      departamento: funcionario.departamento ?? "",
      email: funcionario.email ?? "",
      telefone: funcionario.telefone ?? "",
      salario: (((funcionario.salario_base ?? 0) as number) / 100).toFixed(2),
    });
    setEditOpen(true);
  };

  const abrirBanco = () => {
    const b = (funcionario?.dados_bancarios as any) ?? {};
    setBancoForm({
      banco: b.banco ?? "",
      agencia: b.agencia ?? "",
      conta: b.conta ?? "",
      pix: b.pix ?? "",
    });
    setBancoOpen(true);
  };

  const editarMutation = useMutation({
    mutationFn: async () => {
      const salarioCent = Math.round((parseFloat(editForm.salario.replace(",", ".")) || 0) * 100);
      const payload = {
        nome: editForm.nome.trim(),
        cargo: editForm.cargo.trim(),
        departamento: editForm.departamento.trim() || null,
        email: editForm.email.trim() || null,
        telefone: editForm.telefone.trim() || null,
        salario_base: salarioCent,
      };
      if (!payload.nome) throw new Error("Nome é obrigatório");
      if (!payload.cargo) throw new Error("Cargo é obrigatório");
      const { error } = await supabase.from("funcionarios").update(payload).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Perfil atualizado.");
      setEditOpen(false);
      queryClient.invalidateQueries({ queryKey: ["funcionario", id] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Falha ao salvar"),
  });

  const desligarMutation = useMutation({
    mutationFn: async () => {
      const hoje = new Date().toISOString().slice(0, 10);
      const { error } = await supabase
        .from("funcionarios")
        .update({ status: "demitido", data_demissao: hoje })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Colaborador desligado.");
      setDesligarOpen(false);
      queryClient.invalidateQueries({ queryKey: ["funcionario", id] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Falha ao desligar"),
  });

  const bancoMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        banco: bancoForm.banco.trim(),
        agencia: bancoForm.agencia.trim(),
        conta: bancoForm.conta.trim(),
        pix: bancoForm.pix.trim() || null,
      };
      if (!payload.banco || !payload.agencia || !payload.conta) {
        throw new Error("Banco, agência e conta são obrigatórios");
      }
      const { error } = await supabase
        .from("funcionarios")
        .update({ dados_bancarios: payload })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Dados bancários salvos.");
      setBancoOpen(false);
      queryClient.invalidateQueries({ queryKey: ["funcionario", id] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Falha ao salvar"),
  });

  // ---------- Documentos ----------
  const [docOpen, setDocOpen] = useState(false);
  const [docForm, setDocForm] = useState<{
    tipo: string;
    descricao: string;
    vencimento: string;
    file: File | null;
  }>({
    tipo: "",
    descricao: "",
    vencimento: "",
    file: null,
  });
  const [delDocId, setDelDocId] = useState<string | null>(null);

  const uploadDocMutation = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("Tenant não identificado");
      if (!docForm.tipo.trim()) throw new Error("Informe o tipo do documento");
      if (!docForm.file) throw new Error("Selecione um arquivo");
      const file = docForm.file;
      const ext = file.name.split(".").pop() || "bin";
      const path = `${tenantId}/${id}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("funcionario-documentos")
        .upload(path, file, { upsert: false, contentType: file.type || undefined });
      if (upErr) throw upErr;
      const { data: signed, error: sErr } = await supabase.storage
        .from("funcionario-documentos")
        .createSignedUrl(path, 60 * 60 * 24 * 365);
      if (sErr) throw sErr;
      const { error: insErr } = await supabase.from("funcionario_documentos").insert({
        tenant_id: tenantId,
        funcionario_id: id,
        tipo: docForm.tipo.trim(),
        nome_arquivo: file.name,
        url: signed.signedUrl,
        tamanho_bytes: file.size,
        descricao: docForm.descricao.trim() || null,
        vencimento: docForm.vencimento || null,
      });
      if (insErr) throw insErr;
    },
    onSuccess: () => {
      toast.success("Documento adicionado.");
      setDocOpen(false);
      setDocForm({ tipo: "", descricao: "", vencimento: "", file: null });
      queryClient.invalidateQueries({ queryKey: ["funcionario-docs", id] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Falha no upload"),
  });

  const deleteDocMutation = useMutation({
    mutationFn: async (docId: string) => {
      const doc = documentos?.find((d: any) => d.id === docId);
      // Extrai path do storage a partir da URL assinada
      try {
        const u = new URL(doc?.url ?? "");
        const idx = u.pathname.indexOf("/funcionario-documentos/");
        if (idx >= 0) {
          const path = decodeURIComponent(
            u.pathname.slice(idx + "/funcionario-documentos/".length),
          );
          await supabase.storage.from("funcionario-documentos").remove([path]);
        }
      } catch {
        /* ignore parse errors */
      }
      const { error } = await supabase.from("funcionario_documentos").delete().eq("id", docId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Documento removido.");
      setDelDocId(null);
      queryClient.invalidateQueries({ queryKey: ["funcionario-docs", id] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Falha ao remover"),
  });

  // ---------- Férias ----------
  const [feriasOpen, setFeriasOpen] = useState(false);
  const [feriasForm, setFeriasForm] = useState({
    periodo_aquisitivo_inicio: "",
    periodo_aquisitivo_fim: "",
    data_inicio_gozo: "",
    dias_usufruidos: "10",
    observacoes: "",
  });

  const feriasMutation = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("Tenant não identificado");
      const dias = parseInt(feriasForm.dias_usufruidos, 10);
      if (!feriasForm.periodo_aquisitivo_inicio || !feriasForm.periodo_aquisitivo_fim)
        throw new Error("Informe o período aquisitivo");
      if (!feriasForm.data_inicio_gozo) throw new Error("Informe a data de início do gozo");
      if (!dias || dias < 1) throw new Error("Dias inválidos");
      const fim = new Date(feriasForm.data_inicio_gozo);
      fim.setDate(fim.getDate() + dias - 1);
      const { error } = await supabase.from("funcionario_ferias").insert({
        tenant_id: tenantId,
        funcionario_id: id,
        periodo_aquisitivo_inicio: feriasForm.periodo_aquisitivo_inicio,
        periodo_aquisitivo_fim: feriasForm.periodo_aquisitivo_fim,
        data_inicio_gozo: feriasForm.data_inicio_gozo,
        data_fim_gozo: fim.toISOString().slice(0, 10),
        dias_usufruidos: dias,
        status: "aguardando",
        observacoes: feriasForm.observacoes.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Férias agendadas.");
      setFeriasOpen(false);
      setFeriasForm({
        periodo_aquisitivo_inicio: "",
        periodo_aquisitivo_fim: "",
        data_inicio_gozo: "",
        dias_usufruidos: "10",
        observacoes: "",
      });
      queryClient.invalidateQueries({ queryKey: ["funcionario-ferias", id] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Falha ao agendar"),
  });

  // ---------- Advertência ----------
  const [advOpen, setAdvOpen] = useState(false);
  const [advForm, setAdvForm] = useState({
    tipo: "advertencia",
    motivo: "",
    descricao: "",
    data_ocorrencia: new Date().toISOString().slice(0, 10),
    suspensao_dias: "",
  });

  const advertenciaMutation = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("Tenant não identificado");
      if (!advForm.motivo.trim()) throw new Error("Informe o motivo");
      const sus = advForm.tipo === "suspensao" ? parseInt(advForm.suspensao_dias, 10) : null;
      if (advForm.tipo === "suspensao" && (!sus || sus < 1))
        throw new Error("Informe os dias de suspensão");
      const { error } = await supabase.from("funcionario_advertencias").insert({
        tenant_id: tenantId,
        funcionario_id: id,
        tipo: advForm.tipo,
        motivo: advForm.motivo.trim(),
        descricao: advForm.descricao.trim() || null,
        data_ocorrencia: advForm.data_ocorrencia,
        suspensao_dias: sus,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Medida registrada.");
      setAdvOpen(false);
      setAdvForm({
        tipo: "advertencia",
        motivo: "",
        descricao: "",
        data_ocorrencia: new Date().toISOString().slice(0, 10),
        suspensao_dias: "",
      });
      queryClient.invalidateQueries({ queryKey: ["funcionario-advertencias", id] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Falha ao registrar"),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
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
          onClick={() => navigate({ to: "/app/rh/funcionarios" })}
          className="text-slate-500 font-bold hover:bg-slate-100 rounded-xl"
        >
          <ArrowLeft className="w-4 h-4 mr-2" /> Voltar para lista
        </Button>
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="rounded-xl font-black border-slate-200"
            onClick={abrirEdicao}
          >
            Editar Perfil
          </Button>
          <Button
            className="bg-red-50 text-red-600 hover:bg-red-100 rounded-xl font-black border-none"
            disabled={funcionario.status === "demitido"}
            onClick={() => setDesligarOpen(true)}
          >
            {funcionario.status === "demitido" ? "Desligado" : "Desligar"}
          </Button>
        </div>
      </div>

      {/* Profile Summary Card */}
      <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
        <CardContent className="p-8">
          <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="relative group">
              <div className="w-32 h-32 bg-slate-100 rounded-[32px] overflow-hidden border-4 border-white shadow-xl flex items-center justify-center text-slate-400 font-black text-4xl uppercase">
                {funcionario.foto_url ? (
                  <img
                    src={funcionario.foto_url}
                    alt={funcionario.nome}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (funcionario.nome?.[0] ?? "?")
                )}
              </div>
              <label className="absolute bottom-0 right-0 w-10 h-10 bg-indigo-600 text-white rounded-2xl flex items-center justify-center cursor-pointer shadow-lg hover:scale-110 transition-transform">
                <Camera className="w-5 h-5" />
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                />
              </label>
            </div>

            <div className="flex-1 space-y-4">
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                    {funcionario.nome}
                  </h1>
                  <Badge className="bg-emerald-100 text-emerald-600 font-black border-none px-3 py-1 uppercase text-[10px] tracking-widest">
                    {funcionario.status}
                  </Badge>
                </div>
                <p className="text-slate-400 font-bold flex items-center gap-2">
                  <Briefcase className="w-4 h-4" /> {funcionario.cargo} · {funcionario.departamento}
                </p>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-4 border-t border-slate-50">
                <div>
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest block mb-1">
                    CPF
                  </span>
                  <span className="text-sm font-black text-slate-700">{funcionario.cpf}</span>
                </div>
                <div>
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest block mb-1">
                    Admissão
                  </span>
                  <span className="text-sm font-black text-slate-700">
                    {funcionario.data_admissao
                      ? format(new Date(funcionario.data_admissao), "dd/MM/yyyy")
                      : "--"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest block mb-1">
                    Salário
                  </span>
                  <span className="text-sm font-black text-indigo-600">
                    R$ {((funcionario.salario_base ?? 0) / 100).toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest block mb-1">
                    Carga Horária
                  </span>
                  <span className="text-sm font-black text-slate-700">
                    {funcionario.carga_horaria_semanal ?? 0}h / semana
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs Section */}
      <Tabs defaultValue="perfil" className="space-y-6">
        <TabsList className="bg-slate-100 p-1 rounded-2xl w-full max-w-2xl">
          <TabsTrigger
            value="perfil"
            className="rounded-xl font-black text-xs uppercase data-[state=active]:bg-white data-[state=active]:text-indigo-600 px-6"
          >
            Perfil
          </TabsTrigger>
          <TabsTrigger
            value="documentos"
            className="rounded-xl font-black text-xs uppercase data-[state=active]:bg-white data-[state=active]:text-indigo-600 px-6"
          >
            Documentos
          </TabsTrigger>
          <TabsTrigger
            value="ferias"
            className="rounded-xl font-black text-xs uppercase data-[state=active]:bg-white data-[state=active]:text-indigo-600 px-6"
          >
            Férias
          </TabsTrigger>

          <TabsTrigger
            value="historico"
            className="rounded-xl font-black text-xs uppercase data-[state=active]:bg-white data-[state=active]:text-indigo-600 px-6"
          >
            Histórico/Adv
          </TabsTrigger>
        </TabsList>

        <TabsContent value="perfil" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
              <h3 className="text-lg font-black mb-6">Dados Pessoais</h3>
              <div className="grid gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Nascimento
                    </Label>
                    <Input
                      readOnly
                      value={
                        funcionario.data_nascimento
                          ? format(new Date(funcionario.data_nascimento), "dd/MM/yyyy")
                          : ""
                      }
                      className="rounded-xl font-bold bg-slate-50 border-none h-11"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      RG
                    </Label>
                    <Input
                      readOnly
                      value={funcionario.rg || ""}
                      className="rounded-xl font-bold bg-slate-50 border-none h-11"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Email
                  </Label>
                  <Input
                    readOnly
                    value={funcionario.email || ""}
                    className="rounded-xl font-bold bg-slate-50 border-none h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Telefone
                  </Label>
                  <Input
                    readOnly
                    value={funcionario.telefone || ""}
                    className="rounded-xl font-bold bg-slate-50 border-none h-11"
                  />
                </div>
              </div>
            </Card>

            <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
              <h3 className="text-lg font-black mb-6">Dados Bancários</h3>
              {funcionario.dados_bancarios ? (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Banco</p>
                    <p className="font-black text-slate-700">
                      {(funcionario.dados_bancarios as any).banco}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-black uppercase text-slate-400 mb-1">
                        Agência
                      </p>
                      <p className="font-black text-slate-700">
                        {(funcionario.dados_bancarios as any).agencia}
                      </p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                      <p className="text-[10px] font-black uppercase text-slate-400 mb-1">Conta</p>
                      <p className="font-black text-slate-700">
                        {(funcionario.dados_bancarios as any).conta}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center border-2 border-dashed border-slate-100 rounded-[24px]">
                  <p className="text-slate-400 font-bold text-sm">
                    Nenhum dado bancário registrado.
                  </p>
                  <Button
                    variant="ghost"
                    className="mt-4 text-indigo-600 font-black text-xs uppercase tracking-widest"
                    onClick={abrirBanco}
                  >
                    Adicionar Dados
                  </Button>
                </div>
              )}
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="documentos" className="space-y-6">
          <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
            <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-black">Documentos Digitais</CardTitle>
                <CardDescription className="text-xs font-bold uppercase tracking-widest">
                  Contratos, RG, CPF e Atestados
                </CardDescription>
              </div>
              <Button
                onClick={() => setDocOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl h-11 px-6 shadow-lg shadow-indigo-100 gap-2"
              >
                <Plus className="w-4 h-4" /> Adicionar Documento
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-50">
                {documentos?.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-black text-slate-900">{doc.tipo}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          {doc.created_at
                            ? format(new Date(doc.created_at), "dd 'de' MMM, yyyy", {
                                locale: ptBR,
                              })
                            : "--"}{" "}
                          · {(doc.tamanho_bytes ? doc.tamanho_bytes / 1024 : 0).toFixed(0)}KB
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 text-slate-400 hover:text-indigo-600"
                        onClick={() => window.open(doc.url, "_blank")}
                      >
                        <Download className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDelDocId(doc.id)}
                        className="h-10 w-10 text-slate-400 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
                {documentos?.length === 0 && (
                  <div className="p-12 text-center text-slate-400 font-bold">
                    Nenhum documento anexado.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ferias" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="border-none shadow-sm bg-indigo-600 text-white rounded-[32px] p-8 flex flex-col justify-between overflow-hidden relative">
              <div className="absolute top-0 right-0 p-6 opacity-10">
                <Calendar className="w-24 h-24" />
              </div>
              <div className="relative z-10">
                <p className="text-[10px] font-black uppercase tracking-widest text-indigo-200 mb-2">
                  Saldo de Férias
                </p>
                <h2 className="text-5xl font-black">
                  22 <span className="text-xl opacity-50">dias</span>
                </h2>
              </div>
              <div className="relative z-10 pt-8 border-t border-white/10 mt-8">
                <p className="text-[10px] font-bold text-indigo-100 leading-relaxed italic">
                  "Referente ao período aquisitivo: 10/01/2024 - 09/01/2025"
                </p>
              </div>
            </Card>

            <Card className="md:col-span-2 border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-black text-slate-900">
                    Histórico de Gozo
                  </CardTitle>
                  <CardDescription className="text-xs font-bold uppercase tracking-widest">
                    Períodos usufruídos e agendados
                  </CardDescription>
                </div>
                <Button
                  onClick={() => setFeriasOpen(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-black rounded-xl h-11 px-6 shadow-lg shadow-indigo-100 gap-2"
                >
                  Agendar Férias
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-50">
                  {ferias?.map((f) => (
                    <div
                      key={f.id}
                      className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center">
                          <Calendar className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-black text-slate-900">
                            {f.data_inicio_gozo
                              ? format(new Date(f.data_inicio_gozo), "dd/MM/yyyy")
                              : "--"}{" "}
                            -{" "}
                            {f.data_fim_gozo
                              ? format(new Date(f.data_fim_gozo), "dd/MM/yyyy")
                              : "--"}
                          </p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            {f.dias_usufruidos} dias usufruídos
                          </p>
                        </div>
                      </div>
                      <Badge className="bg-emerald-100 text-emerald-600 font-black border-none uppercase text-[9px] tracking-widest">
                        {f.status}
                      </Badge>
                    </div>
                  ))}
                  {ferias?.length === 0 && (
                    <div className="p-12 text-center text-slate-400 font-bold">
                      Nenhum histórico de férias registrado.
                    </div>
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
                <CardTitle className="text-lg font-black text-slate-900">
                  Advertências & Suspensões
                </CardTitle>
                <CardDescription className="text-xs font-bold uppercase tracking-widest">
                  Registro de conduta e ocorrências
                </CardDescription>
              </div>
              <Button
                onClick={() => setAdvOpen(true)}
                className="bg-red-600 hover:bg-red-700 text-white font-black rounded-xl h-11 px-6 shadow-lg shadow-red-100 gap-2"
              >
                <AlertTriangle className="w-4 h-4" /> Aplicar Medida
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-50">
                {advertencias?.map((adv) => (
                  <div key={adv.id} className="p-6 space-y-4 hover:bg-slate-50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Badge
                          className={cn(
                            "font-black text-[10px] uppercase px-3 py-1",
                            adv.tipo === "suspensao"
                              ? "bg-red-100 text-red-600"
                              : "bg-amber-100 text-amber-600",
                          )}
                        >
                          {adv.tipo}
                        </Badge>
                        <span className="text-sm font-black text-slate-900">{adv.motivo}</span>
                      </div>
                      <span className="text-xs font-bold text-slate-400">
                        {adv.data_advertencia
                          ? format(new Date(adv.data_advertencia), "dd/MM/yyyy")
                          : "--"}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 font-medium leading-relaxed bg-white/50 p-4 rounded-2xl border border-slate-100 italic">
                      "{adv.descricao}"
                    </p>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                      <div className="flex items-center gap-4">
                        {adv.ciencia_funcionario ? (
                          <Badge
                            variant="outline"
                            className="text-emerald-600 border-emerald-100 bg-emerald-50 text-[9px] font-black uppercase px-2"
                          >
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Funcionário Ciente
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-slate-400 border-slate-100 text-[9px] font-black uppercase px-2"
                          >
                            Aguardando Ciência
                          </Badge>
                        )}
                        {adv.documento_url && (
                          <Button
                            variant="link"
                            className="h-auto p-0 text-[10px] font-black text-indigo-600 uppercase tracking-widest"
                            onClick={() => window.open(adv.documento_url!, "_blank")}
                          >
                            Ver Comprovante
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {advertencias?.length === 0 && (
                  <div className="p-12 text-center text-slate-400 font-bold">
                    Nenhuma ocorrência registrada.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Editar perfil */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar perfil</DialogTitle>
            <DialogDescription>Atualize os dados do colaborador.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label>Nome</Label>
              <Input
                value={editForm.nome}
                onChange={(e) => setEditForm((f) => ({ ...f, nome: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label>Cargo</Label>
                <Input
                  value={editForm.cargo}
                  onChange={(e) => setEditForm((f) => ({ ...f, cargo: e.target.value }))}
                />
              </div>
              <div className="grid gap-1">
                <Label>Departamento</Label>
                <Input
                  value={editForm.departamento}
                  onChange={(e) => setEditForm((f) => ({ ...f, departamento: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                />
              </div>
              <div className="grid gap-1">
                <Label>Telefone</Label>
                <Input
                  value={editForm.telefone}
                  onChange={(e) => setEditForm((f) => ({ ...f, telefone: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-1">
              <Label>Salário base (R$)</Label>
              <Input
                type="number"
                step="0.01"
                value={editForm.salario}
                onChange={(e) => setEditForm((f) => ({ ...f, salario: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => editarMutation.mutate()} disabled={editarMutation.isPending}>
              {editarMutation.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmar desligamento */}
      <AlertDialog open={desligarOpen} onOpenChange={setDesligarOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desligar colaborador?</AlertDialogTitle>
            <AlertDialogDescription>
              O status de {funcionario.nome} será alterado para "demitido" e a data de demissão será
              registrada como hoje. Esta ação pode ser revertida manualmente no banco de dados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                desligarMutation.mutate();
              }}
              disabled={desligarMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {desligarMutation.isPending ? "Desligando..." : "Confirmar desligamento"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dados bancários */}
      <Dialog open={bancoOpen} onOpenChange={setBancoOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Dados bancários</DialogTitle>
            <DialogDescription>Usados para pagamento de folha.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label>Banco</Label>
              <Input
                value={bancoForm.banco}
                onChange={(e) => setBancoForm((f) => ({ ...f, banco: e.target.value }))}
                placeholder="Ex: Nubank"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label>Agência</Label>
                <Input
                  value={bancoForm.agencia}
                  onChange={(e) => setBancoForm((f) => ({ ...f, agencia: e.target.value }))}
                />
              </div>
              <div className="grid gap-1">
                <Label>Conta</Label>
                <Input
                  value={bancoForm.conta}
                  onChange={(e) => setBancoForm((f) => ({ ...f, conta: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid gap-1">
              <Label>Chave PIX (opcional)</Label>
              <Input
                value={bancoForm.pix}
                onChange={(e) => setBancoForm((f) => ({ ...f, pix: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBancoOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => bancoMutation.mutate()} disabled={bancoMutation.isPending}>
              {bancoMutation.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Adicionar documento */}
      <Dialog open={docOpen} onOpenChange={setDocOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Adicionar documento</DialogTitle>
            <DialogDescription>Anexe contrato, RG, CPF, atestado ou outros.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label>Tipo</Label>
              <Input
                placeholder="Ex: Contrato de trabalho"
                value={docForm.tipo}
                onChange={(e) => setDocForm((f) => ({ ...f, tipo: e.target.value }))}
              />
            </div>
            <div className="grid gap-1">
              <Label>Arquivo</Label>
              <Input
                type="file"
                onChange={(e) => setDocForm((f) => ({ ...f, file: e.target.files?.[0] ?? null }))}
              />
            </div>
            <div className="grid gap-1">
              <Label>Vencimento (opcional)</Label>
              <Input
                type="date"
                value={docForm.vencimento}
                onChange={(e) => setDocForm((f) => ({ ...f, vencimento: e.target.value }))}
              />
            </div>
            <div className="grid gap-1">
              <Label>Descrição (opcional)</Label>
              <Textarea
                value={docForm.descricao}
                onChange={(e) => setDocForm((f) => ({ ...f, descricao: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDocOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => uploadDocMutation.mutate()}
              disabled={uploadDocMutation.isPending}
            >
              {uploadDocMutation.isPending ? "Enviando..." : "Enviar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Confirmar remoção de documento */}
      <AlertDialog open={!!delDocId} onOpenChange={(o) => !o && setDelDocId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover documento?</AlertDialogTitle>
            <AlertDialogDescription>
              O arquivo será apagado do storage e o registro será removido. Ação não pode ser
              desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                if (delDocId) deleteDocMutation.mutate(delDocId);
              }}
              disabled={deleteDocMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleteDocMutation.isPending ? "Removendo..." : "Remover"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Agendar férias */}
      <Dialog open={feriasOpen} onOpenChange={setFeriasOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Agendar férias</DialogTitle>
            <DialogDescription>Cadastre um período de gozo de férias.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label>Aquisitivo — início</Label>
                <Input
                  type="date"
                  value={feriasForm.periodo_aquisitivo_inicio}
                  onChange={(e) =>
                    setFeriasForm((f) => ({ ...f, periodo_aquisitivo_inicio: e.target.value }))
                  }
                />
              </div>
              <div className="grid gap-1">
                <Label>Aquisitivo — fim</Label>
                <Input
                  type="date"
                  value={feriasForm.periodo_aquisitivo_fim}
                  onChange={(e) =>
                    setFeriasForm((f) => ({ ...f, periodo_aquisitivo_fim: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label>Início do gozo</Label>
                <Input
                  type="date"
                  value={feriasForm.data_inicio_gozo}
                  onChange={(e) =>
                    setFeriasForm((f) => ({ ...f, data_inicio_gozo: e.target.value }))
                  }
                />
              </div>
              <div className="grid gap-1">
                <Label>Dias</Label>
                <Input
                  type="number"
                  min={1}
                  max={30}
                  value={feriasForm.dias_usufruidos}
                  onChange={(e) =>
                    setFeriasForm((f) => ({ ...f, dias_usufruidos: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid gap-1">
              <Label>Observações (opcional)</Label>
              <Textarea
                value={feriasForm.observacoes}
                onChange={(e) => setFeriasForm((f) => ({ ...f, observacoes: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFeriasOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => feriasMutation.mutate()} disabled={feriasMutation.isPending}>
              {feriasMutation.isPending ? "Salvando..." : "Agendar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Aplicar medida disciplinar */}
      <Dialog open={advOpen} onOpenChange={setAdvOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Aplicar medida disciplinar</DialogTitle>
            <DialogDescription>Registro de advertência ou suspensão.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1">
              <Label>Tipo</Label>
              <Select
                value={advForm.tipo}
                onValueChange={(v) => setAdvForm((f) => ({ ...f, tipo: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="advertencia">Advertência</SelectItem>
                  <SelectItem value="suspensao">Suspensão</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1">
                <Label>Data da ocorrência</Label>
                <Input
                  type="date"
                  value={advForm.data_ocorrencia}
                  onChange={(e) => setAdvForm((f) => ({ ...f, data_ocorrencia: e.target.value }))}
                />
              </div>
              {advForm.tipo === "suspensao" && (
                <div className="grid gap-1">
                  <Label>Dias de suspensão</Label>
                  <Input
                    type="number"
                    min={1}
                    value={advForm.suspensao_dias}
                    onChange={(e) => setAdvForm((f) => ({ ...f, suspensao_dias: e.target.value }))}
                  />
                </div>
              )}
            </div>
            <div className="grid gap-1">
              <Label>Motivo</Label>
              <Input
                value={advForm.motivo}
                onChange={(e) => setAdvForm((f) => ({ ...f, motivo: e.target.value }))}
                placeholder="Ex: Atraso reincidente"
              />
            </div>
            <div className="grid gap-1">
              <Label>Descrição (opcional)</Label>
              <Textarea
                value={advForm.descricao}
                onChange={(e) => setAdvForm((f) => ({ ...f, descricao: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdvOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => advertenciaMutation.mutate()}
              disabled={advertenciaMutation.isPending}
              className="bg-red-600 hover:bg-red-700"
            >
              {advertenciaMutation.isPending ? "Registrando..." : "Registrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

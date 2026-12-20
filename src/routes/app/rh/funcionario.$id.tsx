/**
 * VENDY360-DOC — Ficha do Funcionário
 * Arquivo: src/routes/app/rh/funcionario.$id.tsx
 *
 * Detalhe individual: dados, histórico, advertências, férias.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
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
import { useMemo, useState } from "react";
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

  const inicioMes = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1).toISOString();
  }, []);
  const { data: vendasMes = 0 } = useQuery({
    queryKey: ["funcionario-vendas-mes", id, inicioMes],
    enabled: !!funcionario,
    queryFn: async () => {
      const { data } = await supabase
        .from("vendas")
        .select("total, status")
        .eq("vendedor_id", id)
        .gte("created_at", inicioMes);
      return (data ?? [])
        .filter((v: any) => v.status !== "cancelada")
        .reduce((s: number, v: any) => s + (v.total ?? 0), 0);
    },
  });
  const { data: metaMes = 0 } = useQuery({
    queryKey: ["funcionario-meta-mes", id, inicioMes],
    enabled: !!funcionario,
    queryFn: async () => {
      const d = new Date();
      const { data } = await supabase
        .from("metas_vendedores")
        .select("valor_meta")
        .eq("vendedor_id", id)
        .eq("ano", d.getFullYear())
        .eq("mes", d.getMonth() + 1)
        .maybeSingle();
      return Number((data as any)?.valor_meta ?? 0);
    },
  });
  const { data: atrasos = { qtd: 0, min: 0 } } = useQuery({
    queryKey: ["funcionario-atrasos-mes", id, inicioMes],
    enabled: !!funcionario,
    queryFn: async () => {
      const { data } = await supabase
        .from("registros_ponto")
        .select("minutos_deficit")
        .eq("funcionario_id", id)
        .gte("data", inicioMes.slice(0, 10));
      const l = (data ?? []).filter((r: any) => (r.minutos_deficit ?? 0) > 0);
      return { qtd: l.length, min: l.reduce((a: number, r: any) => a + r.minutos_deficit, 0) };
    },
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
      const hoje = toDateISO();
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
        data_fim_gozo: toDateISO(fim),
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
    data_ocorrencia: toDateISO(),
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
        data_ocorrencia: toDateISO(),
        suspensao_dias: "",
      });
      queryClient.invalidateQueries({ queryKey: ["funcionario-advertencias", id] });
    },
    onError: (e: unknown) => toast.error(e instanceof Error ? e.message : "Falha ao registrar"),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (!funcionario) return <div>Funcionário não encontrado.</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Cabeçalho (prancha FichaFuncionario) */}
      <div>
        <Link to="/app/rh/funcionarios" className="text-xs text-[#667085] hover:underline">
          Funcionários ›
        </Link>
        <div className="mt-1 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-[28px] font-semibold leading-9 tracking-tight text-[#101828]">
              {funcionario.nome}
            </h1>
            <p className="text-sm text-[#475467]">Tudo sobre a pessoa em um só lugar.</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="h-10 rounded-lg font-semibold"
              onClick={abrirEdicao}
            >
              Editar
            </Button>
            <Link to="/app/rh/ponto">
              <Button className="h-10 rounded-lg bg-[#1A56DB] font-semibold hover:bg-[#1A44B4]">
                Ver ponto
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#101828]">Dados</h2>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-[#1A56DB]">
                <Camera className="h-3.5 w-3.5" /> {funcionario.foto_url ? "Trocar foto" : "Foto"}
                <input
                  type="file"
                  className="hidden"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["Nome", funcionario.nome],
                  ["Cargo", funcionario.cargo],
                  [
                    "Admissão",
                    funcionario.data_admissao
                      ? format(new Date(funcionario.data_admissao + "T12:00:00"), "dd/MM/yyyy")
                      : "—",
                  ],
                  [
                    "Salário",
                    ((funcionario.salario_base ?? 0) / 100).toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    }),
                  ],
                  [
                    "Jornada",
                    `${funcionario.carga_horaria_semanal ?? 0} h · ${funcionario.escala_tipo ?? "5x2"}`.replace(
                      "x",
                      "×",
                    ),
                  ],
                  [
                    "Comissão",
                    funcionario.comissao_percentual
                      ? `${funcionario.comissao_percentual}% das vendas`
                      : "Sem comissão",
                  ],
                ] as [string, string][]
              ).map(([l, v]) => (
                <div key={l}>
                  <div className="mb-1 text-[13px] text-[#475467]">{l}</div>
                  <div className="rounded-lg border border-[#E4E7EC] px-3 py-2.5 text-sm text-[#101828]">
                    {v || "—"}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#667085]">
              {funcionario.cpf && <span>CPF {funcionario.cpf}</span>}
              {funcionario.email && <span>· {funcionario.email}</span>}
              {funcionario.telefone && <span>· {funcionario.telefone}</span>}
              {funcionario.status === "demitido" && (
                <span className="rounded-full bg-[#FEF3F2] px-2 py-0.5 font-semibold text-[#B42318]">
                  Desligado
                </span>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
            <h2 className="mb-2 text-[15px] font-semibold text-[#101828]">Horário</h2>
            {(
              [
                [
                  "Segunda a sexta",
                  `${Math.floor((funcionario.jornada_diaria_minutos ?? 480) / 60)} h por dia`,
                ],
                [
                  "Folga",
                  funcionario.escala_folgas?.length
                    ? funcionario.escala_folgas
                        .map(
                          (d: number) =>
                            ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"][
                              d
                            ],
                        )
                        .join(" e ")
                    : "Definida na escala",
                ],
              ] as [string, string][]
            ).map(([l, v]) => (
              <div
                key={l}
                className="flex justify-between gap-3 border-b border-[#EAECF0] py-2 text-sm last:border-0"
              >
                <span className="text-[#475467]">{l}</span>
                <span className="text-right font-medium text-[#101828]">{v}</span>
              </div>
            ))}
            <Link
              to="/app/rh/escala"
              className="mt-2 inline-block text-xs font-medium text-[#1A56DB]"
            >
              Abrir a escala
            </Link>
          </section>
        </div>

        <div className="space-y-4">
          <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
            <h2 className="mb-3 text-[15px] font-semibold text-[#101828]">Neste mês</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[13px] text-[#475467]">Vendas</div>
                <div className="text-lg font-semibold text-[#101828]">
                  {(vendasMes / 100).toLocaleString("pt-BR", {
                    style: "currency",
                    currency: "BRL",
                    maximumFractionDigits: 0,
                  })}
                </div>
                <div className="text-xs text-[#667085]">
                  {metaMes
                    ? `meta ${(metaMes / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })}`
                    : "sem meta definida"}
                </div>
              </div>
              <div>
                <div className="text-[13px] text-[#475467]">Atrasos</div>
                <div className="text-lg font-semibold text-[#101828]">{atrasos.qtd}</div>
                <div className="text-xs text-[#667085]">{atrasos.min} min no total</div>
              </div>
            </div>
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-[13px]">
                <span className="text-[#475467]">Meta do mês</span>
                <span className="font-semibold text-[#101828]">
                  {metaMes ? `${Math.round((vendasMes / metaMes) * 100)}%` : "—"}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-[#EAECF0]">
                <div
                  className="h-full rounded-full bg-[#1A56DB]"
                  style={{ width: `${metaMes ? Math.min(100, (vendasMes / metaMes) * 100) : 0}%` }}
                />
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#101828]">Documentos</h2>
              <button
                type="button"
                className="text-xs font-semibold text-[#1A56DB]"
                onClick={() => setActiveTab("documentos")}
              >
                Anexar
              </button>
            </div>
            {(documentos ?? []).length === 0 ? (
              <p className="text-sm text-[#667085]">Nenhum documento anexado.</p>
            ) : (
              <ul className="space-y-1.5 text-sm text-[#101828]">
                {(documentos ?? []).slice(0, 4).map((d: any) => (
                  <li key={d.id} className="truncate">
                    {d.nome_arquivo ?? "Documento"}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
            <h2 className="mb-2 text-[15px] font-semibold text-[#101828]">Férias e ocorrências</h2>
            <ul className="space-y-1.5 text-sm text-[#344054]">
              <li>
                {(() => {
                  const f: any = (ferias ?? []).find((x: any) => x.data_inicio_gozo);
                  return f
                    ? `Férias: ${format(new Date(f.data_inicio_gozo + "T12:00:00"), "dd/MM")} a ${format(new Date(f.data_fim_gozo + "T12:00:00"), "dd/MM")}${f.status ? ` (${f.status})` : ""}`
                    : "Férias: nenhuma marcada";
                })()}
              </li>
              <li>
                Advertências:{" "}
                {(advertencias ?? []).length === 0
                  ? "nenhuma"
                  : `${(advertencias ?? []).length} registrada(s)`}
              </li>
            </ul>
            <button
              type="button"
              className="mt-2 text-xs font-semibold text-[#1A56DB]"
              onClick={() => setActiveTab("ferias")}
            >
              Gerenciar
            </button>
          </section>

          <Button
            variant="outline"
            className="h-9 w-full rounded-lg border-[#FECDCA] font-semibold text-[#B42318] hover:bg-[#FEF3F2]"
            disabled={funcionario.status === "demitido"}
            onClick={() => setDesligarOpen(true)}
          >
            {funcionario.status === "demitido" ? "Desligado" : "Desligar funcionário"}
          </Button>
        </div>
      </div>

      {/* Tabs Section */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="h-11 w-full justify-start rounded-none border-b border-[#E4E7EC] bg-transparent p-0">
          <TabsTrigger
            value="perfil"
            className="rounded-none border-b-2 border-transparent px-5 text-sm font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            Perfil
          </TabsTrigger>
          <TabsTrigger
            value="documentos"
            className="rounded-none border-b-2 border-transparent px-5 text-sm font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            Documentos
          </TabsTrigger>
          <TabsTrigger
            value="ferias"
            className="rounded-none border-b-2 border-transparent px-5 text-sm font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            Férias
          </TabsTrigger>

          <TabsTrigger
            value="historico"
            className="rounded-none border-b-2 border-transparent px-5 text-sm font-medium text-[#475467] shadow-none data-[state=active]:border-[#1A56DB] data-[state=active]:bg-transparent data-[state=active]:text-[#101828] data-[state=active]:shadow-none"
          >
            Histórico/Adv
          </TabsTrigger>
        </TabsList>

        <TabsContent value="perfil" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border border-[#E4E7EC] shadow-none bg-white rounded-xl p-8">
              <h3 className="text-lg font-semibold mb-6">Dados Pessoais</h3>
              <div className="grid gap-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[13px] font-medium text-[#344054]">Nascimento</Label>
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
                    <Label className="text-[13px] font-medium text-[#344054]">RG</Label>
                    <Input
                      readOnly
                      value={funcionario.rg || ""}
                      className="rounded-xl font-bold bg-slate-50 border-none h-11"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-[13px] font-medium text-[#344054]">Email</Label>
                  <Input
                    readOnly
                    value={funcionario.email || ""}
                    className="rounded-xl font-bold bg-slate-50 border-none h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[13px] font-medium text-[#344054]">Telefone</Label>
                  <Input
                    readOnly
                    value={funcionario.telefone || ""}
                    className="rounded-xl font-bold bg-slate-50 border-none h-11"
                  />
                </div>
              </div>
            </Card>

            <Card className="border border-[#E4E7EC] shadow-none bg-white rounded-xl p-8">
              <h3 className="text-lg font-semibold mb-6">Dados Bancários</h3>
              {funcionario.dados_bancarios ? (
                <div className="space-y-4">
                  <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
                    <p className="text-xs font-medium text-[#667085] mb-1">Banco</p>
                    <p className="font-semibold text-slate-700">
                      {(funcionario.dados_bancarios as any).banco}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
                      <p className="text-xs font-medium text-[#667085] mb-1">Agência</p>
                      <p className="font-semibold text-slate-700">
                        {(funcionario.dados_bancarios as any).agencia}
                      </p>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
                      <p className="text-xs font-medium text-[#667085] mb-1">Conta</p>
                      <p className="font-semibold text-slate-700">
                        {(funcionario.dados_bancarios as any).conta}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center border-2 border-dashed border-slate-100 rounded-xl">
                  <p className="text-slate-400 font-bold text-sm">
                    Nenhum dado bancário registrado.
                  </p>
                  <Button
                    variant="ghost"
                    className="mt-4 text-blue-600 font-semibold text-xs"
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
          <Card className="border border-[#E4E7EC] shadow-none bg-white rounded-xl overflow-hidden">
            <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold">Documentos Digitais</CardTitle>
                <CardDescription className="text-xs font-bold">
                  Contratos, RG, CPF e Atestados
                </CardDescription>
              </div>
              <Button
                onClick={() => setDocOpen(true)}
                className="bg-[#1A56DB] hover:bg-[#1A44B4] text-white font-semibold rounded-xl h-11 px-6  gap-2"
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
                      <div className="w-12 h-12 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-semibold text-slate-900">{doc.tipo}</p>
                        <p className="text-xs font-bold text-slate-400">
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
                        className="h-10 w-10 text-slate-400 hover:text-blue-600"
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
            <Card className="border-none shadow-sm bg-blue-600 text-white rounded-xl p-8 flex flex-col justify-between overflow-hidden relative">
              <div className="absolute top-0 right-0 p-6 opacity-10">
                <Calendar className="w-24 h-24" />
              </div>
              <div className="relative z-10">
                <p className="text-xs font-semibold text-blue-200 mb-2">Saldo de Férias</p>
                <h2 className="text-5xl font-semibold">
                  22 <span className="text-xl opacity-50">dias</span>
                </h2>
              </div>
              <div className="relative z-10 pt-8 border-t border-white/10 mt-8">
                <p className="text-xs font-bold text-blue-100 leading-relaxed italic">
                  "Referente ao período aquisitivo: 10/01/2024 - 09/01/2025"
                </p>
              </div>
            </Card>

            <Card className="md:col-span-2 border border-[#E4E7EC] shadow-none bg-white rounded-xl overflow-hidden">
              <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold text-slate-900">
                    Histórico de Gozo
                  </CardTitle>
                  <CardDescription className="text-xs font-bold">
                    Períodos usufruídos e agendados
                  </CardDescription>
                </div>
                <Button
                  onClick={() => setFeriasOpen(true)}
                  className="bg-[#1A56DB] hover:bg-[#1A44B4] text-white font-semibold rounded-xl h-11 px-6  gap-2"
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
                        <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                          <Calendar className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {f.data_inicio_gozo
                              ? format(new Date(f.data_inicio_gozo), "dd/MM/yyyy")
                              : "--"}{" "}
                            -{" "}
                            {f.data_fim_gozo
                              ? format(new Date(f.data_fim_gozo), "dd/MM/yyyy")
                              : "--"}
                          </p>
                          <p className="text-xs font-bold text-slate-400">
                            {f.dias_usufruidos} dias usufruídos
                          </p>
                        </div>
                      </div>
                      <Badge className="bg-emerald-100 text-emerald-600 font-semibold border-none text-[9px]">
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
          <Card className="border border-[#E4E7EC] shadow-none bg-white rounded-xl overflow-hidden">
            <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg font-semibold text-slate-900">
                  Advertências & Suspensões
                </CardTitle>
                <CardDescription className="text-xs font-bold">
                  Registro de conduta e ocorrências
                </CardDescription>
              </div>
              <Button
                onClick={() => setAdvOpen(true)}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl h-11 px-6  shadow-red-100 gap-2"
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
                            "font-semibold text-xs px-3 py-1",
                            adv.tipo === "suspensao"
                              ? "bg-red-100 text-red-600"
                              : "bg-amber-100 text-amber-600",
                          )}
                        >
                          {adv.tipo}
                        </Badge>
                        <span className="text-sm font-semibold text-slate-900">{adv.motivo}</span>
                      </div>
                      <span className="text-xs font-bold text-slate-400">
                        {adv.data_advertencia
                          ? format(new Date(adv.data_advertencia), "dd/MM/yyyy")
                          : "--"}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 font-medium leading-relaxed bg-white/50 p-4 rounded-lg border border-slate-100 italic">
                      "{adv.descricao}"
                    </p>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                      <div className="flex items-center gap-4">
                        {adv.ciencia_funcionario ? (
                          <Badge
                            variant="outline"
                            className="text-emerald-600 border-emerald-100 bg-emerald-50 text-[9px] font-semibold px-2"
                          >
                            <CheckCircle2 className="w-3 h-3 mr-1" /> Funcionário Ciente
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="text-slate-400 border-slate-100 text-[9px] font-semibold px-2"
                          >
                            Aguardando Ciência
                          </Badge>
                        )}
                        {adv.documento_url && (
                          <Button
                            variant="link"
                            className="h-auto p-0 text-xs font-semibold text-blue-600"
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

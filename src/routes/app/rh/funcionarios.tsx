/**
 * VENDY360-DOC — Funcionários
 * Arquivo: src/routes/app/rh/funcionarios.tsx
 *
 * CRUD de funcionários (cadastro, status, documentos).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Users,
  UserPlus,
  Search,
  Filter,
  FileText,
  Calendar,
  AlertCircle,
  XCircle,
  Mail,
  Smartphone,
  Briefcase,
  Clock,
  ShieldCheck,
  ChevronRight,
  UserCog,
  Loader2,
  Plus,
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/app/rh/funcionarios")({
  component: FuncionariosRH,
});

const emptyFuncionario = {
  nome: "",
  cpf: "",
  cargo: "",
  departamento: "",
  email: "",
  telefone: "",
  tipo_contrato: "clt",
  carga_horaria_semanal: 44,
  data_admissao: format(new Date(), "yyyy-MM-dd"),
  salario_base_reais: "", // string em reais com vírgula (ex: "1.500,00")
  jornada_horas: "", // string em horas (ex: "8", "7,5", "8:00")
};

// Converte string em reais ("1.500,00" / "1500,5" / "1500.50") para centavos int
function reaisToCentavos(input: string): number {
  if (!input) return 0;
  const clean = String(input).trim().replace(/\s/g, "").replace(/\./g, "").replace(",", ".");
  const num = parseFloat(clean);
  if (Number.isNaN(num) || num < 0) return 0;
  return Math.round(num * 100);
}

// Converte centavos int para string reais pt-BR
function centavosToReaisStr(cents: number | null | undefined): string {
  if (cents == null) return "";
  return (cents / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

// Converte string de jornada ("8", "7,5", "8:00", "7:30") para minutos int, ou null
function jornadaToMinutos(input: string): number | null {
  const s = String(input || "").trim();
  if (!s) return null;
  if (s.includes(":")) {
    const [h, m] = s.split(":");
    const hh = parseInt(h, 10);
    const mm = parseInt(m || "0", 10);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return null;
    const total = hh * 60 + mm;
    return total > 0 ? total : null;
  }
  const num = parseFloat(s.replace(",", "."));
  if (Number.isNaN(num) || num <= 0) return null;
  return Math.round(num * 60);
}

function FuncionariosRH() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [funcionarioToDeactivate, setFuncionarioToDeactivate] = useState<{
    id: string;
    nome: string;
  } | null>(null);
  const [newFuncionario, setNewFuncionario] = useState(emptyFuncionario);

  const { data: membership } = useQuery({
    queryKey: ["user-membership"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;
      const { data } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", user.id)
        .single();
      return data;
    },
  });

  const admitirMutation = useMutation({
    mutationFn: async () => {
      if (!membership?.tenant_id) throw new Error("Tenant não encontrado");
      const { salario_base_reais, jornada_horas, ...rest } = newFuncionario;
      const payload: any = {
        ...rest,
        salario_base: reaisToCentavos(salario_base_reais),
        jornada_diaria_minutos: jornadaToMinutos(jornada_horas),
        tenant_id: membership.tenant_id,
        status: "ativo",
      };
      const { error } = await supabase.from("funcionarios").insert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["funcionarios"] });
      toast.success("Funcionário admitido com sucesso!");
      setIsDialogOpen(false);
      setNewFuncionario(emptyFuncionario);
    },
    onError: (error) => {
      toast.error("Erro ao admitir: " + error.message);
    },
  });
  const { data: funcionarios, isLoading } = useQuery({
    queryKey: ["funcionarios", searchTerm],
    queryFn: async () => {
      let query = supabase.from("funcionarios").select("*").neq("status", "demitido").order("nome");
      if (searchTerm) {
        query = query.or(`nome.ilike.%${searchTerm}%,cpf.ilike.%${searchTerm}%`);
      }
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
  });

  const desativarMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("funcionarios")
        .update({ status: "demitido", data_demissao: format(new Date(), "yyyy-MM-dd") })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["funcionarios"] });
      toast.success("Funcionário desativado.");
      setFuncionarioToDeactivate(null);
    },
    onError: (error) => toast.error("Erro: " + error.message),
  });

  const { data: stats } = useQuery({
    queryKey: ["funcionarios-stats"],
    queryFn: async () => {
      const { data: ativos } = await supabase
        .from("funcionarios")
        .select("id", { count: "exact" })
        .eq("status", "ativo");
      const { data: ferias } = await supabase
        .from("funcionarios")
        .select("id", { count: "exact" })
        .eq("status", "ferias");
      return {
        total: funcionarios?.length || 0,
        ativosCount: ativos?.length || 0,
        feriasCount: ferias?.length || 0,
      };
    },
    enabled: !!funcionarios,
  });

  const statusMap = {
    ativo: { label: "Ativo", color: "bg-emerald-100 text-emerald-600" },
    ferias: { label: "Férias", color: "bg-blue-100 text-blue-600" },
    afastado: { label: "Afastado", color: "bg-amber-100 text-amber-600" },
    demitido: { label: "Demitido", color: "bg-red-100 text-red-600" },
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <UserCog className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Funcionários</h1>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-blue-100">
                <UserPlus className="w-5 h-5" /> Admitir Funcionário
              </Button>
            </DialogTrigger>
            <DialogContent className="rounded-[32px] border-none shadow-2xl p-8 max-w-2xl">
              <DialogHeader>
                <DialogTitle className="text-2xl font-black text-slate-900">
                  Nova Admissão
                </DialogTitle>
                <DialogDescription className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mt-1">
                  Preencha os dados básicos do novo colaborador
                </DialogDescription>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-6 mt-6">
                <div className="space-y-2 col-span-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Nome Completo
                  </Label>
                  <Input
                    placeholder="Ex: João Silva"
                    className="rounded-xl font-bold bg-slate-50 border-none h-12"
                    value={newFuncionario.nome}
                    onChange={(e) => setNewFuncionario({ ...newFuncionario, nome: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    CPF
                  </Label>
                  <Input
                    placeholder="000.000.000-00"
                    className="rounded-xl font-bold bg-slate-50 border-none h-12"
                    value={newFuncionario.cpf}
                    onChange={(e) => setNewFuncionario({ ...newFuncionario, cpf: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Cargo
                  </Label>
                  <Input
                    placeholder="Ex: Vendedor"
                    className="rounded-xl font-bold bg-slate-50 border-none h-12"
                    value={newFuncionario.cargo}
                    onChange={(e) =>
                      setNewFuncionario({ ...newFuncionario, cargo: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Departamento
                  </Label>
                  <Input
                    placeholder="Ex: Vendas"
                    className="rounded-xl font-bold bg-slate-50 border-none h-12"
                    value={newFuncionario.departamento}
                    onChange={(e) =>
                      setNewFuncionario({ ...newFuncionario, departamento: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    E-mail
                  </Label>
                  <Input
                    type="email"
                    placeholder="joao@email.com"
                    className="rounded-xl font-bold bg-slate-50 border-none h-12"
                    value={newFuncionario.email}
                    onChange={(e) =>
                      setNewFuncionario({ ...newFuncionario, email: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Telefone
                  </Label>
                  <Input
                    placeholder="(11) 99999-9999"
                    className="rounded-xl font-bold bg-slate-50 border-none h-12"
                    value={newFuncionario.telefone}
                    onChange={(e) =>
                      setNewFuncionario({ ...newFuncionario, telefone: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Tipo de Contrato
                  </Label>
                  <Select
                    value={newFuncionario.tipo_contrato}
                    onValueChange={(v) =>
                      setNewFuncionario({ ...newFuncionario, tipo_contrato: v })
                    }
                  >
                    <SelectTrigger className="rounded-xl font-bold bg-slate-50 border-none h-12">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="clt">CLT</SelectItem>
                      <SelectItem value="pj">PJ</SelectItem>
                      <SelectItem value="estagio">Estágio</SelectItem>
                      <SelectItem value="temporario">Temporário</SelectItem>
                      <SelectItem value="autonomo">Autônomo</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Carga Horária Semanal
                  </Label>
                  <Input
                    type="number"
                    className="rounded-xl font-bold bg-slate-50 border-none h-12"
                    value={newFuncionario.carga_horaria_semanal}
                    onChange={(e) =>
                      setNewFuncionario({
                        ...newFuncionario,
                        carga_horaria_semanal: parseInt(e.target.value) || 44,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Salário base (R$)
                  </Label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    placeholder="Ex: 1.500,00"
                    className="rounded-xl font-bold bg-slate-50 border-none h-12"
                    value={newFuncionario.salario_base_reais}
                    onChange={(e) =>
                      setNewFuncionario({ ...newFuncionario, salario_base_reais: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Jornada diária (horas) — opcional
                  </Label>
                  <Input
                    type="text"
                    inputMode="decimal"
                    placeholder="Ex: 8, 7,5 ou 8:00"
                    className="rounded-xl font-bold bg-slate-50 border-none h-12"
                    value={newFuncionario.jornada_horas}
                    onChange={(e) =>
                      setNewFuncionario({ ...newFuncionario, jornada_horas: e.target.value })
                    }
                  />
                  <p className="text-[12px] text-slate-400 font-bold">
                    Deixe em branco para usar a jornada da empresa.
                  </p>
                </div>
              </div>
              <DialogFooter className="mt-8 gap-3">
                <Button
                  variant="outline"
                  className="rounded-xl font-black h-12 px-8"
                  onClick={() => setIsDialogOpen(false)}
                >
                  Cancelar
                </Button>
                <Button
                  className="bg-blue-600 hover:bg-blue-700 text-white font-black h-12 px-8 rounded-xl shadow-lg shadow-blue-100"
                  onClick={() => admitirMutation.mutate()}
                  disabled={admitirMutation.isPending}
                >
                  {admitirMutation.isPending ? "Processando..." : "Confirmar Admissão"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          {
            label: "Total Equipe",
            value: stats?.total || 0,
            sub: `${stats?.ativosCount || 0} ativos hoje`,
            icon: <Users className="w-4 h-4" />,
          },
          {
            label: "Folha Estimada",
            value: "R$ 32.450",
            sub: "Ref. Junho",
            icon: <FileText className="w-4 h-4" />,
          },
          {
            label: "Em Férias",
            value: stats?.feriasCount || 0,
            sub: "Colaboradores",
            icon: <Calendar className="w-4 h-4" />,
          },
          {
            label: "Documentos",
            value: "3",
            sub: "Vencendo em 7d",
            icon: <AlertCircle className="w-4 h-4 text-red-500" />,
          },
        ].map((s, i) => (
          <Card key={i} className="border-none shadow-sm bg-white">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  {s.label}
                </span>
                <div className="text-slate-300">{s.icon}</div>
              </div>
              <div className="text-2xl font-black text-slate-900">{s.value}</div>
              <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">
                {s.sub}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main List */}
      <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
        <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Buscar por nome ou CPF..."
                className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[600px]">
            {isLoading ? (
              <div className="flex items-center justify-center p-12">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              </div>
            ) : (
              <div className="divide-y divide-slate-50">
                {funcionarios?.map((f) => (
                  <div
                    key={f.id}
                    className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer group"
                    onClick={() => navigate({ to: `/app/rh/funcionario/${f.id}` })}
                  >
                    <div className="flex items-center gap-4">
                      {f.foto_url ? (
                        <img
                          src={f.foto_url}
                          alt={f.nome}
                          className="w-12 h-12 rounded-2xl object-cover"
                        />
                      ) : (
                        <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                          {f.nome[0]}
                        </div>
                      )}
                      <div>
                        <h4 className="font-black text-slate-900">{f.nome}</h4>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                          {f.cargo} · {f.departamento}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-12">
                      <div className="text-right">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">
                          Admissão
                        </span>
                        <span className="text-sm font-black text-slate-900">
                          {f.data_admissao ? format(new Date(f.data_admissao), "dd/MM/yyyy") : "-"}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-300 block mb-1">
                          Salário Base
                        </span>
                        <span className="text-sm font-black text-slate-900">
                          R$ {(f.salario_base / 100).toFixed(2)}
                        </span>
                      </div>
                      <Badge
                        className={cn(
                          "font-black text-[9px] uppercase tracking-widest px-3 py-1 border-none",
                          statusMap[f.status as keyof typeof statusMap]?.color ||
                            "bg-slate-100 text-slate-600",
                        )}
                      >
                        {statusMap[f.status as keyof typeof statusMap]?.label || f.status}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 text-slate-300 hover:text-red-600"
                        onClick={(e) => {
                          e.stopPropagation();
                          setFuncionarioToDeactivate({ id: f.id, nome: f.nome });
                        }}
                        title="Desativar"
                      >
                        <XCircle className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      <AlertDialog
        open={!!funcionarioToDeactivate}
        onOpenChange={(o) => !o && setFuncionarioToDeactivate(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Desativar funcionário?</AlertDialogTitle>
            <AlertDialogDescription>
              {funcionarioToDeactivate?.nome} será marcado como demitido e removido da lista ativa.
              Esta ação pode ser revertida pelo banco de dados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={() =>
                funcionarioToDeactivate && desativarMutation.mutate(funcionarioToDeactivate.id)
              }
            >
              Desativar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

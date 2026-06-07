import { createFileRoute } from "@tanstack/react-router";
import { 
  Calendar, 
  Clock, 
  Search, 
  Filter, 
  MoreVertical,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  History,
  Download,
  Fingerprint,
  ChevronRight,
  ArrowRight,
  User,
  QrCode,
  Loader2
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/app/rh/ponto")({
  component: PontoRH,
});

function computeTotalHoras(e1: string, s1: string, e2: string, s2: string): number {
  const toMin = (t: string) => {
    if (!t) return null;
    const [h, m] = t.split(":").map(Number);
    return h * 60 + (m || 0);
  };
  const m1a = toMin(e1), m1b = toMin(s1), m2a = toMin(e2), m2b = toMin(s2);
  let total = 0;
  if (m1a !== null && m1b !== null) total += Math.max(0, m1b - m1a);
  if (m2a !== null && m2b !== null) total += Math.max(0, m2b - m2a);
  return Math.round((total / 60) * 100) / 100;
}

function PontoRH() {
  const [searchTerm, setSearchTerm] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [manual, setManual] = useState({
    funcionario_id: "",
    entrada1: "",
    saida1: "",
    entrada2: "",
    saida2: "",
    justificativa: "",
  });
  const queryClient = useQueryClient();
  const today = format(new Date(), 'yyyy-MM-dd');

  const { data: membership } = useQuery({
    queryKey: ['user-membership'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Não autenticado");
      const { data } = await supabase
        .from('tenant_members')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single();
      return data;
    }
  });

  const { data: registros, isLoading } = useQuery({
    queryKey: ['registros-ponto', today, searchTerm, membership?.tenant_id],
    queryFn: async () => {
      if (!membership?.tenant_id) return [];
      let query = supabase
        .from('registros_ponto')
        .select(`
          *,
          funcionarios (
            id,
            nome,
            cargo
          )
        `)
        .eq('data', today)
        .eq('tenant_id', membership.tenant_id);
      
      const { data, error } = await query;
      if (error) throw error;
      return data;
    },
    enabled: !!membership?.tenant_id
  });

  const { data: stats } = useQuery({
    queryKey: ['ponto-stats', today, membership?.tenant_id],
    queryFn: async () => {
      if (!membership?.tenant_id) return { total: 0, presentes: 0, porcentagem: 0 };
      const { count: total } = await supabase
        .from('funcionarios')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'ativo')
        .eq('tenant_id', membership.tenant_id);
      
      const presentes = registros?.length || 0;
      
      return {
        total: total || 0,
        presentes,
        porcentagem: total && total > 0 ? (presentes / total) * 100 : 0
      };
    },
    enabled: !!membership?.tenant_id && !!registros
  });

  const registrarPonto = useMutation({
    mutationFn: async (funcionarioId: string) => {
      if (!membership?.tenant_id) throw new Error("Tenant não identificado");
      
      const { data: existing } = await supabase
        .from('registros_ponto')
        .select('*')
        .eq('funcionario_id', funcionarioId)
        .eq('data', today)
        .eq('tenant_id', membership.tenant_id)
        .maybeSingle();

      const now = format(new Date(), 'HH:mm:ss');

      if (existing) {
        let updateData = {};
        if (!existing.saida1) updateData = { saida1: now };
        else if (!existing.entrada2) updateData = { entrada2: now };
        else if (!existing.saida2) updateData = { saida2: now };
        else if (!existing.entrada3) updateData = { entrada3: now };
        else if (!existing.saida3) updateData = { saida3: now };

        const { error } = await supabase
          .from('registros_ponto')
          .update(updateData)
          .eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('registros_ponto')
          .insert({
            tenant_id: membership.tenant_id,
            funcionario_id: funcionarioId,
            data: today,
            entrada1: now
          });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registros-ponto'] });
      toast.success("Ponto registrado com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao registrar ponto: " + error.message);
    }
  });

  const { data: funcionariosAtivos } = useQuery({
    queryKey: ['funcionarios-ativos', membership?.tenant_id],
    queryFn: async () => {
      if (!membership?.tenant_id) return [];
      const { data } = await supabase
        .from('funcionarios')
        .select('id, nome')
        .eq('tenant_id', membership.tenant_id)
        .eq('status', 'ativo')
        .order('nome');
      return data || [];
    },
    enabled: !!membership?.tenant_id,
  });

  const registroManual = useMutation({
    mutationFn: async () => {
      if (!membership?.tenant_id) throw new Error("Tenant não identificado");
      if (!manual.funcionario_id) throw new Error("Selecione um funcionário");
      const { data: { user } } = await supabase.auth.getUser();
      const total = computeTotalHoras(manual.entrada1, manual.saida1, manual.entrada2, manual.saida2);
      const { error } = await supabase.from('registros_ponto').insert({
        tenant_id: membership.tenant_id,
        funcionario_id: manual.funcionario_id,
        data: today,
        entrada1: manual.entrada1 || null,
        saida1: manual.saida1 || null,
        entrada2: manual.entrada2 || null,
        saida2: manual.saida2 || null,
        total_horas: total,
        tipo: 'normal',
        ajustado_por: user?.id || null,
        justificativa: manual.justificativa || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['registros-ponto'] });
      toast.success("Registro salvo!");
      setManualOpen(false);
      setManual({ funcionario_id: "", entrada1: "", saida1: "", entrada2: "", saida2: "", justificativa: "" });
    },
    onError: (e: Error) => toast.error("Erro: " + e.message),
  });

  const totalManual = computeTotalHoras(manual.entrada1, manual.saida1, manual.entrada2, manual.saida2);


  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
            <Fingerprint className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Controle de Ponto</h1>
            <p className="text-slate-500 font-bold text-sm">Registro de jornada e cálculo de horas extras</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="font-black h-12 rounded-xl border-slate-200">
             <Download className="w-4 h-4 mr-2" /> Relatório XLSX
          </Button>
          <Button onClick={() => setManualOpen(true)} className="bg-blue-600 hover:bg-blue-700 text-white font-black gap-2 h-12 rounded-xl shadow-lg shadow-blue-100">
            Registrar Ponto
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-6 border-b border-slate-50 flex flex-row items-center justify-between">
                 <div className="flex items-center gap-4">
                    <div className="relative w-80">
                       <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                       <Input placeholder="Buscar por funcionário..." className="pl-9 h-11 bg-slate-50 border-none text-sm font-bold rounded-xl" />
                    </div>
                 </div>
                 <Badge variant="outline" className="font-bold border-slate-100 uppercase">
                    {format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR })}
                 </Badge>
              </CardHeader>
               <CardContent className="p-0">
                  <ScrollArea className="h-[500px]">
                    {isLoading ? (
                      <div className="flex items-center justify-center p-12">
                        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-50">
                        {registros?.map((p) => (
                          <div key={p.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                             <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 font-black uppercase">
                                   {p.funcionarios?.nome?.[0] || '?'}
                                </div>
                                <div>
                                   <h4 className="font-black text-slate-900">{p.funcionarios?.nome}</h4>
                                   <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{p.funcionarios?.cargo}</p>
                                </div>
                             </div>
                             <div className="grid grid-cols-4 gap-6">
                                <div className="text-center">
                                   <p className="text-[8px] font-black uppercase text-slate-300 mb-1">Entrada</p>
                                   <p className="text-xs font-black text-slate-900">{p.entrada1 || '--:--'}</p>
                                </div>
                                <div className="text-center">
                                   <p className="text-[8px] font-black uppercase text-slate-300 mb-1">Intervalo</p>
                                   <p className="text-xs font-black text-slate-900">{p.saida1 || '--:--'} - {p.entrada2 || '--:--'}</p>
                                </div>
                                <div className="text-center">
                                   <p className="text-[8px] font-black uppercase text-slate-300 mb-1">Saída</p>
                                   <p className="text-xs font-black text-slate-900">{p.saida2 || '--:--'}</p>
                                </div>
                                <div className="text-center">
                                   <p className="text-[8px] font-black uppercase text-slate-300 mb-1">Total</p>
                                   <span className={cn(
                                     "text-xs font-black px-2 py-0.5 rounded",
                                     p.horas_extras && p.horas_extras > 0 ? "bg-amber-100 text-amber-600" : "bg-emerald-100 text-emerald-600"
                                   )}>{p.total_horas || 0}h</span>
                                </div>
                             </div>
                             <Button variant="ghost" size="icon" className="h-10 w-10 text-slate-300">
                                <MoreVertical className="w-4 h-4" />
                             </Button>
                          </div>
                        ))}
                        {registros?.length === 0 && (
                          <div className="p-12 text-center text-slate-400 font-bold">Nenhum registro encontrado para hoje.</div>
                        )}
                      </div>
                    )}
                  </ScrollArea>
               </CardContent>
           </Card>
        </div>

        <div className="space-y-8">
           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6 border border-slate-50">
              <h3 className="text-lg font-black mb-6">Status da Equipe</h3>
              <div className="space-y-6">
                 <div className="space-y-2">
                    <div className="flex justify-between text-xs font-black uppercase tracking-widest text-slate-400">
                       <span>Presentes</span>
                       <span className="text-emerald-600">{stats?.presentes || 0} / {stats?.total || 0}</span>
                    </div>
                    <Progress value={stats?.porcentagem || 0} className="h-1.5 bg-slate-100" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100 text-center">
                       <p className="text-[10px] font-black uppercase text-blue-400 mb-1">Em Almoço</p>
                       <p className="text-2xl font-black text-blue-900">2</p>
                    </div>
                    <div className="p-4 bg-red-50 rounded-2xl border border-red-100 text-center">
                       <p className="text-[10px] font-black uppercase text-red-400 mb-1">Faltas</p>
                       <p className="text-2xl font-black text-red-900">1</p>
                    </div>
                 </div>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <Clock className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-6 relative z-10">Alerta de Horas Extras</h3>
              <div className="space-y-4 relative z-10">
                 <div className="p-4 bg-amber-500/10 rounded-2xl border border-amber-500/20">
                    <p className="text-xs font-bold text-amber-200 leading-relaxed italic">
                      "Juliana Mendes ultrapassou o limite de 10h extras semanais. Verifique a escala de folgas."
                    </p>
                 </div>
                 <Button className="w-full bg-white text-[#0D1B3E] hover:bg-slate-100 h-11 rounded-xl font-black text-xs uppercase tracking-widest">
                    Ver Escala Semanal
                 </Button>
              </div>
           </Card>
        </div>
      </div>

      <Dialog open={manualOpen} onOpenChange={setManualOpen}>
        <DialogContent className="rounded-[32px] border-none shadow-2xl p-8 max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black">Registrar Ponto</DialogTitle>
            <DialogDescription className="font-bold">Hoje · {format(new Date(), "dd/MM/yyyy")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Funcionário</Label>
              <Select value={manual.funcionario_id} onValueChange={(v) => setManual({...manual, funcionario_id: v})}>
                <SelectTrigger className="rounded-xl bg-slate-50 border-none h-12 font-bold mt-1">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {funcionariosAtivos?.map(f => (
                    <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Entrada 1</Label>
                <Input type="time" className="rounded-xl bg-slate-50 border-none h-12 font-bold mt-1" value={manual.entrada1} onChange={(e) => setManual({...manual, entrada1: e.target.value})} />
              </div>
              <div>
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Saída 1</Label>
                <Input type="time" className="rounded-xl bg-slate-50 border-none h-12 font-bold mt-1" value={manual.saida1} onChange={(e) => setManual({...manual, saida1: e.target.value})} />
              </div>
              <div>
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Entrada 2</Label>
                <Input type="time" className="rounded-xl bg-slate-50 border-none h-12 font-bold mt-1" value={manual.entrada2} onChange={(e) => setManual({...manual, entrada2: e.target.value})} />
              </div>
              <div>
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Saída 2</Label>
                <Input type="time" className="rounded-xl bg-slate-50 border-none h-12 font-bold mt-1" value={manual.saida2} onChange={(e) => setManual({...manual, saida2: e.target.value})} />
              </div>
            </div>
            <div className="p-3 bg-blue-50 rounded-xl text-center">
              <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">Total Calculado</span>
              <div className="text-2xl font-black text-blue-700">{totalManual}h</div>
            </div>
            <div>
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Justificativa (opcional)</Label>
              <Textarea className="rounded-xl bg-slate-50 border-none mt-1 font-bold" value={manual.justificativa} onChange={(e) => setManual({...manual, justificativa: e.target.value})} />
            </div>
          </div>
          <DialogFooter className="mt-6 gap-2">
            <Button variant="outline" className="rounded-xl font-black h-12 px-6" onClick={() => setManualOpen(false)}>Cancelar</Button>
            <Button
              className="bg-blue-600 hover:bg-blue-700 text-white font-black h-12 px-6 rounded-xl"
              onClick={() => registroManual.mutate()}
              disabled={registroManual.isPending}
            >
              {registroManual.isPending ? "Salvando..." : "Salvar Registro"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

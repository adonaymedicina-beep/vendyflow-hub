/**
 * VENDY360-DOC — View do Painel Admin — FeatureFlagsView
 * Arquivo: src/components/admin/FeatureFlagsView.tsx
 *
 * Visão do super admin (acessível apenas via /admin).
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { 
  ShieldCheck, 
  Zap, 
  Layers,
  CheckCircle2,
  XCircle
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { insertAuditLog } from "@/lib/audit";
import { cn } from "@/lib/utils";

export function FeatureFlagsView() {
  const [flags, setFlags] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const plans = ['starter', 'profissional', 'empresarial'];

  useEffect(() => {
    fetchFlags();
  }, []);

  const fetchFlags = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('feature_flags')
      .select('*')
      .order('feature');
    
    if (error) console.error(error);
    else setFlags(data || []);
    setLoading(false);
  };

  const toggleFlag = async (id: string, current: boolean) => {
    const flag = flags.find((f) => f.id === id);
    const { error } = await supabase
      .from('feature_flags')
      .update({ enabled: !current })
      .eq('id', id);

    if (error) {
      toast.error("Erro ao atualizar flag");
    } else {
      toast.success("Flag atualizada com sucesso");
      setFlags(flags.map(f => f.id === id ? { ...f, enabled: !current } : f));
      insertAuditLog({
        tipo_acao: "feature_flag_alterada",
        descricao: `Flag ${flag?.feature ?? id} (${flag?.plan ?? "?"}) alterada para ${!current}`,
        payload: { flag: flag?.feature, plano: flag?.plan, valor_anterior: current, valor_novo: !current },
      });
    }
  };

  // Agrupar flags por feature para exibição na tabela
  const uniqueFeatures = Array.from(new Set(flags.map(f => f.feature)));

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
        <CardHeader className="px-0 pt-0 mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-slate-900 rounded-xl flex items-center justify-center text-white">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <CardTitle className="text-xl font-bold text-slate-900">Feature Flags</CardTitle>
          </div>
          <CardDescription className="font-bold">Controle dinâmico de funcionalidades por plano</CardDescription>
        </CardHeader>

        <div className="overflow-x-auto rounded-2xl border border-slate-50">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50">
                <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-400 tracking-widest">Funcionalidade</th>
                {plans.map(p => (
                  <th key={p} className="px-6 py-4 text-xs font-semibold uppercase text-slate-400 tracking-widest text-center">{p}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan={plans.length + 1} className="p-12 text-center text-slate-400 text-xs font-medium animate-pulse">Consultando configuração de features...</td>
                </tr>
              ) : uniqueFeatures.map((featureName) => (
                <tr key={featureName} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-6">
                    <div>
                      <p className="font-semibold text-slate-900">{featureName}</p>
                    </div>
                  </td>
                  {plans.map(p => {
                    const flag = flags.find(f => f.feature === featureName && f.plan === p);
                    return (
                      <td key={p} className="px-6 py-6 text-center">
                        <div className="flex justify-center">
                          <Switch 
                            checked={flag?.enabled || false} 
                            onCheckedChange={() => flag && toggleFlag(flag.id, flag.enabled)}
                            className="data-[state=checked]:bg-slate-900"
                          />
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>


      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
         <Card className="border-none shadow-sm bg-slate-900 text-white rounded-[32px] p-8">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-400" /> Ativação Instantânea
            </h3>
            <p className="text-xs text-slate-400 font-medium leading-relaxed mb-6">
              As alterações de feature flags são propagadas via Realtime e refletidas no frontend dos lojistas sem necessidade de refresh ou redeploy.
            </p>
            <Button variant="outline" className="w-full h-11 border-white/10 hover:bg-white/5 text-white font-semibold text-xs uppercase tracking-widest rounded-xl">
              Ver Documentação Técnica
            </Button>
         </Card>

         <Card className="border-none shadow-sm bg-white rounded-[32px] p-8 border border-slate-100">
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-slate-900">
              <Layers className="w-5 h-5 text-blue-500" /> Regras de Planos
            </h3>
            <p className="text-xs text-slate-500 font-medium leading-relaxed mb-6">
              Funcionalidades ativas no banco mas não inclusas no plano do lojista serão automaticamente ocultadas pela função `check_feature()`.
            </p>
            <Button variant="ghost" className="w-full h-11 text-slate-400 hover:text-slate-900 font-semibold text-xs uppercase tracking-widest rounded-xl">
              Gerenciar Planos e Preços
            </Button>
         </Card>
      </div>
    </div>
  );
}

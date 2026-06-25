/**
 * VENDY360-DOC — Admin — Métricas de Onboarding
 * Arquivo: src/routes/app/admin.onboarding.tsx
 *
 * Funil de conclusão de onboarding dos tenants.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Rocket, CheckCircle2, Clock, Users, TrendingDown } from "lucide-react";

export const Route = createFileRoute("/app/admin/onboarding")({ component: OnboardingAnalytics });

type Row = {
  tenant_id: string;
  phase1_complete: boolean;
  phase2_complete: boolean;
  phase3_complete: boolean;
  phase1_completed_at: string | null;
  created_at: string;
  active_step: string | null;
};

function OnboardingAnalytics() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("onboarding_phases").select("*").limit(2000);
      setRows((data as Row[]) || []);
      setLoading(false);
    })();
  }, []);

  const total = rows.length || 1;
  const p1 = rows.filter(r => r.phase1_complete).length;
  const p2 = rows.filter(r => r.phase2_complete).length;
  const p3 = rows.filter(r => r.phase3_complete).length;

  // Tempo médio até Fase 1
  const tempos = rows
    .filter(r => r.phase1_complete && r.phase1_completed_at)
    .map(r => (new Date(r.phase1_completed_at!).getTime() - new Date(r.created_at).getTime()) / 60000);
  const tempoMedio = tempos.length ? Math.round(tempos.reduce((a, b) => a + b, 0) / tempos.length) : 0;
  const sub30 = tempos.filter(t => t < 30).length;

  // Drop-off por step
  const stepCounts: Record<string, number> = {};
  rows.filter(r => !r.phase1_complete && r.active_step).forEach(r => {
    stepCounts[r.active_step!] = (stepCounts[r.active_step!] || 0) + 1;
  });
  const dropOff = Object.entries(stepCounts).sort((a, b) => b[1] - a[1]);

  return (
    <div className="p-8 space-y-6 max-w-7xl">
      <div>
        <h1 className="text-3xl font-black flex items-center gap-3">
          <Rocket className="w-8 h-8 text-indigo-600" /> Analytics de Onboarding
        </h1>
        <p className="text-slate-500 text-sm">Funil de ativação dos novos lojistas — meta: 80% concluindo Fase 1 em &lt;30 min</p>
      </div>

      {loading ? <p className="text-slate-400">Carregando…</p> : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <KPI icon={<Users className="w-5 h-5 text-slate-500" />} label="Tenants em onboarding" value={total.toString()} />
            <KPI icon={<CheckCircle2 className="w-5 h-5 text-emerald-500" />} label="Concluíram Fase 1" value={`${Math.round((p1 / total) * 100)}%`} sub={`${p1} de ${total}`} />
            <KPI icon={<Clock className="w-5 h-5 text-indigo-500" />} label="Tempo médio Fase 1" value={`${tempoMedio} min`} sub={`${sub30} fizeram em <30min`} />
            <KPI icon={<TrendingDown className="w-5 h-5 text-rose-500" />} label="Drop-off Fase 1" value={`${Math.round(((total - p1) / total) * 100)}%`} sub={`${total - p1} abandonaram`} />
          </div>

          <Card>
            <CardHeader><CardTitle>Funil de conversão</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <FunnelRow label="Cadastro" count={total} pct={100} />
              <FunnelRow label="Fase 1 — Essencial (primeira venda simulada)" count={p1} pct={(p1 / total) * 100} />
              <FunnelRow label="Fase 2 — Operacional" count={p2} pct={(p2 / total) * 100} />
              <FunnelRow label="Fase 3 — Expansão (WhatsApp, metas, fidelidade)" count={p3} pct={(p3 / total) * 100} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Onde abandonam (passo ativo dos tenants travados na Fase 1)</CardTitle></CardHeader>
            <CardContent>
              {dropOff.length === 0 ? <p className="text-sm text-slate-400">Sem drop-off registrado.</p> : (
                <div className="space-y-3">
                  {dropOff.map(([step, n]) => (
                    <div key={step} className="flex items-center gap-3">
                      <span className="text-sm font-medium w-48">{step}</span>
                      <Progress value={(n / total) * 100} className="flex-1" />
                      <span className="text-sm text-slate-500 w-12 text-right">{n}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

function KPI({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 text-sm text-slate-500 mb-1">{icon}{label}</div>
        <div className="text-3xl font-black">{value}</div>
        {sub && <div className="text-xs text-slate-400 mt-1">{sub}</div>}
      </CardContent>
    </Card>
  );
}

function FunnelRow({ label, count, pct }: { label: string; count: number; pct: number }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="font-medium">{label}</span>
        <span className="text-slate-500">{count} · {pct.toFixed(1)}%</span>
      </div>
      <Progress value={pct} />
    </div>
  );
}

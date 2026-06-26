/**
 * VENDY360-DOC — NPS — Painel
 * Arquivo: src/routes/app/nps.tsx
 *
 * Resultados de NPS: score, distribuição (promotores/neutros/detratores) e comentários.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Smile, Meh, Frown, MessageSquare, TrendingUp, Star, Settings as Cog } from "lucide-react";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/app/nps")({ component: NpsPage });

function NpsPage() {
  const { tenantId } = useTenant();
  const [respostas, setRespostas] = useState<any[]>([]);
  const [periodo, setPeriodo] = useState<30 | 90 | 365>(30);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!tenantId) return;
    setLoading(true);
    const desde = new Date(Date.now() - periodo * 86400000).toISOString();
    const { data } = await supabase
      .from("nps_respostas")
      .select("id, nota, comentario, sentimento, categoria, created_at, respondido_em, clientes:cliente_id(nome,whatsapp,score_rfv)")
      .eq("tenant_id", tenantId)
      .gte("created_at", desde)
      .not("nota", "is", null)
      .order("created_at", { ascending: false })
      .limit(500);
    setRespostas(data || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [tenantId, periodo]);

  const stats = useMemo(() => {
    const promoters = respostas.filter(r => r.nota >= 9).length;
    const passives = respostas.filter(r => r.nota >= 7 && r.nota <= 8).length;
    const detractors = respostas.filter(r => r.nota <= 6).length;
    const total = respostas.length;
    const nps = total > 0 ? Math.round(((promoters - detractors) / total) * 100) : 0;
    return { promoters, passives, detractors, total, nps };
  }, [respostas]);

  const cor = stats.nps >= 70 ? "text-emerald-600" : stats.nps >= 50 ? "text-blue-600" : stats.nps >= 0 ? "text-amber-600" : "text-red-500";
  const classificacao = stats.nps >= 75 ? "Excelente" : stats.nps >= 50 ? "Muito bom" : stats.nps >= 0 ? "Razoável" : "Crítico";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-2"><MessageSquare className="w-7 h-7 text-blue-600" /> NPS</h1>
          <p className="text-slate-500 font-bold text-sm mt-1">Satisfação dos clientes nos últimos {periodo} dias</p>
        </div>
        <div className="flex gap-2">
          {[30, 90, 365].map(p => (
            <Button key={p} variant={periodo === p ? "default" : "outline"} size="sm" onClick={() => setPeriodo(p as any)}>{p}d</Button>
          ))}
          <Button asChild variant="outline" size="sm"><Link to="/app/nps/templates"><Cog className="w-4 h-4 mr-2" />Templates</Link></Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="md:col-span-2"><CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Score NPS</p>
              <p className={`text-6xl font-black mt-2 ${cor}`}>{stats.nps}</p>
              <p className="text-sm font-bold text-slate-500 mt-1">{classificacao} • {stats.total} respostas</p>
            </div>
            <TrendingUp className={`w-16 h-16 ${cor} opacity-20`} />
          </div>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <div className="flex items-center gap-2 mb-2"><Smile className="w-4 h-4 text-emerald-500" /><span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Promotores</span></div>
          <p className="text-3xl font-black text-emerald-600">{stats.promoters}</p>
          <p className="text-xs text-slate-500 font-bold mt-1">{stats.total > 0 ? Math.round(stats.promoters / stats.total * 100) : 0}%</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <div className="flex items-center gap-2 mb-2"><Frown className="w-4 h-4 text-red-500" /><span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Detratores</span></div>
          <p className="text-3xl font-black text-red-500">{stats.detractors}</p>
          <p className="text-xs text-slate-500 font-bold mt-1">{stats.total > 0 ? Math.round(stats.detractors / stats.total * 100) : 0}%</p>
        </CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg font-black">Distribuição</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {[
            { label: "Promotores (9-10)", v: stats.promoters, icon: Smile, color: "bg-emerald-500", text: "text-emerald-600" },
            { label: "Neutros (7-8)", v: stats.passives, icon: Meh, color: "bg-amber-500", text: "text-amber-600" },
            { label: "Detratores (0-6)", v: stats.detractors, icon: Frown, color: "bg-red-500", text: "text-red-500" },
          ].map(r => {
            const pct = stats.total > 0 ? (r.v / stats.total) * 100 : 0;
            const Icon = r.icon;
            return (
              <div key={r.label}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-black flex items-center gap-2"><Icon className={`w-4 h-4 ${r.text}`} /> {r.label}</span>
                  <span className="text-sm font-black">{r.v} ({pct.toFixed(0)}%)</span>
                </div>
                <Progress value={pct} className="h-2" />
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-lg font-black">Últimas respostas</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Data</TableHead><TableHead>Cliente</TableHead><TableHead>Score RFV</TableHead>
              <TableHead>Nota</TableHead><TableHead>Categoria</TableHead><TableHead>Comentário</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loading && <TableRow><TableCell colSpan={6} className="text-center py-8">Carregando...</TableCell></TableRow>}
              {!loading && respostas.length === 0 && <TableRow><TableCell colSpan={6} className="text-center py-8 text-slate-400">Nenhuma resposta no período</TableCell></TableRow>}
              {respostas.slice(0, 50).map(r => {
                const isPromo = r.nota >= 9;
                const isDetr = r.nota <= 6;
                return (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs">{new Date(r.created_at).toLocaleDateString("pt-BR")}</TableCell>
                    <TableCell className="font-black">{r.clientes?.nome || "—"}</TableCell>
                    <TableCell className="text-xs">{r.clientes?.score_rfv ?? "—"}</TableCell>
                    <TableCell>
                      <Badge className={isPromo ? "bg-emerald-100 text-emerald-700" : isDetr ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}>
                        <Star className="w-3 h-3 mr-1" />{r.nota}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs">{r.categoria || r.sentimento || "—"}</TableCell>
                    <TableCell className="text-xs text-slate-600 max-w-md truncate">{r.comentario || "—"}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

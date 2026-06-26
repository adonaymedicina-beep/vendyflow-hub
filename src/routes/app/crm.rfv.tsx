/**
 * VENDY360-DOC — Análise RFV
 * Arquivo: src/routes/app/crm.rfv.tsx
 *
 * Segmentação RFV (Recência, Frequência, Valor) dos clientes.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { TrendingUp, RefreshCw, Calendar, Sparkles, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/crm/rfv")({ component: RfvPage });

const fmt = (c: number) => `R$ ${((c || 0) / 100).toFixed(2).replace(".", ",")}`;
const corScore = (s: number) => s >= 75 ? "text-emerald-600" : s >= 50 ? "text-blue-600" : s >= 25 ? "text-amber-600" : "text-red-500";
const segmento = (s: number) => s >= 75 ? "Campeão" : s >= 50 ? "Leal" : s >= 25 ? "Potencial" : "Em risco";

function RfvPage() {
  const { tenantId } = useTenant();
  const [clientes, setClientes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [filtro, setFiltro] = useState<string>("all");

  const load = async () => {
    if (!tenantId) return;
    const { data } = await supabase
      .from("clientes")
      .select("id,nome,whatsapp,score_rfv,recencia_score,frequencia_score,valor_score,proxima_compra_prevista,probabilidade_recompra,total_compras,vendas_count,ultima_compra,rfv_atualizado_em")
      .eq("tenant_id", tenantId)
      .order("score_rfv", { ascending: false })
      .limit(200);
    setClientes(data || []);
  };

  useEffect(() => { load(); }, [tenantId]);

  const recalcular = async () => {
    if (!tenantId) return;
    setLoading(true);
    const { error } = await supabase.rpc("recalc_rfv_tenant", { _tenant_id: tenantId });
    setLoading(false);
    if (error) toast.error(error.message);
    else { toast.success("Score RFV recalculado!"); load(); }
  };

  const filtrados = filtro === "all" ? clientes : clientes.filter(c => {
    if (filtro === "campeao") return c.score_rfv >= 75;
    if (filtro === "leal") return c.score_rfv >= 50 && c.score_rfv < 75;
    if (filtro === "potencial") return c.score_rfv >= 25 && c.score_rfv < 50;
    if (filtro === "risco") return c.score_rfv < 25;
    if (filtro === "recompra") {
      if (!c.proxima_compra_prevista) return false;
      const dias = Math.floor((new Date(c.proxima_compra_prevista).getTime() - Date.now()) / 86400000);
      return dias >= -7 && dias <= 7;
    }
    return true;
  });

  const stats = {
    campeao: clientes.filter(c => c.score_rfv >= 75).length,
    leal: clientes.filter(c => c.score_rfv >= 50 && c.score_rfv < 75).length,
    potencial: clientes.filter(c => c.score_rfv >= 25 && c.score_rfv < 50).length,
    risco: clientes.filter(c => c.score_rfv < 25).length,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600"><Sparkles className="w-6 h-6" /></div>
          <div>
            <h1 className="text-3xl font-black">Score RFV + Previsões</h1>
            <p className="text-slate-500 font-bold text-sm">Recência, Frequência, Valor (0-100) e previsão de recompra</p>
          </div>
        </div>
        <Button onClick={recalcular} disabled={loading} className="gap-2">
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} /> Recalcular todos
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { l: "Campeões (75+)", v: stats.campeao, c: "emerald", k: "campeao" },
          { l: "Leais (50-74)", v: stats.leal, c: "blue", k: "leal" },
          { l: "Potenciais (25-49)", v: stats.potencial, c: "amber", k: "potencial" },
          { l: "Em risco (<25)", v: stats.risco, c: "red", k: "risco" },
        ].map(s => (
          <Card key={s.k} className={`cursor-pointer transition ${filtro === s.k ? "ring-2 ring-purple-500" : ""}`} onClick={() => setFiltro(filtro === s.k ? "all" : s.k)}>
            <CardContent className="p-6">
              <p className={`text-xs font-black uppercase text-${s.c}-600`}>{s.l}</p>
              <p className="text-3xl font-black mt-1">{s.v}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row justify-between items-center">
          <div>
            <CardTitle>Ranking RFV</CardTitle>
            <CardDescription>Clientes ordenados por score</CardDescription>
          </div>
          <Button size="sm" variant={filtro === "recompra" ? "default" : "outline"} onClick={() => setFiltro(filtro === "recompra" ? "all" : "recompra")} className="gap-2">
            <Calendar className="w-3.5 h-3.5" /> Recompra prevista ±7 dias
          </Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Cliente</TableHead><TableHead>Score</TableHead><TableHead>R</TableHead><TableHead>F</TableHead><TableHead>V</TableHead>
              <TableHead>Segmento</TableHead><TableHead>Próxima compra</TableHead><TableHead>% recompra</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filtrados.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8 text-slate-400">Nenhum cliente. Clique em "Recalcular" para gerar scores.</TableCell></TableRow>}
              {filtrados.map(c => {
                const dias = c.proxima_compra_prevista ? Math.floor((new Date(c.proxima_compra_prevista).getTime() - Date.now()) / 86400000) : null;
                return <TableRow key={c.id}>
                  <TableCell><div className="font-bold">{c.nome}</div><div className="text-xs text-slate-400">{c.vendas_count || 0} compras · {fmt(c.total_compras)}</div></TableCell>
                  <TableCell><span className={`text-2xl font-black ${corScore(c.score_rfv)}`}>{c.score_rfv || 0}</span></TableCell>
                  <TableCell className="w-20"><Progress value={c.recencia_score || 0} className="h-1.5" /></TableCell>
                  <TableCell className="w-20"><Progress value={c.frequencia_score || 0} className="h-1.5" /></TableCell>
                  <TableCell className="w-20"><Progress value={c.valor_score || 0} className="h-1.5" /></TableCell>
                  <TableCell><Badge variant="secondary">{segmento(c.score_rfv || 0)}</Badge></TableCell>
                  <TableCell className="text-xs">
                    {c.proxima_compra_prevista ? <>
                      {new Date(c.proxima_compra_prevista).toLocaleDateString("pt-BR")}
                      {dias !== null && dias < 0 && <Badge variant="destructive" className="ml-1 text-[9px]">atrasado {Math.abs(dias)}d</Badge>}
                    </> : "—"}
                  </TableCell>
                  <TableCell className="font-bold">{c.probabilidade_recompra ? `${c.probabilidade_recompra}%` : "—"}</TableCell>
                </TableRow>;
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

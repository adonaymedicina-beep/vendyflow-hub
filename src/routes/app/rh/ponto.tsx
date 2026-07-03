/**
 * VENDY360-DOC — Controle de Ponto
 * Arquivo: src/routes/app/rh/ponto.tsx
 *
 * Bipagem manual de entrada/saída por funcionário e cálculo de horas do dia.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Clock, Fingerprint, Search, Calendar as CalIcon } from "lucide-react";
import { IconDeviceDesktop } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

export const Route = createFileRoute("/app/rh/ponto")({ component: PontoPage });

function fmtTime(t?: string | null) {
  if (!t) return "—";
  return t.substring(0, 5);
}

function totalHoras(r: any): string {
  const slots = [["entrada1","saida1"],["entrada2","saida2"],["entrada3","saida3"]];
  let mins = 0;
  for (const [e, s] of slots) {
    if (r[e] && r[s]) {
      const [eh, em] = r[e].split(":").map(Number);
      const [sh, sm] = r[s].split(":").map(Number);
      mins += (sh * 60 + sm) - (eh * 60 + em);
    }
  }
  if (mins <= 0) return "—";
  return `${Math.floor(mins/60)}h${String(mins%60).padStart(2,"0")}`;
}

function PontoPage() {
  const { tenantId } = useTenant();
  const [funcs, setFuncs] = useState<any[]>([]);
  const [registros, setRegistros] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [data, setData] = useState(new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState<string | null>(null);

  const load = async () => {
    if (!tenantId) return;
    const [{ data: fs }, { data: rs }] = await Promise.all([
      supabase.from("funcionarios").select("id,nome,cargo,foto_url").eq("tenant_id", tenantId).eq("status","ativo").order("nome"),
      supabase.from("registros_ponto").select("*").eq("tenant_id", tenantId).eq("data", data),
    ]);
    setFuncs(fs || []); setRegistros(rs || []);
  };

  useEffect(() => { load(); }, [tenantId, data]);

  const bater = async (funcionario_id: string) => {
    if (!tenantId) return;
    setLoading(funcionario_id);
    const { data: loja } = await supabase.from("lojas").select("id").eq("tenant_id", tenantId).eq("is_principal", true).maybeSingle();
    const { data, error } = await supabase.rpc("bater_ponto" as any, {
      _tenant_id: tenantId, _funcionario_id: funcionario_id, _loja_id: loja?.id ?? null,
    });
    setLoading(null);
    if (error) { toast.error(error.message); return; }
    if ((data as any)?.erro) { toast.error((data as any).erro); return; }
    toast.success(`Ponto: ${(data as any).slot} às ${String((data as any).hora).substring(0,5)}`);
    load();
  };

  const filtered = funcs.filter(f => !search || f.nome.toLowerCase().includes(search.toLowerCase()));
  const regByFunc: Record<string, any> = {};
  registros.forEach(r => { regByFunc[r.funcionario_id] = r; });

  const presentes = registros.filter(r => r.entrada1 && !r.saida2 && !r.saida1).length;
  const finalizados = registros.filter(r => r.saida2 || r.saida3).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-2"><Clock className="w-7 h-7 text-blue-600" /> Controle de Ponto</h1>
          <p className="text-slate-500 font-bold text-sm mt-1">Bipagem manual de entrada e saída</p>
        </div>
        <div className="flex items-center gap-2">
          <CalIcon className="w-4 h-4 text-slate-400" />
          <Input type="date" value={data} onChange={e => setData(e.target.value)} className="w-40" />
          <Button asChild variant="outline">
            <Link to="/app/rh/ponto/terminal"><IconDeviceDesktop className="w-4 h-4 mr-2" /> Abrir terminal</Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><CardContent className="p-5"><p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Funcionários ativos</p><p className="text-3xl font-black mt-1">{funcs.length}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Presentes agora</p><p className="text-3xl font-black mt-1 text-emerald-600">{presentes}</p></CardContent></Card>
        <Card><CardContent className="p-5"><p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Jornada concluída</p><p className="text-3xl font-black mt-1 text-blue-600">{finalizados}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-lg font-black">Registros do dia</CardTitle>
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input placeholder="Buscar funcionário..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow>
              <TableHead>Funcionário</TableHead><TableHead>Cargo</TableHead>
              <TableHead>Entrada 1</TableHead><TableHead>Saída 1</TableHead>
              <TableHead>Entrada 2</TableHead><TableHead>Saída 2</TableHead>
              <TableHead>Total</TableHead><TableHead></TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {filtered.length === 0 && <TableRow><TableCell colSpan={8} className="text-center py-8 text-slate-400">Nenhum funcionário</TableCell></TableRow>}
              {filtered.map(f => {
                const r = regByFunc[f.id] || {};
                const completo = !!r.saida2 || !!r.saida3;
                const ativo = !!r.entrada1 && !completo;
                return (
                  <TableRow key={f.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-black text-xs">{f.nome[0]}</div>
                        <span className="font-black">{f.nome}</span>
                        {ativo && <Badge className="bg-emerald-100 text-emerald-700 text-[9px]">Em jornada</Badge>}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{f.cargo || "—"}</TableCell>
                    <TableCell className="font-mono">{fmtTime(r.entrada1)}</TableCell>
                    <TableCell className="font-mono">{fmtTime(r.saida1)}</TableCell>
                    <TableCell className="font-mono">{fmtTime(r.entrada2)}</TableCell>
                    <TableCell className="font-mono">{fmtTime(r.saida2)}</TableCell>
                    <TableCell className="font-black">{totalHoras(r)}</TableCell>
                    <TableCell>
                      <Button size="sm" disabled={loading === f.id || data !== new Date().toISOString().slice(0,10)} onClick={() => bater(f.id)}>
                        <Fingerprint className="w-3 h-3 mr-1" /> Bater ponto
                      </Button>
                    </TableCell>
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

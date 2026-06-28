/**
 * VENDY360-DOC — Programa de Indicações
 * Arquivo: src/routes/app/indicacoes.tsx
 *
 * Member-get-member com link único, ranking e recompensas.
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
import { IconGift, IconCopy, IconShare, IconUsers, IconCircleCheck, IconClock, IconTrendingUp } from "@tabler/icons-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/indicacoes")({ component: IndicacoesPage });

function gerarCode(): string {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function IndicacoesPage() {
  const { tenantId } = useTenant();
  const [config, setConfig] = useState<any>(null);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!tenantId) return;
    setLoading(true);
    let { data: cfg } = await supabase.from("referral_configs").select("*").eq("tenant_id", tenantId).maybeSingle();
    if (!cfg) {
      const { data: novo } = await supabase.from("referral_configs").insert({ tenant_id: tenantId, code: gerarCode() }).select().single();
      cfg = novo;
    }
    setConfig(cfg);
    const { data: refs } = await supabase
      .from("referrals")
      .select("*")
      .eq("referrer_tenant_id", tenantId)
      .order("created_at", { ascending: false });
    setReferrals(refs || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, [tenantId]);

  const link = config ? `https://vendy360.com.br/checkout?ref=${config.code}` : "";

  const copiar = (txt: string, label = "Copiado!") => {
    navigator.clipboard.writeText(txt);
    toast.success(label);
  };

  const compartilhar = () => {
    const msg = `Conhece o Vendy360? Use meu código *${config?.code}* e ganhe desconto: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const convertidos = referrals.filter(r => r.status === "converted" || r.converted_at).length;
  const recompensados = referrals.filter(r => r.rewarded_at).length;
  const mesesGanhos = referrals.filter(r => r.rewarded_at).reduce((s, r) => s + (r.reward_months || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight flex items-center gap-2"><IconGift className="text-fuchsia-600" size={28} /> Programa de Indicações</h1>
        <p className="text-slate-500 font-semibold text-sm mt-1">Indique o Vendy360 e ganhe meses grátis</p>
      </div>

      <Card className="bg-gradient-to-br from-fuchsia-600 via-purple-600 to-blue-600 text-white border-none overflow-hidden relative">
        <CardContent className="p-8">
          <div className="absolute top-0 right-0 opacity-10"><IconGift size={160} /></div>
          <p className="text-xs font-semibold uppercase tracking-widest opacity-80">Seu código de indicação</p>
          <p className="text-5xl font-semibold mt-2 tracking-tight">{config?.code || "..."}</p>
          <div className="flex flex-col md:flex-row gap-2 mt-6">
            <Input value={link} readOnly className="bg-white/10 border-white/20 text-white placeholder:text-white/50 font-mono text-xs" />
            <Button variant="secondary" onClick={() => copiar(link, "Link copiado!")}><IconCopy className="mr-2" size={16} />Copiar link</Button>
            <Button className="bg-emerald-500 hover:bg-emerald-600" onClick={compartilhar}><IconShare className="mr-2" size={16} />WhatsApp</Button>
          </div>
          <p className="text-xs font-semibold opacity-80 mt-4">Cada amigo que assinar te dá 1 mês grátis. Sem limite!</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card><CardContent className="p-5">
          <div className="flex items-center gap-2 mb-2"><IconUsers className="text-blue-500" size={16} /><span className="text-xs font-semibold uppercase tracking-widest text-slate-400">Indicados</span></div>
          <p className="text-3xl font-semibold">{referrals.length}</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <div className="flex items-center gap-2 mb-2"><IconCircleCheck className="text-emerald-500" size={16} /><span className="text-xs font-semibold uppercase tracking-widest text-slate-400">Convertidos</span></div>
          <p className="text-3xl font-semibold text-emerald-600">{convertidos}</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <div className="flex items-center gap-2 mb-2"><IconGift className="text-fuchsia-500" size={16} /><span className="text-xs font-semibold uppercase tracking-widest text-slate-400">Recompensados</span></div>
          <p className="text-3xl font-semibold text-fuchsia-600">{recompensados}</p>
        </CardContent></Card>
        <Card><CardContent className="p-5">
          <div className="flex items-center gap-2 mb-2"><IconTrendingUp className="text-amber-500" size={16} /><span className="text-xs font-semibold uppercase tracking-widest text-slate-400">Meses ganhos</span></div>
          <p className="text-3xl font-semibold text-amber-600">{mesesGanhos}</p>
        </CardContent></Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-lg font-semibold">Histórico de indicações</CardTitle></CardHeader>
        <CardContent>
          <IconTable>
            <TableHeader><TableRow>
              <TableHead>Data</TableHead><TableHead>Status</TableHead><TableHead>Convertido em</TableHead><TableHead>Recompensa</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {loading && <TableRow><TableCell colSpan={4} className="text-center py-8">Carregando...</TableCell></TableRow>}
              {!loading && referrals.length === 0 && <TableRow><TableCell colSpan={4} className="text-center py-12 text-slate-400 font-semibold">Compartilhe seu código e seus indicados aparecerão aqui</TableCell></TableRow>}
              {referrals.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="text-xs">{new Date(r.created_at).toLocaleDateString("pt-BR")}</TableCell>
                  <TableCell>
                    {r.status === "converted" || r.converted_at
                      ? <Badge className="bg-emerald-100 text-emerald-700"><IconCircleCheck className="mr-1" size={12} />Convertido</Badge>
                      : <Badge className="bg-amber-100 text-amber-700"><IconClock className="mr-1" size={12} />Pendente</Badge>}
                  </TableCell>
                  <TableCell className="text-xs">{r.converted_at ? new Date(r.converted_at).toLocaleDateString("pt-BR") : "—"}</TableCell>
                  <TableCell>{r.rewarded_at ? <Badge className="bg-fuchsia-100 text-fuchsia-700"><IconGift className="mr-1" size={12} />{r.reward_months || 1} mês grátis</Badge> : <span className="text-xs text-slate-400">—</span>}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </IconTable>
        </CardContent>
      </Card>
    </div>
  );
}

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Gift, Copy, Share2, Users, CheckCircle2, Clock, TrendingUp } from "lucide-react";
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
    let { data: cfg } = await supabase
      .from("referral_configs")
      .select("*")
      .eq("tenant_id", tenantId)
      .maybeSingle();
    if (!cfg) {
      const { data: novo } = await supabase
        .from("referral_configs")
        .insert({ tenant_id: tenantId, code: gerarCode() })
        .select()
        .single();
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

  useEffect(() => {
    load();
  }, [tenantId]);

  const link = config ? `https://vendy360.com.br/checkout?ref=${config.code}` : "";

  const copiar = (txt: string, label = "Copiado!") => {
    navigator.clipboard.writeText(txt);
    toast.success(label);
  };

  const compartilhar = () => {
    const msg = `Conhece o Vendy360? Use meu código *${config?.code}* e ganhe desconto: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const convertidos = referrals.filter((r) => r.status === "converted" || r.converted_at).length;
  const recompensados = referrals.filter((r) => r.rewarded_at).length;
  const mesesGanhos = referrals
    .filter((r) => r.rewarded_at)
    .reduce((s, r) => s + (r.reward_months || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
          <Gift className="w-7 h-7 text-fuchsia-600" /> Programa de Indicações
        </h1>
      </div>

      <Card className="bg-gradient-to-br from-fuchsia-600 via-purple-600 to-blue-600 text-white border-none overflow-hidden relative">
        <CardContent className="p-8">
          <div className="absolute top-0 right-0 opacity-10">
            <Gift className="w-40 h-40" />
          </div>
          <p className="text-[10px] font-black uppercase tracking-widest opacity-80">
            Seu código de indicação
          </p>
          <p className="text-5xl font-black mt-2 tracking-tight">{config?.code || "..."}</p>
          <div className="flex flex-col md:flex-row gap-2 mt-6">
            <Input
              value={link}
              readOnly
              className="bg-white/10 border-white/20 text-white placeholder:text-white/50 font-mono text-xs"
            />
            <Button variant="secondary" onClick={() => copiar(link, "Link copiado!")}>
              <Copy className="w-4 h-4 mr-2" />
              Copiar link
            </Button>
            <Button className="bg-emerald-500 hover:bg-emerald-600" onClick={compartilhar}>
              <Share2 className="w-4 h-4 mr-2" />
              WhatsApp
            </Button>
          </div>
          <p className="text-xs font-bold opacity-80 mt-4">
            Cada amigo que assinar te dá 1 mês grátis. Sem limite!
          </p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <Users className="w-4 h-4 text-blue-500" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Indicados
              </span>
            </div>
            <p className="text-3xl font-black">{referrals.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Convertidos
              </span>
            </div>
            <p className="text-3xl font-black text-emerald-600">{convertidos}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <Gift className="w-4 h-4 text-fuchsia-500" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Recompensados
              </span>
            </div>
            <p className="text-3xl font-black text-fuchsia-600">{recompensados}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-amber-500" />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Meses ganhos
              </span>
            </div>
            <p className="text-3xl font-black text-amber-600">{mesesGanhos}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-black">Histórico de indicações</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Convertido em</TableHead>
                <TableHead>Recompensa</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8">
                    Carregando...
                  </TableCell>
                </TableRow>
              )}
              {!loading && referrals.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-12 text-slate-400 font-bold">
                    Compartilhe seu código e seus indicados aparecerão aqui
                  </TableCell>
                </TableRow>
              )}
              {referrals.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-xs">
                    {new Date(r.created_at).toLocaleDateString("pt-BR")}
                  </TableCell>
                  <TableCell>
                    {r.status === "converted" || r.converted_at ? (
                      <Badge className="bg-emerald-100 text-emerald-700">
                        <CheckCircle2 className="w-3 h-3 mr-1" />
                        Convertido
                      </Badge>
                    ) : (
                      <Badge className="bg-amber-100 text-amber-700">
                        <Clock className="w-3 h-3 mr-1" />
                        Pendente
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">
                    {r.converted_at ? new Date(r.converted_at).toLocaleDateString("pt-BR") : "—"}
                  </TableCell>
                  <TableCell>
                    {r.rewarded_at ? (
                      <Badge className="bg-fuchsia-100 text-fuchsia-700">
                        <Gift className="w-3 h-3 mr-1" />
                        {r.reward_months || 1} mês grátis
                      </Badge>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

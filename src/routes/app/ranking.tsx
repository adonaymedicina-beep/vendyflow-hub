/**
 * VENDY360 — Ranking e bônus de vendedoras
 */
import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { formatBRL } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/app/ranking")({ component: RankingPage });

type Linha = {
  vendedor_id: string;
  nome: string;
  vendas: number;
  itens: number;
  faturamento: number;
  ticket_medio: number;
  itens_por_venda: number;
  meta_centavos: number | null;
  pct_meta: number | null;
};
type Regra = {
  id: string;
  nome: string;
  periodo: string;
  metrica: string;
  limite: number;
  bonus_centavos: number;
  ativo: boolean;
};
type Apurado = {
  id: string;
  vendedor_id: string;
  bonus_centavos: number;
  status: string;
  periodo_inicio: string;
  periodo_fim: string;
  bonus_regras: { nome: string } | null;
};

const fmtISO = (d: Date) => d.toISOString().slice(0, 10);
const METRICA: Record<string, string> = {
  faturamento: "Faturamento (R$)",
  itens: "Itens vendidos",
  ticket_medio: "Ticket médio (R$)",
  pct_meta: "% da meta",
};

function periodo(p: string): [string, string] {
  const hoje = new Date();
  if (p === "dia") return [fmtISO(hoje), fmtISO(hoje)];
  if (p === "semana") {
    const d = new Date(hoje);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return [fmtISO(d), fmtISO(hoje)];
  }
  return [fmtISO(new Date(hoje.getFullYear(), hoje.getMonth(), 1)), fmtISO(hoje)];
}

function RankingPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [per, setPer] = useState("mes");
  const [de, ate] = useMemo(() => periodo(per), [per]);
  const [nome, setNome] = useState("");
  const [periodoR, setPeriodoR] = useState("mes");
  const [metrica, setMetrica] = useState("faturamento");
  const [limite, setLimite] = useState("");
  const [valor, setValor] = useState("");

  const rank = useQuery({
    queryKey: ["ranking", tenantId, de, ate],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("ranking_vendedoras", {
        _tenant: tenantId!,
        _de: de,
        _ate: ate,
      });
      if (error) throw error;
      return (data ?? []) as unknown as Linha[];
    },
  });
  const regras = useQuery({
    queryKey: ["bonus-regras", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bonus_regras")
        .select("*")
        .eq("tenant_id", tenantId!)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as Regra[];
    },
  });
  const apurados = useQuery({
    queryKey: ["bonus-apurados", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("bonus_apurados")
        .select(
          "id, vendedor_id, bonus_centavos, status, periodo_inicio, periodo_fim, bonus_regras(nome)",
        )
        .eq("tenant_id", tenantId!)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as unknown as Apurado[];
    },
  });
  const nomes = useMemo(
    () => new Map((rank.data ?? []).map((r) => [r.vendedor_id, r.nome])),
    [rank.data],
  );

  async function criarRegra() {
    if (!tenantId || !nome.trim() || !limite || !valor)
      return toast.error("Preencha todos os campos");
    const centavosMetrica = metrica === "faturamento" || metrica === "ticket_medio";
    const { error } = await supabase.from("bonus_regras").insert({
      tenant_id: tenantId,
      nome: nome.trim(),
      periodo: periodoR,
      metrica,
      limite: centavosMetrica
        ? Math.round(Number(limite.replace(",", ".")) * 100)
        : Number(limite.replace(",", ".")),
      bonus_centavos: Math.round(Number(valor.replace(",", ".")) * 100),
    });
    if (error) return toast.error("Não foi possível criar a regra");
    setNome("");
    setLimite("");
    setValor("");
    qc.invalidateQueries({ queryKey: ["bonus-regras"] });
  }
  async function alternar(r: Regra) {
    await supabase.from("bonus_regras").update({ ativo: !r.ativo }).eq("id", r.id);
    qc.invalidateQueries({ queryKey: ["bonus-regras"] });
  }
  async function pagar(id: string) {
    const { error } = await supabase.rpc("pagar_bonus", { _id: id });
    if (error) return toast.error("Não foi possível registrar o pagamento");
    toast.success("Bônus lançado nas despesas");
    qc.invalidateQueries({ queryKey: ["bonus-apurados"] });
  }

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold">Ranking e bônus</h1>
          <p className="text-sm text-muted-foreground">
            Quem está vendendo mais e quanto cada meta bateu rende de bônus.
          </p>
        </div>
        <Select value={per} onValueChange={setPer}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="dia">Hoje</SelectItem>
            <SelectItem value="semana">Esta semana</SelectItem>
            <SelectItem value="mes">Este mês</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        {(rank.data ?? []).map((r, i) => (
          <Card key={r.vendedor_id}>
            <CardContent className="p-3 flex items-center gap-3 text-sm">
              <div className="text-xl font-semibold w-8 text-center">{i + 1}º</div>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{r.nome}</div>
                <div className="text-xs text-muted-foreground">
                  {r.vendas} vendas • {r.itens} itens • ticket {formatBRL(r.ticket_medio)} •{" "}
                  {r.itens_por_venda} itens/venda
                </div>
              </div>
              <div className="text-right">
                <div className="font-semibold">{formatBRL(r.faturamento)}</div>
                {r.pct_meta != null && (
                  <div className="text-xs text-muted-foreground">{r.pct_meta}% da meta</div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {rank.data?.length === 0 && (
          <p className="text-sm text-muted-foreground">Sem vendas no período.</p>
        )}
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Regras de bônus</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid md:grid-cols-5 gap-2">
            <Input
              placeholder="Nome (ex.: Meta do mês)"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
            />
            <Select value={periodoR} onValueChange={setPeriodoR}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="dia">Por dia</SelectItem>
                <SelectItem value="semana">Por semana</SelectItem>
                <SelectItem value="mes">Por mês</SelectItem>
              </SelectContent>
            </Select>
            <Select value={metrica} onValueChange={setMetrica}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(METRICA).map(([k, v]) => (
                  <SelectItem key={k} value={k}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              placeholder="Bateu a partir de"
              inputMode="decimal"
              value={limite}
              onChange={(e) => setLimite(e.target.value)}
            />
            <Input
              placeholder="Bônus R$"
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
            />
          </div>
          <Button onClick={criarRegra}>Adicionar regra</Button>
          {(regras.data ?? []).map((r) => (
            <div
              key={r.id}
              className="flex items-center justify-between text-sm border rounded p-2"
            >
              <span>
                {r.nome} — {METRICA[r.metrica]} ≥{" "}
                {r.metrica === "faturamento" || r.metrica === "ticket_medio"
                  ? formatBRL(r.limite)
                  : r.limite}{" "}
                ({r.periodo}) → {formatBRL(r.bonus_centavos)}
              </span>
              <Button size="sm" variant="outline" onClick={() => alternar(r)}>
                {r.ativo ? "Desativar" : "Ativar"}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Bônus apurados</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {(apurados.data ?? []).map((a) => (
            <div
              key={a.id}
              className="flex items-center justify-between text-sm border rounded p-2"
            >
              <span>
                {nomes.get(a.vendedor_id) ?? "Vendedora"} — {a.bonus_regras?.nome} (
                {new Date(a.periodo_inicio).toLocaleDateString("pt-BR")}) —{" "}
                {formatBRL(a.bonus_centavos)}
              </span>
              {a.status === "pendente" ? (
                <Button size="sm" onClick={() => pagar(a.id)}>
                  Marcar como pago
                </Button>
              ) : (
                <Badge variant="secondary">{a.status}</Badge>
              )}
            </div>
          ))}
          {apurados.data?.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Os bônus são calculados automaticamente toda madrugada.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * VENDY360 — Reservas ("separar para mim")
 */
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { formatBRL } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/app/reservas")({ component: ReservasPage });

type Reserva = {
  id: string;
  cliente_nome: string | null;
  cliente_telefone: string | null;
  quantidade: number;
  sinal_centavos: number;
  expira_em: string;
  status: string;
  observacao: string | null;
  produto_variantes: {
    tamanho: string | null;
    cor: string | null;
    produtos: { nome: string } | null;
  } | null;
};
type Variante = {
  id: string;
  produto_id: string;
  produto: string;
  tamanho: string | null;
  cor: string | null;
  disponivel: number;
};

function ReservasPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [sel, setSel] = useState<Variante | null>(null);
  const [nome, setNome] = useState("");
  const [tel, setTel] = useState("");
  const [horas, setHoras] = useState("48");
  const [sinal, setSinal] = useState("");

  const lista = useQuery({
    queryKey: ["reservas", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reservas_pecas")
        .select(
          "id, cliente_nome, cliente_telefone, quantidade, sinal_centavos, expira_em, status, observacao, produto_variantes(tamanho, cor, produtos(nome))",
        )
        .eq("tenant_id", tenantId!)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as unknown as Reserva[];
    },
  });

  const achados = useQuery({
    queryKey: ["reservas-busca", tenantId, busca],
    enabled: !!tenantId && busca.trim().length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select("id, nome, produto_variantes(id, tamanho, cor, estoque)")
        .eq("tenant_id", tenantId!)
        .ilike("nome", `%${busca.trim()}%`)
        .limit(8);
      if (error) throw error;
      const out: Variante[] = [];
      for (const p of data ?? [])
        for (const v of (
          p as {
            produto_variantes: {
              id: string;
              tamanho: string | null;
              cor: string | null;
              estoque: number;
            }[];
          }
        ).produto_variantes ?? []) {
          out.push({
            id: v.id,
            produto_id: p.id,
            produto: p.nome,
            tamanho: v.tamanho,
            cor: v.cor,
            disponivel: v.estoque,
          });
        }
      return out;
    },
  });

  async function reservar() {
    if (!sel || !tenantId) return;
    if (!nome.trim()) return toast.error("Informe o nome da cliente");
    const { error } = await supabase.rpc("reservar_peca", {
      _tenant: tenantId,
      _loja: null as unknown as string,
      _variante: sel.id,
      _cliente: null as unknown as string,
      _nome: nome.trim(),
      _tel: tel.trim(),
      _qtd: 1,
      _sinal: Math.round(Number(sinal.replace(",", ".") || 0) * 100),
      _horas: Number(horas) || 48,
      _obs: null as unknown as string,
    });
    if (error)
      return toast.error(
        error.message.includes("estoque")
          ? "Sem estoque disponível para reservar"
          : "Não foi possível reservar",
      );
    toast.success("Peça separada");
    setSel(null);
    setNome("");
    setTel("");
    setSinal("");
    setBusca("");
    qc.invalidateQueries({ queryKey: ["reservas"] });
  }

  async function cancelar(id: string) {
    const { error } = await supabase.rpc("cancelar_reserva", { _id: id });
    if (error) return toast.error("Não foi possível cancelar");
    toast.success("Reserva cancelada");
    qc.invalidateQueries({ queryKey: ["reservas"] });
  }

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold">Reservas</h1>
        <p className="text-sm text-muted-foreground">
          Separe a peça para a cliente por um tempo. A reserva expira sozinha e a cliente é avisada.
        </p>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <Label>Buscar peça</Label>
          <Input
            placeholder="Nome do produto"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setSel(null);
            }}
          />
          {!sel &&
            (achados.data ?? []).map((v) => (
              <button
                key={v.id}
                onClick={() => setSel(v)}
                className="w-full text-left text-sm border rounded p-2 hover:bg-muted/50"
              >
                {v.produto} — {[v.tamanho, v.cor].filter(Boolean).join(" / ") || "único"}{" "}
                <span className="text-muted-foreground">({v.disponivel} em estoque)</span>
              </button>
            ))}
          {sel && (
            <div className="space-y-3">
              <div className="text-sm font-medium">
                {sel.produto} — {[sel.tamanho, sel.cor].filter(Boolean).join(" / ") || "único"}
              </div>
              <div className="grid md:grid-cols-4 gap-2">
                <Input
                  placeholder="Nome da cliente"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                />
                <Input
                  placeholder="WhatsApp"
                  value={tel}
                  onChange={(e) => setTel(e.target.value)}
                />
                <Input
                  placeholder="Horas (48)"
                  inputMode="numeric"
                  value={horas}
                  onChange={(e) => setHoras(e.target.value)}
                />
                <Input
                  placeholder="Sinal R$ (opcional)"
                  inputMode="decimal"
                  value={sinal}
                  onChange={(e) => setSinal(e.target.value)}
                />
              </div>
              <Button onClick={reservar}>Separar para ela</Button>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="space-y-2">
        {(lista.data ?? []).map((r) => (
          <Card key={r.id}>
            <CardContent className="p-3 flex items-center justify-between gap-3 text-sm">
              <div className="min-w-0">
                <div className="font-medium truncate">
                  {r.produto_variantes?.produtos?.nome ?? "Produto"}{" "}
                  {[r.produto_variantes?.tamanho, r.produto_variantes?.cor]
                    .filter(Boolean)
                    .join(" / ")}
                </div>
                <div className="text-xs text-muted-foreground">
                  {r.cliente_nome} {r.cliente_telefone && `• ${r.cliente_telefone}`} • até{" "}
                  {new Date(r.expira_em).toLocaleString("pt-BR")}
                  {r.sinal_centavos > 0 && ` • sinal ${formatBRL(r.sinal_centavos)}`}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant={r.status === "ativa" ? "default" : "secondary"}>{r.status}</Badge>
                {r.status === "ativa" && (
                  <Button size="sm" variant="outline" onClick={() => cancelar(r.id)}>
                    Cancelar
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {lista.data?.length === 0 && (
          <p className="text-sm text-muted-foreground">Nenhuma reserva ainda.</p>
        )}
      </div>
    </div>
  );
}

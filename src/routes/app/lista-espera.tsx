/**
 * VENDY360 — Lista de espera ("avise-me")
 */
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/app/lista-espera")({ component: ListaEsperaPage });

type Item = {
  id: string;
  cliente_nome: string | null;
  telefone: string | null;
  tamanho: string | null;
  cor: string | null;
  status: string;
  created_at: string;
  produtos: { nome: string } | null;
};
type Prod = { id: string; nome: string };

function ListaEsperaPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [prod, setProd] = useState<Prod | null>(null);
  const [nome, setNome] = useState("");
  const [tel, setTel] = useState("");
  const [tam, setTam] = useState("");
  const [cor, setCor] = useState("");

  const lista = useQuery({
    queryKey: ["lista-espera", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lista_espera")
        .select("id, cliente_nome, telefone, tamanho, cor, status, created_at, produtos(nome)")
        .eq("tenant_id", tenantId!)
        .order("created_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as unknown as Item[];
    },
  });
  const achados = useQuery({
    queryKey: ["espera-busca", tenantId, busca],
    enabled: !!tenantId && busca.trim().length >= 2 && !prod,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select("id, nome")
        .eq("tenant_id", tenantId!)
        .ilike("nome", `%${busca.trim()}%`)
        .limit(8);
      if (error) throw error;
      return (data ?? []) as Prod[];
    },
  });

  async function adicionar() {
    if (!prod || !tenantId) return;
    if (!nome.trim() || !tel.trim()) return toast.error("Informe nome e WhatsApp");
    const { error } = await supabase.from("lista_espera").insert({
      tenant_id: tenantId,
      produto_id: prod.id,
      cliente_nome: nome.trim(),
      telefone: tel.trim(),
      tamanho: tam.trim() || null,
      cor: cor.trim() || null,
      origem: "balcao",
    });
    if (error) return toast.error("Não foi possível adicionar");
    toast.success("Ela será avisada quando chegar");
    setProd(null);
    setBusca("");
    setNome("");
    setTel("");
    setTam("");
    setCor("");
    qc.invalidateQueries({ queryKey: ["lista-espera"] });
  }
  async function cancelar(id: string) {
    const { error } = await supabase
      .from("lista_espera")
      .update({ status: "cancelada" })
      .eq("id", id);
    if (error) return toast.error("Erro ao cancelar");
    qc.invalidateQueries({ queryKey: ["lista-espera"] });
  }

  return (
    <div className="p-4 md:p-6 space-y-4 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-semibold">Lista de espera</h1>
        <p className="text-sm text-muted-foreground">
          Quando a peça voltar ao estoque, a cliente recebe um aviso automático no WhatsApp.
        </p>
      </div>
      <Card>
        <CardContent className="p-4 space-y-3">
          <Input
            placeholder="Buscar produto"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setProd(null);
            }}
          />
          {!prod &&
            (achados.data ?? []).map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setProd(p);
                  setBusca(p.nome);
                }}
                className="w-full text-left text-sm border rounded p-2 hover:bg-muted/50"
              >
                {p.nome}
              </button>
            ))}
          {prod && (
            <>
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
                  placeholder="Tamanho (opcional)"
                  value={tam}
                  onChange={(e) => setTam(e.target.value)}
                />
                <Input
                  placeholder="Cor (opcional)"
                  value={cor}
                  onChange={(e) => setCor(e.target.value)}
                />
              </div>
              <Button onClick={adicionar}>Avise-me quando chegar</Button>
            </>
          )}
        </CardContent>
      </Card>
      <div className="space-y-2">
        {(lista.data ?? []).map((i) => (
          <Card key={i.id}>
            <CardContent className="p-3 flex items-center justify-between gap-3 text-sm">
              <div className="min-w-0">
                <div className="font-medium truncate">
                  {i.produtos?.nome} {[i.tamanho, i.cor].filter(Boolean).join(" / ")}
                </div>
                <div className="text-xs text-muted-foreground">
                  {i.cliente_nome} • {i.telefone} • desde{" "}
                  {new Date(i.created_at).toLocaleDateString("pt-BR")}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Badge variant={i.status === "aguardando" ? "default" : "secondary"}>
                  {i.status}
                </Badge>
                {i.status === "aguardando" && (
                  <Button size="sm" variant="outline" onClick={() => cancelar(i.id)}>
                    Remover
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {lista.data?.length === 0 && (
          <p className="text-sm text-muted-foreground">Ninguém na lista.</p>
        )}
      </div>
    </div>
  );
}

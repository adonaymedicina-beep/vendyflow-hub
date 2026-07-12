/**
 * VENDY360-DOC — Auditoria de Estoque
 * Arquivo: src/routes/app/estoque.auditoria.tsx
 *
 * Trilha de auditoria de movimentações de estoque com filtros.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ShieldCheck,
  Plus,
  Scan,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  Play,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/estoque/auditoria")({ component: AuditoriaPage });

type Contagem = {
  id: string;
  nome: string;
  status: string;
  loja_id: string;
  iniciado_em: string;
  finalizado_em: string | null;
  total_itens_esperados: number;
  total_itens_contados: number;
  total_divergencias: number;
  lojas?: { nome: string };
};

function AuditoriaPage() {
  const { tenantId, currentLojaId } = useTenant() as any;
  const [contagens, setContagens] = useState<Contagem[]>([]);
  const [lojas, setLojas] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [novoNome, setNovoNome] = useState("");
  const [novaLoja, setNovaLoja] = useState<string>("");
  const [ativa, setAtiva] = useState<Contagem | null>(null);

  async function load() {
    if (!tenantId) return;
    const [{ data: c }, { data: l }] = await Promise.all([
      supabase
        .from("inventario_contagens")
        .select("*, lojas(nome)")
        .eq("tenant_id", tenantId)
        .order("iniciado_em", { ascending: false }),
      supabase.from("lojas").select("id,nome").eq("tenant_id", tenantId).eq("ativa", true),
    ]);
    setContagens((c as any) || []);
    setLojas(l || []);
    if (!novaLoja && l?.[0]) setNovaLoja(currentLojaId || l[0].id);
  }
  useEffect(() => {
    load();
  }, [tenantId]);

  async function criar() {
    if (!tenantId || !novoNome || !novaLoja) return toast.error("Informe nome e loja");
    const { data, error } = await supabase
      .from("inventario_contagens")
      .insert({
        tenant_id: tenantId,
        loja_id: novaLoja,
        nome: novoNome,
        responsavel_id: (await supabase.auth.getUser()).data.user?.id,
      })
      .select()
      .single();
    if (error) return toast.error(error.message);
    toast.success("Contagem criada");
    setOpen(false);
    setNovoNome("");
    setAtiva(data as any);
    load();
  }

  if (ativa) {
    return (
      <ContagemDetail
        contagem={ativa}
        onBack={() => {
          setAtiva(null);
          load();
        }}
      />
    );
  }

  const emAndamento = contagens.filter((c) => c.status !== "concluida" && c.status !== "cancelada");
  const finalizadas = contagens.filter((c) => c.status === "concluida" || c.status === "cancelada");

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <ShieldCheck className="w-6 h-6" /> Auditoria de Estoque
          </h1>
          <p className="text-sm text-muted-foreground">
            Contagem física com bipagem dupla para eliminar erros.
          </p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" /> Nova Contagem
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova Auditoria</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <div>
                <Label>Nome / Identificação</Label>
                <Input
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  placeholder="Ex.: Inventário Junho/2026"
                />
              </div>
              <div>
                <Label>Loja</Label>
                <select
                  className="w-full border rounded p-2 bg-background"
                  value={novaLoja}
                  onChange={(e) => setNovaLoja(e.target.value)}
                >
                  {lojas.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.nome}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={criar}>Criar e iniciar</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="andamento">
        <TabsList>
          <TabsTrigger value="andamento">Em andamento ({emAndamento.length})</TabsTrigger>
          <TabsTrigger value="finalizadas">Finalizadas ({finalizadas.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="andamento">
          <ListaContagens lista={emAndamento} onOpen={setAtiva} />
        </TabsContent>
        <TabsContent value="finalizadas">
          <ListaContagens lista={finalizadas} onOpen={setAtiva} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ListaContagens({ lista, onOpen }: { lista: Contagem[]; onOpen: (c: Contagem) => void }) {
  if (!lista.length)
    return <p className="text-sm text-muted-foreground p-6 text-center">Nenhuma contagem.</p>;
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {lista.map((c) => {
        const pct =
          c.total_itens_esperados > 0
            ? (c.total_itens_contados / c.total_itens_esperados) * 100
            : 0;
        return (
          <Card
            key={c.id}
            className="cursor-pointer hover:border-primary transition-colors"
            onClick={() => onOpen(c)}
          >
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <CardTitle className="text-base">{c.nome}</CardTitle>
                <StatusBadge status={c.status} />
              </div>
              <CardDescription>
                {c.lojas?.nome} · {new Date(c.iniciado_em).toLocaleDateString()}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-xs">
                <span>Progresso</span>
                <span>
                  {c.total_itens_contados}/{c.total_itens_esperados || "—"}
                </span>
              </div>
              <Progress value={pct} />
              {c.total_divergencias > 0 && (
                <div className="text-xs text-amber-600 flex items-center gap-1">
                  <AlertTriangle className="w-3 h-3" /> {c.total_divergencias} divergência(s)
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; v: any }> = {
    em_andamento: { label: "1ª bipagem", v: "default" },
    bipagem_2: { label: "2ª bipagem", v: "secondary" },
    concluida: { label: "Concluída", v: "outline" },
    cancelada: { label: "Cancelada", v: "destructive" },
  };
  const it = map[status] || { label: status, v: "outline" };
  return <Badge variant={it.v}>{it.label}</Badge>;
}

function ContagemDetail({ contagem, onBack }: { contagem: Contagem; onBack: () => void }) {
  const { tenantId } = useTenant() as any;
  const [c, setC] = useState<Contagem>(contagem);
  const [itens, setItens] = useState<any[]>([]);
  const [codigo, setCodigo] = useState("");
  const [fase, setFase] = useState<1 | 2>(c.status === "bipagem_2" ? 2 : 1);
  const inputRef = useRef<HTMLInputElement>(null);

  async function loadItens() {
    const { data } = await supabase
      .from("inventario_contagem_itens")
      .select("*, produto_variantes(tamanho, cor), produtos(nome, sku)")
      .eq("contagem_id", c.id)
      .order("created_at");
    setItens(data || []);
  }
  useEffect(() => {
    loadItens();
  }, [c.id]);
  useEffect(() => {
    inputRef.current?.focus();
  }, [fase, itens.length]);

  async function bipar() {
    if (!codigo.trim() || !tenantId || c.status === "concluida") return;
    const cod = codigo.trim();
    setCodigo("");

    // Buscar produto pelo código de barras / SKU / EAN
    const { data: prods } = await supabase
      .from("produtos")
      .select("id, nome, sku, codigo_barras, produto_variantes(id, estoque)")
      .eq("tenant_id", tenantId)
      .eq("produto_variantes.ativo", true)
      .or(`codigo_barras.eq.${cod},sku.eq.${cod},ean.eq.${cod}`)
      .limit(1);

    const prod: any = prods?.[0];
    const v: any = prod?.produto_variantes?.[0];
    if (!prod || !v) {
      toast.error("Código não encontrado: " + cod);
      return;
    }

    // Verifica se item já existe na contagem
    const existente = itens.find((i) => i.variante_id === v.id);
    const userId = (await supabase.auth.getUser()).data.user?.id;
    const now = new Date().toISOString();

    if (!existente) {
      // Cria item com bipagem 1 = 1
      const { error } = await supabase.from("inventario_contagem_itens").insert({
        tenant_id: tenantId,
        contagem_id: c.id,
        variante_id: v.id,
        produto_id: prod.id,
        codigo_barras: prod.codigo_barras,
        saldo_sistema: v.estoque || 0,
        bipagem_1: 1,
        bipagem_1_em: now,
        bipagem_1_user: userId,
        status: "bipado_1",
      });
      if (error) return toast.error(error.message);
      toast.success(`+1 ${prod.nome} (1ª)`);
    } else {
      const campo = fase === 1 ? "bipagem_1" : "bipagem_2";
      const atual = existente[campo] || 0;
      const novoVal = atual + 1;
      const update: any = { [campo]: novoVal, [`${campo}_em`]: now, [`${campo}_user`]: userId };

      // Calcula status novo
      const b1 = fase === 1 ? novoVal : existente.bipagem_1;
      const b2 = fase === 2 ? novoVal : existente.bipagem_2;
      if (b1 != null && b2 != null) {
        update.status = b1 === b2 ? "confirmado" : "divergente";
        update.quantidade_final = b1 === b2 ? b1 : null;
      } else {
        update.status = fase === 1 ? "bipado_1" : "bipado_2";
      }

      const { error } = await supabase
        .from("inventario_contagem_itens")
        .update(update)
        .eq("id", existente.id);
      if (error) return toast.error(error.message);
      toast.success(`+1 ${prod.nome} (${fase}ª = ${novoVal})`);
    }
    loadItens();
  }

  async function iniciarFase2() {
    await supabase.from("inventario_contagens").update({ status: "bipagem_2" }).eq("id", c.id);
    setC({ ...c, status: "bipagem_2" });
    setFase(2);
    toast.success("2ª bipagem iniciada. Conte tudo de novo, do zero.");
  }

  async function resolverItem(itemId: string, qtd: number) {
    const { error } = await supabase
      .from("inventario_contagem_itens")
      .update({
        quantidade_final: qtd,
        status: "confirmado",
      })
      .eq("id", itemId);
    if (error) return toast.error(error.message);
    loadItens();
  }

  async function finalizar() {
    const naoResolvidos = itens.filter((i) => i.quantidade_final == null);
    if (naoResolvidos.length > 0)
      return toast.error(`${naoResolvidos.length} item(ns) ainda têm divergência`);
    const { data, error } = await supabase.rpc("finalizar_inventario", { _contagem_id: c.id });
    if (error) return toast.error(error.message);
    toast.success(`Auditoria concluída. ${(data as any)?.ajustes || 0} ajustes aplicados.`);
    onBack();
  }

  const divergencias = itens.filter((i) => i.status === "divergente");
  const confirmados = itens.filter((i) => i.status === "confirmado");
  const totalDivergencia = itens.reduce((s, i) => s + Math.abs(i.divergencia || 0), 0);
  const readOnly = c.status === "concluida" || c.status === "cancelada";

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-xl font-bold">{c.nome}</h1>
            <p className="text-sm text-muted-foreground">
              {itens.length} item(ns) · {totalDivergencia} unidade(s) de divergência
            </p>
          </div>
        </div>
        <div className="flex gap-2 items-center">
          <StatusBadge status={c.status} />
          {!readOnly && c.status === "em_andamento" && itens.length > 0 && (
            <Button variant="secondary" onClick={iniciarFase2}>
              <Play className="w-4 h-4 mr-2" /> Iniciar 2ª bipagem
            </Button>
          )}
          {!readOnly && c.status === "bipagem_2" && (
            <Button onClick={finalizar} disabled={divergencias.length > 0}>
              <CheckCircle2 className="w-4 h-4 mr-2" /> Finalizar e ajustar estoque
            </Button>
          )}
        </div>
      </div>

      {!readOnly && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Scan className="w-4 h-4" /> Bipagem {fase}ª
            </CardTitle>
            <CardDescription>
              {fase === 1
                ? "Conte cada peça uma vez (1ª passada). Pode bipar código de barras ou SKU."
                : "Refaça a contagem do zero (2ª passada). Divergências aparecem destacadas abaixo."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                bipar();
              }}
              className="flex gap-2"
            >
              <Input
                ref={inputRef}
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="Aponte o leitor ou digite o código..."
                className="text-lg font-mono"
                autoFocus
              />
              <Button type="submit">
                <Scan className="w-4 h-4 mr-2" /> Bipar
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {divergencias.length > 0 && (
        <Card className="border-amber-500/50">
          <CardHeader>
            <CardTitle className="text-base text-amber-700 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Divergências ({divergencias.length})
            </CardTitle>
            <CardDescription>
              1ª ≠ 2ª. Recontar fisicamente e definir o valor final.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ItensTable
              itens={divergencias}
              onResolver={resolverItem}
              readOnly={readOnly}
              showResolver
            />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Todos os itens contados ({itens.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {itens.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Nenhum item bipado ainda.
            </p>
          ) : (
            <ItensTable itens={itens} readOnly={readOnly} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ItensTable({
  itens,
  readOnly,
  showResolver,
  onResolver,
}: {
  itens: any[];
  readOnly?: boolean;
  showResolver?: boolean;
  onResolver?: (id: string, qtd: number) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Produto</TableHead>
            <TableHead>SKU</TableHead>
            <TableHead className="text-right">Sistema</TableHead>
            <TableHead className="text-right">1ª bip.</TableHead>
            <TableHead className="text-right">2ª bip.</TableHead>
            <TableHead className="text-right">Final</TableHead>
            <TableHead className="text-right">Diferença</TableHead>
            <TableHead>Status</TableHead>
            {showResolver && !readOnly && <TableHead>Resolver</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {itens.map((i) => (
            <TableRow
              key={i.id}
              className={i.status === "divergente" ? "bg-amber-50/40 dark:bg-amber-950/10" : ""}
            >
              <TableCell className="font-medium">{i.produtos?.nome || "—"}</TableCell>
              <TableCell className="text-xs text-muted-foreground">
                {i.produtos?.sku}{" "}
                {i.produto_variantes?.tamanho ? `· ${i.produto_variantes.tamanho}` : ""}{" "}
                {i.produto_variantes?.cor ? `· ${i.produto_variantes.cor}` : ""}
              </TableCell>
              <TableCell className="text-right">{i.saldo_sistema}</TableCell>
              <TableCell className="text-right">{i.bipagem_1 ?? "—"}</TableCell>
              <TableCell className="text-right">{i.bipagem_2 ?? "—"}</TableCell>
              <TableCell className="text-right font-bold">{i.quantidade_final ?? "—"}</TableCell>
              <TableCell
                className={`text-right font-semibold ${i.divergencia > 0 ? "text-green-600" : i.divergencia < 0 ? "text-red-600" : ""}`}
              >
                {i.quantidade_final != null
                  ? i.divergencia > 0
                    ? `+${i.divergencia}`
                    : i.divergencia
                  : "—"}
              </TableCell>
              <TableCell>
                {i.status === "confirmado" && (
                  <Badge variant="outline" className="text-green-600 border-green-600">
                    <CheckCircle2 className="w-3 h-3 mr-1" /> OK
                  </Badge>
                )}
                {i.status === "divergente" && (
                  <Badge variant="destructive">
                    <XCircle className="w-3 h-3 mr-1" /> Diverge
                  </Badge>
                )}
                {i.status === "bipado_1" && <Badge variant="secondary">Só 1ª</Badge>}
                {i.status === "bipado_2" && <Badge variant="secondary">Só 2ª</Badge>}
                {i.status === "pendente" && <Badge variant="outline">Pendente</Badge>}
              </TableCell>
              {showResolver && !readOnly && (
                <TableCell>
                  <div className="flex gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onResolver?.(i.id, i.bipagem_1)}
                    >
                      Usar 1ª ({i.bipagem_1})
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onResolver?.(i.id, i.bipagem_2)}
                    >
                      Usar 2ª ({i.bipagem_2})
                    </Button>
                  </div>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

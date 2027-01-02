/**
 * VENDY360-DOC — Auditoria de Estoque
 * Arquivo: src/routes/app/estoque.auditoria.tsx
 *
 * Trilha de auditoria de movimentações de estoque com filtros.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { PageHeader, StatStrip, V2Card, Pill, GridTable } from "@/components/layout/v2";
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
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { NaoBipadosCard } from "@/components/estoque/NaoBipadosCard";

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
  const [categorias, setCategorias] = useState<string[]>([]);
  const [filtro, setFiltro] = useState<"andamento" | "finalizadas">("andamento");
  useEffect(() => {
    if (!tenantId) return;
    supabase
      .from("categorias")
      .select("nome")
      .eq("tenant_id", tenantId)
      .order("nome")
      .then(({ data }) =>
        setCategorias(((data as any[]) ?? []).map((c) => c.nome).filter(Boolean)),
      );
  }, [tenantId]);
  // Gira pelas categorias, uma por semana do ano.
  const semanaDoAno = Math.floor(
    (Date.now() - new Date(new Date().getFullYear(), 0, 1).getTime()) / (7 * 86400000),
  );
  const sugestao = categorias.length ? categorias[semanaDoAno % categorias.length] : null;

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

  async function criarRotativa() {
    if (!tenantId || !(currentLojaId || novaLoja)) return toast.error("Escolha uma loja primeiro");
    const hoje = new Date();
    const { data, error } = await supabase
      .from("inventario_contagens")
      .insert({
        tenant_id: tenantId,
        loja_id: currentLojaId || novaLoja,
        nome: `Contagem rotativa · ${sugestao ? sugestao + " · " : ""}semana de ${hoje.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`,
        responsavel_id: (await supabase.auth.getUser()).data.user?.id,
      })
      .select()
      .single();
    if (error) return toast.error(error.message);
    toast.success("Contagem da semana criada");
    setAtiva(data as any);
    load();
  }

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

  const lista = filtro === "andamento" ? emAndamento : finalizadas;
  const contadas = emAndamento.reduce((n, c) => n + (c.total_itens_contados || 0), 0);
  const esperadas = emAndamento.reduce((n, c) => n + (c.total_itens_esperados || 0), 0);
  const difs = emAndamento.reduce((n, c) => n + (c.total_divergencias || 0), 0);
  const ultima = contagens.find((c) => c.status === "concluida");
  const diasUltima = ultima?.finalizado_em
    ? Math.max(0, Math.round((Date.now() - new Date(ultima.finalizado_em).getTime()) / 86_400_000))
    : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Contagem de estoque"
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="h-10 rounded-lg text-white" style={{ background: "#1A56DB" }}>
                <Plus className="mr-2 h-4 w-4" /> Nova contagem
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
        }
      />

      <StatStrip
        items={[
          [
            "Peças contadas",
            String(contadas),
            esperadas > 0 ? `de ${esperadas}` : "nas contagens abertas",
          ],
          ["Diferenças", String(difs), "para conferir"],
          ["Contagens abertas", String(emAndamento.length)],
          ["Última completa", diasUltima === null ? "—" : `há ${diasUltima} dias`],
        ]}
      />

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[1.7fr_1fr]">
        <V2Card
          title="Contagens"
          right={
            <div className="flex gap-1.5">
              {(
                [
                  ["andamento", `Em andamento (${emAndamento.length})`],
                  ["finalizadas", `Finalizadas (${finalizadas.length})`],
                ] as const
              ).map(([k, l]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setFiltro(k)}
                  className={
                    "rounded-full border px-3 py-1 text-xs font-medium " +
                    (filtro === k
                      ? "border-[#101828] bg-[#101828] text-white"
                      : "border-[#D0D5DD] bg-white text-[#344054]")
                  }
                >
                  {l}
                </button>
              ))}
            </div>
          }
        >
          <GridTable
            cols={[
              ["Contagem", "1.4fr"],
              ["Loja", "1fr"],
              ["Progresso", "1.1fr"],
              ["Diferenças", "90px"],
              ["Etapa", "110px"],
            ]}
            empty="Nenhuma contagem."
            onRow={(k) => {
              const c = lista.find((x) => x.id === k);
              if (c) setAtiva(c);
            }}
            rows={lista.map((c) => {
              const pct =
                c.total_itens_esperados > 0
                  ? Math.min(100, (c.total_itens_contados / c.total_itens_esperados) * 100)
                  : 0;
              return {
                key: c.id,
                cells: [
                  <span key="n" className="font-semibold">
                    {c.nome}
                  </span>,
                  c.lojas?.nome ?? "—",
                  <div key="p" className="flex items-center gap-2">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#F2F4F7]">
                      <div className="h-full bg-[#1A56DB]" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-xs tabular-nums text-[#667085]">
                      {c.total_itens_contados}/{c.total_itens_esperados || "—"}
                    </span>
                  </div>,
                  c.total_divergencias > 0 ? (
                    <Pill key="d" tone="amber">
                      {c.total_divergencias}
                    </Pill>
                  ) : (
                    "0"
                  ),
                  <StatusBadge key="s" status={c.status} />,
                ],
              };
            })}
          />
        </V2Card>

        <div className="space-y-4">
          <V2Card title="Como funciona a bipagem dupla">
            <p className="text-sm text-[#475467]">
              Na 1ª passada você conta cada peça uma vez. Na 2ª, conta de novo do zero. O sistema
              mostra só as diferenças entre as duas, você confere e só então o estoque é ajustado.
            </p>
          </V2Card>
          <V2Card title="Contagem rotativa">
            <p className="text-sm text-[#475467]">
              Em vez de parar a loja para contar tudo, conte um pedaço por semana. Assim o estoque
              fica certo o ano todo.
            </p>
            {sugestao && (
              <p className="mt-2 text-sm text-[#101828]">
                Sugestão desta semana: <b>{sugestao}</b>
              </p>
            )}
            <Button variant="outline" className="mt-3 h-10 rounded-lg" onClick={criarRotativa}>
              Criar contagem da semana
            </Button>
          </V2Card>
          <V2Card title="Última contagem completa">
            {ultima ? (
              <>
                <div className="text-[26px] font-semibold">
                  {diasUltima === 0 ? "hoje" : `há ${diasUltima} dias`}
                </div>
                <div className="mt-1 text-[13px] text-[#667085]">
                  {ultima.nome} · {ultima.total_itens_contados} peças contadas,{" "}
                  {ultima.total_divergencias} diferenças.
                </div>
              </>
            ) : (
              <p className="text-sm text-[#667085]">Nenhuma contagem concluída ainda.</p>
            )}
          </V2Card>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; tone: any }> = {
    em_andamento: { label: "1ª bipagem", tone: "blue" },
    bipagem_2: { label: "2ª bipagem", tone: "violet" },
    pausada: { label: "Pausada", tone: "amber" },
    concluida: { label: "Concluída", tone: "green" },
    cancelada: { label: "Cancelada", tone: "red" },
  };
  const it = map[status] || { label: status, tone: "gray" };
  return <Pill tone={it.tone}>{it.label}</Pill>;
}

function ContagemDetail({ contagem, onBack }: { contagem: Contagem; onBack: () => void }) {
  const { tenantId } = useTenant() as any;
  const [c, setC] = useState<Contagem>(contagem);
  const [itens, setItens] = useState<any[]>([]);
  const [codigo, setCodigo] = useState("");
  const [fase, setFase] = useState<1 | 2>(c.status === "bipagem_2" ? 2 : 1);
  const [excluindo, setExcluindo] = useState(false);
  const [confirmaExcluir, setConfirmaExcluir] = useState(false);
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

    // 1) código da variação (tamanho/cor) = a peça exata
    let prod: any = null;
    let v: any = null;
    const { data: vRow } = await supabase
      .from("produto_variantes")
      .select("id, estoque, produtos(id, nome, sku, codigo_barras)")
      .eq("tenant_id", tenantId)
      .eq("ean", cod)
      .eq("ativo", true)
      .maybeSingle();
    if (vRow && (vRow as any).produtos) {
      prod = (vRow as any).produtos;
      v = vRow;
    } else {
      // 2) código de barras / SKU / EAN do produto
      const { data: prods } = await supabase
        .from("produtos")
        .select("id, nome, sku, codigo_barras, produto_variantes(id, estoque)")
        .eq("tenant_id", tenantId)
        .eq("produto_variantes.ativo", true)
        .or(`codigo_barras.eq.${cod},sku.eq.${cod},ean.eq.${cod}`)
        .limit(1);
      prod = prods?.[0] ?? null;
      const vs: any[] = prod?.produto_variantes ?? [];
      if (prod && vs.length > 1) {
        toast.error(
          `${prod.nome} tem ${vs.length} variações: leia a etiqueta do tamanho/cor (cada uma tem seu código).`,
        );
        return;
      }
      v = vs[0] ?? null;
    }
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

  async function excluir() {
    setExcluindo(true);
    const { error } = await supabase.from("inventario_contagens").delete().eq("id", c.id);
    setExcluindo(false);
    if (error) return toast.error("Não foi possível excluir: " + error.message);
    toast.success("Contagem excluída");
    onBack();
  }

  async function pausar() {
    const fase = c.status === "bipagem_2" ? "fase:2" : "fase:1";
    const { error } = await supabase
      .from("inventario_contagens")
      .update({ status: "pausada", observacoes: fase })
      .eq("id", c.id);
    if (error) return toast.error(error.message);
    toast.success("Contagem pausada. Você continua de onde parou.");
    onBack();
  }
  async function continuar() {
    const volta = (c as any).observacoes === "fase:2" ? "bipagem_2" : "em_andamento";
    const { error } = await supabase
      .from("inventario_contagens")
      .update({ status: volta })
      .eq("id", c.id);
    if (error) return toast.error(error.message);
    setC({ ...c, status: volta });
    setFase(volta === "bipagem_2" ? 2 : 1);
  }

  const divergencias = itens.filter((i) => i.status === "divergente");
  const confirmados = itens.filter((i) => i.status === "confirmado");
  const totalDivergencia = itens.reduce((s, i) => s + Math.abs(i.divergencia || 0), 0);
  const readOnly = c.status === "concluida" || c.status === "cancelada";

  return (
    <div className="space-y-5">
      <PageHeader
        title={c.nome}
        actions={
          <>
            <Button variant="outline" className="h-10 gap-2 rounded-lg" onClick={onBack}>
              <ArrowLeft className="h-4 w-4" /> Voltar
            </Button>
            <StatusBadge status={c.status} />
            <Button
              variant="outline"
              className="h-10 gap-2 rounded-lg text-red-600"
              onClick={() => setConfirmaExcluir(true)}
              data-testid="excluir-contagem"
            >
              <Trash2 className="h-4 w-4" /> Excluir
            </Button>
            {!readOnly && c.status !== "pausada" && (
              <Button variant="outline" className="h-10 rounded-lg" onClick={pausar}>
                Pausar
              </Button>
            )}
            {c.status === "pausada" && (
              <Button
                className="h-10 rounded-lg text-white"
                style={{ background: "#1A56DB" }}
                onClick={continuar}
              >
                Continuar bipando
              </Button>
            )}
            {!readOnly && c.status === "em_andamento" && itens.length > 0 && (
              <Button variant="outline" className="h-10 rounded-lg" onClick={iniciarFase2}>
                <Play className="mr-2 h-4 w-4" /> Iniciar 2ª bipagem
              </Button>
            )}
            {!readOnly && c.status === "bipagem_2" && (
              <Button
                className="h-10 rounded-lg text-white"
                style={{ background: "#1A56DB" }}
                onClick={finalizar}
                disabled={divergencias.length > 0}
              >
                <CheckCircle2 className="mr-2 h-4 w-4" /> Finalizar e ajustar estoque
              </Button>
            )}
          </>
        }
      />

      <Dialog open={confirmaExcluir} onOpenChange={(o) => !excluindo && setConfirmaExcluir(o)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Excluir esta contagem?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            "{c.nome}" e as {itens.length} peça(s) bipadas nela serão apagadas. O estoque dos
            produtos não muda.
          </p>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              disabled={excluindo}
              onClick={() => setConfirmaExcluir(false)}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={excluindo}
              onClick={() => void excluir()}
              data-testid="excluir-confirmar"
            >
              {excluindo ? "Excluindo..." : "Excluir"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <StatStrip
        items={[
          ["Peças contadas", String(itens.length)],
          ["Confirmadas", String(confirmados.length)],
          ["Diferenças", String(divergencias.length), `${totalDivergencia} unidade(s)`],
          [
            "Etapa",
            c.status === "pausada"
              ? "Pausada"
              : c.status === "bipagem_2"
                ? "2ª bipagem"
                : readOnly
                  ? "Concluída"
                  : "1ª bipagem",
          ],
        ]}
      />

      {!readOnly && c.status !== "pausada" && (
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

      {!readOnly && c.status !== "pausada" && itens.length > 0 && (
        <NaoBipadosCard contagem={c} itens={itens} />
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

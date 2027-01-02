/**
 * Contagem: peças com estoque no sistema que NÃO foram bipadas.
 * Se a pessoa bipou tudo o que existe na loja, o que sobra aqui é produto que não existe mais.
 * Dá para baixar o relatório (CSV) e dar baixa manual (selecionados) ou automática (todos).
 * "Baixa" = zera o estoque e arquiva a variação (nada é apagado do banco; dá para reativar).
 */
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Download, PackageX } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { montarRelatorio, relatorioCsv, type Bipado, type VarianteEstoque } from "@/lib/contagem";

type Props = {
  contagem: { id: string; nome: string; loja_id: string };
  /** itens já bipados nesta contagem (inventario_contagem_itens) */
  itens: any[];
};

const brl = (c: number) =>
  (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

async function carregarEstoque(tenantId: string, lojaId: string): Promise<VarianteEstoque[]> {
  const out: VarianteEstoque[] = [];
  const TAM = 1000;
  for (let from = 0; ; from += TAM) {
    const { data, error } = await supabase
      .from("produto_variantes")
      .select(
        "id, produto_id, ean, cor, tamanho, nome, estoque, produtos!inner(id, nome, sku, preco_venda, ativo, loja_id)",
      )
      .eq("tenant_id", tenantId)
      .eq("ativo", true)
      .gt("estoque", 0)
      .eq("produtos.ativo", true)
      .order("id")
      .range(from, from + TAM - 1);
    if (error) throw error;
    for (const r of (data ?? []) as any[]) {
      const p = r.produtos;
      if (!p || (r.estoque ?? 0) <= 0 || (p.loja_id && p.loja_id !== lojaId)) continue;
      const rotulo =
        [r.cor, r.tamanho].filter(Boolean).join(" · ") ||
        (r.nome && r.nome !== "Padrão" ? r.nome : "");
      out.push({
        variante_id: r.id,
        produto_id: r.produto_id,
        nome: p.nome,
        rotulo,
        ean: r.ean ?? "",
        sku: p.sku ?? "",
        estoque: r.estoque ?? 0,
        preco: p.preco_venda ?? 0,
      });
    }
    if (!data || data.length < TAM) break;
  }
  return out;
}

export function NaoBipadosCard({ contagem, itens }: Props) {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [busca, setBusca] = useState("");
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [limite, setLimite] = useState(50);
  const [confirmar, setConfirmar] = useState<null | "selecionados" | "todos">(null);
  const [palavra, setPalavra] = useState("");
  const [baixando, setBaixando] = useState(false);

  const { data: estoque = [], isLoading } = useQuery({
    queryKey: ["contagem-estoque-ativo", tenantId, contagem.id],
    enabled: !!tenantId,
    queryFn: () => carregarEstoque(tenantId!, contagem.loja_id),
    staleTime: 0,
  });

  const bipados = useMemo(() => {
    const m: Record<string, Bipado> = {};
    for (const i of itens) {
      const contado = i.quantidade_final ?? i.bipagem_2 ?? i.bipagem_1 ?? 0;
      m[i.variante_id] = {
        produto_id: i.produto_id,
        variante_id: i.variante_id,
        nome: i.produtos?.nome ?? "—",
        ean: i.codigo_barras ?? "",
        saldo_atual: i.saldo_sistema ?? 0,
        conferido: contado,
      };
    }
    return m;
  }, [itens]);

  const rel = useMemo(() => montarRelatorio(estoque, bipados), [estoque, bipados]);
  const nao = rel.naoEncontrados;
  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return nao;
    return nao.filter((v) => `${v.nome} ${v.rotulo} ${v.ean} ${v.sku}`.toLowerCase().includes(q));
  }, [nao, busca]);

  const totalVariacoes = estoque.length;
  const bipadasComEstoque = totalVariacoes - nao.length;
  const selecionadosValidos = nao.filter((v) => sel.has(v.variante_id));
  const alvo = confirmar === "todos" ? nao : selecionadosValidos;
  const pecasAlvo = alvo.reduce((s, v) => s + v.estoque, 0);

  const baixarCsv = () => {
    const blob = new Blob([relatorioCsv(rel)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `contagem-nao-bipados-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const executarBaixa = async () => {
    if (alvo.length === 0) return;
    setBaixando(true);
    try {
      let baixadas = 0;
      let pecas = 0;
      let arquivados = 0;
      // em lotes, para não estourar o tamanho da chamada
      for (let i = 0; i < alvo.length; i += 200) {
        const ids = alvo.slice(i, i + 200).map((v) => v.variante_id);
        const { data, error } = await supabase.rpc("baixar_variantes_contagem", {
          _variante_ids: ids,
          _motivo: `Contagem "${contagem.nome}": não encontrada no estoque físico`,
        });
        if (error) throw error;
        const r = data as any;
        baixadas += r?.variacoes_baixadas ?? 0;
        pecas += r?.pecas_baixadas ?? 0;
        arquivados += r?.produtos_arquivados ?? 0;
      }
      toast.success(
        `Baixa feita: ${baixadas} variação(ões), ${pecas} peça(s) tiradas do estoque, ${arquivados} produto(s) arquivado(s).`,
      );
      setSel(new Set());
      setConfirmar(null);
      setPalavra("");
      await qc.invalidateQueries({ queryKey: ["contagem-estoque-ativo"] });
      await qc.invalidateQueries({ queryKey: ["produtos"] });
    } catch (e: any) {
      toast.error("Não foi possível dar baixa: " + (e?.message || "erro"));
    } finally {
      setBaixando(false);
    }
  };

  const alternar = (id: string) =>
    setSel((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <Card className="border-red-200" data-testid="nao-bipados">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2 text-red-700">
          <PackageX className="w-4 h-4" /> Não bipados: provavelmente não existem mais
        </CardTitle>
        <CardDescription>
          {isLoading
            ? "Carregando o estoque..."
            : `Bipadas ${bipadasComEstoque} de ${totalVariacoes} variações com estoque. Faltam ${nao.length} (${rel.pecasNaoEncontradas} peças, ${brl(rel.valorNaoEncontrado)} a preço de venda).`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex gap-2 rounded-lg bg-amber-50 border border-amber-200 p-3 text-[13px] text-amber-900">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Só dê baixa depois de bipar <b>todas</b> as peças que estão na loja. Peça não bipada vai
            para esta lista, e a baixa zera o estoque e arquiva a variação (o histórico de vendas
            fica guardado e dá para reativar).
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={baixarCsv} disabled={nao.length === 0}>
            <Download className="w-4 h-4 mr-2" /> Baixar relatório (CSV)
          </Button>
          <Button
            variant="outline"
            disabled={selecionadosValidos.length === 0}
            onClick={() => setConfirmar("selecionados")}
            data-testid="baixa-selecionados"
          >
            Dar baixa nos selecionados ({selecionadosValidos.length})
          </Button>
          <Button
            variant="destructive"
            disabled={nao.length === 0}
            onClick={() => setConfirmar("todos")}
            data-testid="baixa-todos"
          >
            Dar baixa em todos ({nao.length})
          </Button>
        </div>

        {nao.length > 0 && (
          <>
            <div className="flex flex-wrap items-center gap-3">
              <Input
                value={busca}
                onChange={(e) => {
                  setBusca(e.target.value);
                  setLimite(50);
                }}
                placeholder="Buscar nome, código ou SKU"
                className="max-w-xs"
              />
              <label className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={filtrados.length > 0 && filtrados.every((v) => sel.has(v.variante_id))}
                  onCheckedChange={(c) =>
                    setSel((s) => {
                      const n = new Set(s);
                      for (const v of filtrados) c ? n.add(v.variante_id) : n.delete(v.variante_id);
                      return n;
                    })
                  }
                />
                Selecionar todos da lista ({filtrados.length})
              </label>
            </div>
            <ul className="divide-y rounded-lg border">
              {filtrados.slice(0, limite).map((v) => (
                <li key={v.variante_id} className="flex items-start gap-3 p-3">
                  <Checkbox
                    checked={sel.has(v.variante_id)}
                    onCheckedChange={() => alternar(v.variante_id)}
                    className="mt-1"
                    aria-label={`Selecionar ${v.nome}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold break-words">
                      {v.nome}
                      {v.rotulo ? ` · ${v.rotulo}` : ""}
                    </div>
                    <div className="text-xs text-muted-foreground break-words">
                      {[v.sku, v.ean].filter(Boolean).join(" · ") || "sem código"}
                    </div>
                  </div>
                  <div className="text-right text-sm whitespace-nowrap">
                    <div className="font-semibold">{v.estoque} un.</div>
                    <div className="text-xs text-muted-foreground">{brl(v.preco)}</div>
                  </div>
                </li>
              ))}
            </ul>
            {filtrados.length > limite && (
              <Button variant="ghost" onClick={() => setLimite((l) => l + 100)}>
                Mostrar mais ({filtrados.length - limite} restantes)
              </Button>
            )}
          </>
        )}
        {!isLoading && nao.length === 0 && (
          <p className="text-sm text-green-700">Tudo que tem estoque foi bipado.</p>
        )}
      </CardContent>

      <Dialog
        open={!!confirmar}
        onOpenChange={(o) => {
          if (!o && !baixando) {
            setConfirmar(null);
            setPalavra("");
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {confirmar === "todos"
                ? "Dar baixa em todos os não bipados?"
                : "Dar baixa nos selecionados?"}
            </DialogTitle>
            <DialogDescription>
              {alvo.length} variação(ões), {pecasAlvo} peça(s). O estoque delas vai a zero e elas
              saem do PDV e das listas (ficam arquivadas). Produto que ficar sem nenhuma variação
              ativa também é arquivado.
            </DialogDescription>
          </DialogHeader>
          {confirmar === "todos" && (
            <div className="space-y-1">
              <label className="text-sm">
                Para confirmar, digite <b>BAIXAR</b>:
              </label>
              <Input
                value={palavra}
                onChange={(e) => setPalavra(e.target.value)}
                data-testid="baixa-palavra"
                autoCapitalize="characters"
              />
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-2">
            <Button variant="outline" disabled={baixando} onClick={() => setConfirmar(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={
                baixando ||
                alvo.length === 0 ||
                (confirmar === "todos" && palavra.trim().toUpperCase() !== "BAIXAR")
              }
              onClick={() => void executarBaixa()}
              data-testid="baixa-confirmar"
            >
              {baixando ? "Dando baixa..." : "Dar baixa"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

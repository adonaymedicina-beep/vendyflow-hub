/**
 * VENDY360-DOC — Formulário de Produto
 * Arquivo: src/components/estoque/ProdutoForm.tsx
 *
 * Cria/edita produto, variantes, preços, fotos e categoria.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useEffect, useState } from "react";
import { useTenant } from "@/hooks/use-tenant";
import { useMultiLojaStore } from "@/hooks/use-multi-loja";
import { supabase } from "@/integrations/supabase/client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { IconPlus, IconTrash, IconLoader2 } from "@tabler/icons-react";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface Variante {
  nome: string;
  cor: string;
  tamanho: string;
  estoque: number;
  estoque_minimo: number;
}

interface ProdutoFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  produto?: any | null;
}

export function ProdutoForm({ open, onOpenChange, onSuccess, produto }: ProdutoFormProps) {
  const { tenantId } = useTenant();
  const { selectedLojaId } = useMultiLojaStore();
  const [loading, setLoading] = useState(false);
  const isEdit = !!produto?.id;

  const [nome, setNome] = useState("");
  const [sku, setSku] = useState("");
  const [precoVenda, setPrecoVenda] = useState("");
  const [precoCusto, setPrecoCusto] = useState("");
  const [variantes, setVariantes] = useState<Variante[]>([
    { nome: "Padrão", cor: "", tamanho: "", estoque: 0, estoque_minimo: 0 }
  ]);

  useEffect(() => {
    if (!open) return;
    if (produto) {
      setNome(produto.nome || "");
      setSku(produto.sku || "");
      setPrecoVenda(produto.preco_venda ? (produto.preco_venda / 100).toFixed(2).replace(".", ",") : "");
      setPrecoCusto(produto.preco_custo ? (produto.preco_custo / 100).toFixed(2).replace(".", ",") : "");
      const vs = produto.produto_variantes || produto.variantes || [];
      setVariantes(vs.length ? vs.map((v: any) => ({
        nome: v.nome || "",
        cor: v.cor || "",
        tamanho: v.tamanho || "",
        estoque: v.estoque || 0,
        estoque_minimo: v.estoque_minimo || 0,
      })) : [{ nome: "Padrão", cor: "", tamanho: "", estoque: 0, estoque_minimo: 0 }]);
    } else {
      setNome(""); setSku(""); setPrecoVenda(""); setPrecoCusto("");
      setVariantes([{ nome: "Padrão", cor: "", tamanho: "", estoque: 0, estoque_minimo: 0 }]);
    }
  }, [open, produto]);

  const addVariante = () => {
    setVariantes([...variantes, { nome: "", cor: "", tamanho: "", estoque: 0, estoque_minimo: 0 }]);
  };

  const removeVariante = (index: number) => {
    if (variantes.length === 1) return;
    setVariantes(variantes.filter((_, i) => i !== index));
  };

  const updateVariante = (index: number, field: keyof Variante, value: string | number) => {
    const newVariantes = [...variantes];
    newVariantes[index] = { ...newVariantes[index], [field]: value };
    setVariantes(newVariantes);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId) return;

    setLoading(true);
    try {
      const payload = {
        nome,
        sku,
        preco_venda: Math.round(parseFloat(precoVenda.replace(",", ".")) * 100) || 0,
        preco_custo: Math.round(parseFloat(precoCusto.replace(",", ".")) * 100) || 0,
      };

      let produtoId: string;

      if (isEdit) {
        const { error: updErr } = await supabase
          .from("produtos")
          .update(payload)
          .eq("id", produto.id);
        if (updErr) throw updErr;
        produtoId = produto.id;

        // Replace variantes
        await supabase.from("produto_variantes").delete().eq("produto_id", produtoId);
      } else {
        const { data: novo, error: produtoError } = await supabase
          .from("produtos")
          .insert({
            ...payload,
            tenant_id: tenantId,
            ativo: true,
            loja_id: selectedLojaId as any,
          })
          .select()
          .single();
        if (produtoError) throw produtoError;
        produtoId = novo.id;
      }

      const variantesToInsert = variantes.map(v => ({
        tenant_id: tenantId,
        produto_id: produtoId,
        nome: v.nome || `${nome} - ${v.cor} ${v.tamanho}`,
        cor: v.cor,
        tamanho: v.tamanho,
        estoque: v.estoque,
        estoque_minimo: v.estoque_minimo,
      }));

      const { error: variantesError } = await supabase
        .from("produto_variantes")
        .insert(variantesToInsert);
      if (variantesError) throw variantesError;

      toast.success(isEdit ? "Produto atualizado!" : "Produto cadastrado com sucesso!");
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Erro ao salvar produto");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col p-0 rounded-[32px] border-none shadow-2xl">
        <DialogHeader className="p-8 pb-0">
          <DialogTitle className="text-2xl font-semibold text-slate-900">{isEdit ? "Editar Produto" : "Novo Produto"}</DialogTitle>
          <DialogDescription className="font-semibold text-slate-500">
            {isEdit ? "Atualize as informações do produto e suas variações." : "Cadastre um novo item com suas respectivas variações de cor e tamanho."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col">
          <ScrollArea className="flex-1 p-8 pt-6">
            <div className="space-y-8">
              {/* Informações Básicas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Nome do Produto</Label>
                  <Input 
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex: Vestido Midi Floral" 
                    className="h-12 bg-slate-50 border-none font-semibold rounded-xl" 
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-widest text-slate-400">SKU Base</Label>
                  <Input 
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="Ex: VEST-001" 
                    className="h-12 bg-slate-50 border-none font-semibold rounded-xl" 
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Preço de Venda (R$)</Label>
                  <Input 
                    required
                    value={precoVenda}
                    onChange={(e) => setPrecoVenda(e.target.value)}
                    placeholder="0,00" 
                    className="h-12 bg-slate-50 border-none font-semibold text-lg rounded-xl" 
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Preço de Custo (R$)</Label>
                  <Input 
                    value={precoCusto}
                    onChange={(e) => setPrecoCusto(e.target.value)}
                    placeholder="0,00" 
                    className="h-12 bg-slate-50 border-none font-semibold text-lg rounded-xl" 
                  />
                </div>
              </div>

              <Separator className="bg-slate-100" />

              {/* Variantes */}
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-slate-900 flex items-center gap-2">
                    Grade de Variantes
                    <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                      {variantes.length}
                    </span>
                  </h3>
                  <Button 
                    type="button" 
                    variant="outline" 
                    size="sm" 
                    onClick={addVariante}
                    className="font-semibold gap-2 rounded-xl border-slate-200"
                  >
                    <IconPlus size={16} /> Adicionar Variante
                  </Button>
                </div>

                <div className="space-y-4">
                  {variantes.map((v, index) => (
                    <div key={index} className="group p-4 bg-slate-50 rounded-2xl relative border border-transparent hover:border-slate-200 transition-all">
                      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                        <div className="md:col-span-2 space-y-1">
                          <Label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Nome/Identificador</Label>
                          <Input 
                            value={v.nome}
                            onChange={(e) => updateVariante(index, "nome", e.target.value)}
                            placeholder="Ex: P / Azul" 
                            className="h-10 bg-white border-none font-semibold text-sm rounded-lg" 
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Cor</Label>
                          <Input 
                            value={v.cor}
                            onChange={(e) => updateVariante(index, "cor", e.target.value)}
                            placeholder="Azul" 
                            className="h-10 bg-white border-none font-semibold text-sm rounded-lg" 
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Tamanho</Label>
                          <Input 
                            value={v.tamanho}
                            onChange={(e) => updateVariante(index, "tamanho", e.target.value)}
                            placeholder="P" 
                            className="h-10 bg-white border-none font-semibold text-sm rounded-lg" 
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-xs font-semibold uppercase tracking-widest text-slate-400">Qtd. Inicial</Label>
                          <Input 
                            type="number"
                            value={v.estoque}
                            onChange={(e) => updateVariante(index, "estoque", parseInt(e.target.value) || 0)}
                            className="h-10 bg-white border-none font-semibold text-sm rounded-lg" 
                          />
                        </div>
                      </div>
                      
                      {variantes.length > 1 && (
                        <button 
                          type="button"
                          onClick={() => removeVariante(index)}
                          className="absolute -right-2 -top-2 w-8 h-8 bg-white border border-slate-100 rounded-full flex items-center justify-center text-slate-400 hover:text-red-500 shadow-sm opacity-0 group-hover:opacity-100 transition-all"
                        >
                          <IconTrash size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="p-8 pt-4 border-t border-slate-50 bg-slate-50/50">
            <Button 
              type="button" 
              variant="ghost" 
              onClick={() => onOpenChange(false)}
              className="font-semibold text-slate-500"
            >
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold h-12 px-8 rounded-xl shadow-lg shadow-indigo-100"
            >
              {loading ? <IconLoader2 className="animate-spin" size={20} /> : (isEdit ? "Salvar Alterações" : "Salvar Produto")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Trash2, Package } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useOnboardingDraft } from "@/lib/onboarding-progress";

interface Props {
  tenantId: string;
  onComplete: () => void;
}

const CATEGORIAS = [
  "Roupas femininas",
  "Roupas masculinas",
  "Calçados",
  "Bolsas e acessórios",
  "Cosméticos",
  "Outros",
];

const moneyToCents = (v: string) => {
  const n = Number((v || "0").replace(/[^\d,.-]/g, "").replace(",", "."));
  if (!isFinite(n)) return 0;
  return Math.round(n * 100);
};

export function FirstProductStep({ tenantId, onComplete }: Props) {
  const qc = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [form, setForm, clearDraft] = useOnboardingDraft(tenantId, "first_product", {
    nome: "",
    categoria: "",
    preco: "",
    estoque: "",
    codigo: "",
    custo: "",
  });

  const { data: produtos = [] } = useQuery({
    queryKey: ["onboarding-produtos", tenantId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("produtos")
        .select("id, nome, preco, estoque, categoria")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });

  const count = produtos.length;

  async function handleAdd() {
    if (!form.nome.trim()) return toast.error("Informe o nome");
    const precoCents = moneyToCents(form.preco);
    if (precoCents <= 0) return toast.error("Informe um preço válido");
    const qtd = parseInt(form.estoque || "0", 10);
    if (!qtd || qtd < 0) return toast.error("Informe o estoque");

    setSaving(true);
    try {
      const { data: prod, error } = await supabase
        .from("produtos")
        .insert({
          tenant_id: tenantId,
          nome: form.nome.trim(),
          preco: precoCents,
          preco_custo: form.custo ? moneyToCents(form.custo) : null,
          codigo: form.codigo || null,
          categoria: form.categoria || null,
          estoque: qtd,
        } as any)
        .select("id")
        .single();
      if (error) throw error;

      // Best-effort: tentar criar variante e movimentação (silent fail se schema diferir)
      try {
        await supabase.from("variantes_produto" as any).insert({
          produto_id: prod.id,
          tenant_id: tenantId,
          estoque: qtd,
          preco: precoCents,
        } as any);
      } catch {}

      clearDraft();
      setForm({ nome: "", categoria: "", preco: "", estoque: "", codigo: "", custo: "" });
      qc.invalidateQueries({ queryKey: ["onboarding-produtos", tenantId] });
      toast.success("Produto adicionado!");
    } catch (e: any) {
      console.error(e);
      toast.error(e?.message || "Falha ao adicionar produto");
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(id: string) {
    try {
      const { error } = await supabase.from("produtos").delete().eq("id", id).eq("tenant_id", tenantId);
      if (error) throw error;
      qc.invalidateQueries({ queryKey: ["onboarding-produtos", tenantId] });
    } catch (e: any) {
      toast.error(e?.message || "Falha ao remover");
    }
  }

  async function handleFinish() {
    if (count < 1) return toast.error("Adicione pelo menos 1 produto");
    setFinishing(true);
    try {
      await supabase
        .from("onboarding_steps")
        .upsert({ tenant_id: tenantId, step: "first_product" }, { onConflict: "tenant_id,step" });
      clearDraft();
      onComplete();
    } catch (e: any) {
      toast.error(e?.message || "Erro ao concluir");
    } finally {
      setFinishing(false);
    }
  }

  return (
    <div className="space-y-6">
      {count === 0 ? (
        <Badge className="bg-amber-100 text-amber-800 font-bold">0 produtos — adicione pelo menos 1</Badge>
      ) : (
        <Badge className="bg-green-100 text-green-800 font-bold">✓ {count} produto(s) cadastrado(s)</Badge>
      )}

      {produtos.length > 0 && (
        <div className="space-y-2">
          {produtos.map((p: any) => (
            <div key={p.id} className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <Package className="w-4 h-4 text-slate-400 shrink-0" />
                <div className="min-w-0">
                  <div className="font-bold text-sm truncate">{p.nome}</div>
                  <div className="text-xs text-slate-500">
                    R$ {(Number(typeof p.preco === "number" ? p.preco : 0) / 100).toFixed(2)}
                    {typeof p.estoque === "number" ? ` · Estoque: ${p.estoque}` : ""}
                  </div>
                </div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => handleRemove(p.id)}>
                <Trash2 className="w-4 h-4 text-red-500" />
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="border rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <Label>Nome do produto *</Label>
            <Input value={form.nome} onChange={(e) => setForm((f) => ({ ...f, nome: e.target.value }))} className="h-11 mt-1" />
          </div>
          <div className="col-span-2">
            <Label>Categoria</Label>
            <Select value={form.categoria} onValueChange={(v) => setForm((f) => ({ ...f, categoria: v }))}>
              <SelectTrigger className="h-11 mt-1"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {CATEGORIAS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Preço de venda (R$) *</Label>
            <Input value={form.preco} onChange={(e) => setForm((f) => ({ ...f, preco: e.target.value }))} placeholder="0,00" className="h-11 mt-1" />
          </div>
          <div>
            <Label>Estoque *</Label>
            <Input type="number" value={form.estoque} onChange={(e) => setForm((f) => ({ ...f, estoque: e.target.value }))} className="h-11 mt-1" />
          </div>
          <div>
            <Label>Código / SKU</Label>
            <Input value={form.codigo} onChange={(e) => setForm((f) => ({ ...f, codigo: e.target.value }))} className="h-11 mt-1" />
          </div>
          <div>
            <Label>Custo (R$)</Label>
            <Input value={form.custo} onChange={(e) => setForm((f) => ({ ...f, custo: e.target.value }))} placeholder="0,00" className="h-11 mt-1" />
          </div>
        </div>
        <Button onClick={handleAdd} disabled={saving} className="w-full bg-blue-600 text-white">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : "+ Adicionar produto"}
        </Button>
      </div>

      <div className="flex justify-end">
        <Button onClick={handleFinish} disabled={finishing || count < 1} className="bg-blue-600 text-white h-11 px-6 font-bold">
          {finishing ? <Loader2 className="w-4 h-4 animate-spin" /> : "Concluir etapa →"}
        </Button>
      </div>
    </div>
  );
}

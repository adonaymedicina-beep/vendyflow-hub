/** Cadastro das Ofertas do PDV (upsell): desconto por valor da compra ou por quantidade de peças. */
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useOfertasPdv, type OfertaPdvRow } from "@/hooks/use-ofertas-pdv";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { V2Card, Pill } from "@/components/layout/v2";

const brl = (c: number) =>
  (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const num = (s: string) => parseFloat(s.replace(/\./g, "").replace(",", ".")) || 0;

export function descreverOferta(o: OfertaPdvRow) {
  return o.tipo === "valor"
    ? `Compra a partir de ${brl(o.valor_minimo ?? 0)}: ${o.desconto_percent}% de desconto nas peças`
    : `A cada ${o.qtd_minima} peças: ${o.desconto_percent}% de desconto na mais barata`;
}

export function OfertasPdvPanel({ tenantId }: { tenantId: string }) {
  const qc = useQueryClient();
  const lista = useOfertasPdv(tenantId, false);
  const [tipo, setTipo] = useState<"valor" | "quantidade">("valor");
  const [valor, setValor] = useState("");
  const [qtd, setQtd] = useState("2");
  const [pct, setPct] = useState("10");
  const [piso, setPiso] = useState("10");

  const refresh = () => qc.invalidateQueries({ queryKey: ["ofertas-pdv", tenantId] });

  const adicionar = async () => {
    const desconto = num(pct);
    if (!(desconto > 0 && desconto <= 100))
      return toast.error("Informe um desconto entre 1% e 100%.");
    const pisoN = num(piso);
    if (pisoN < 0 || pisoN >= 100) return toast.error("A margem mínima deve estar entre 0% e 99%.");
    const row: any = {
      tenant_id: tenantId,
      tipo,
      desconto_percent: desconto,
      margem_piso_percent: pisoN,
    };
    if (tipo === "valor") {
      const min = Math.round(num(valor) * 100);
      if (min <= 0) return toast.error("Informe o valor mínimo da compra.");
      row.valor_minimo = min;
      row.nome = `${desconto}% acima de ${brl(min)}`;
    } else {
      const q = Math.round(num(qtd));
      if (q < 2) return toast.error("Informe 2 peças ou mais.");
      row.qtd_minima = q;
      row.nome = `Leve ${q}, ${desconto}% na mais barata`;
    }
    const { error } = await supabase.from("ofertas_pdv" as any).insert(row);
    if (error) return toast.error(error.message);
    setValor("");
    refresh();
    toast.success("Oferta cadastrada");
  };

  const alternar = async (o: OfertaPdvRow) => {
    const { error } = await supabase
      .from("ofertas_pdv" as any)
      .update({ ativo: !o.ativo } as any)
      .eq("id", o.id);
    if (error) return toast.error(error.message);
    refresh();
  };
  const remover = async (id: string) => {
    const { error } = await supabase
      .from("ofertas_pdv" as any)
      .delete()
      .eq("id", id);
    if (error) return toast.error(error.message);
    refresh();
  };

  const itens = lista.data ?? [];
  return (
    <V2Card title="Ofertas para vender mais">
      <div className="space-y-3 text-sm">
        <p className="text-[13px] text-[#667085]">
          No PDV, a vendedora vê quanto falta para a cliente ganhar o desconto e aplica com um
          toque. O desconto nunca deixa a peça abaixo do custo mais a margem mínima que a senhora
          definir. Peças sem preço de compra cadastrado não recebem desconto.
        </p>
        {itens.length === 0 && (
          <p className="text-[#667085]">
            Nenhuma oferta cadastrada. Ex.: compras a partir de R$ 200 ganham 10% de desconto.
          </p>
        )}
        {itens.map((o) => (
          <div
            key={o.id}
            className="flex items-center justify-between gap-3 border-b border-[#EAECF0] pb-2.5"
          >
            <span className="min-w-0">
              <b className="block break-words sm:truncate text-[#101828]">{descreverOferta(o)}</b>
              <span className="text-[12px] text-[#667085]">
                margem mínima de {o.margem_piso_percent}% sobre o custo
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-3">
              <Pill tone={o.ativo ? "green" : "gray"}>{o.ativo ? "Ativa" : "Pausada"}</Pill>
              <Switch checked={o.ativo} onCheckedChange={() => alternar(o)} />
              <button
                type="button"
                className="text-[13px] text-[#B42318] hover:underline"
                onClick={() => remover(o.id)}
              >
                Remover
              </button>
            </span>
          </div>
        ))}
        <div className="flex flex-wrap items-end gap-2 pt-1">
          <label className="text-[12px] text-[#667085]">
            Tipo
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value as "valor" | "quantidade")}
              className="mt-1 block h-9 rounded-md border border-[#D0D5DD] bg-white px-2 text-sm text-[#101828]"
            >
              <option value="valor">Por valor da compra</option>
              <option value="quantidade">Por quantidade de peças</option>
            </select>
          </label>
          {tipo === "valor" ? (
            <label className="text-[12px] text-[#667085]">
              Compra mínima (R$)
              <Input
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                placeholder="200"
                className="mt-1 h-9 w-32"
              />
            </label>
          ) : (
            <label className="text-[12px] text-[#667085]">
              A cada quantas peças
              <Input
                value={qtd}
                onChange={(e) => setQtd(e.target.value)}
                className="mt-1 h-9 w-28"
              />
            </label>
          )}
          <label className="text-[12px] text-[#667085]">
            Desconto (%)
            <Input value={pct} onChange={(e) => setPct(e.target.value)} className="mt-1 h-9 w-24" />
          </label>
          <label className="text-[12px] text-[#667085]">
            Margem mínima (%)
            <Input
              value={piso}
              onChange={(e) => setPiso(e.target.value)}
              className="mt-1 h-9 w-28"
            />
          </label>
          <Button onClick={adicionar} className="h-9 bg-[#1A56DB] hover:bg-[#1A44B4]">
            Adicionar oferta
          </Button>
        </div>
      </div>
    </V2Card>
  );
}

/**
 * VENDY360-DOC — Carteira / Bancos
 * Arquivo: src/routes/app/financeiro/carteira.tsx
 *
 * Contas bancárias e conciliação.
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
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, MessageCircle } from "lucide-react";
import { PageHeader, StatStrip, V2Card, Pill, GridTable } from "@/components/layout/v2";
import { toast } from "sonner";

export const Route = createFileRoute("/app/financeiro/carteira")({ component: CarteiraPage });

function CarteiraPage() {
  const { tenantId } = useTenant();
  const [saldos, setSaldos] = useState<any[]>([]);
  const [movs, setMovs] = useState<any[]>([]);
  const [clientes, setClientes] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [busca, setBusca] = useState("");
  const [parcelas, setParcelas] = useState<any[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [form, setForm] = useState({ cliente_id: "", tipo: "credito", valor: "", motivo: "" });

  async function load() {
    if (!tenantId) return;
    const [s, m, c, pa] = await Promise.all([
      supabase
        .from("credito_cliente")
        .select("*, clientes(nome, telefone)")
        .eq("tenant_id", tenantId)
        .order("updated_at", { ascending: false }),
      supabase
        .from("credito_movimentos")
        .select("*, clientes(nome)")
        .eq("tenant_id", tenantId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("clientes")
        .select("id, nome")
        .eq("tenant_id", tenantId)
        .order("nome")
        .limit(500),
      supabase
        .from("crediario_parcelas")
        .select("id,valor,data_vencimento,numero_parcela,status,clientes(nome,whatsapp)")
        .eq("tenant_id", tenantId)
        .neq("status", "pago")
        .neq("status", "cancelado")
        .order("data_vencimento", { ascending: true })
        .limit(100),
    ]);
    setParcelas(pa.data || []);
    setSaldos(s.data || []);
    setMovs(m.data || []);
    setClientes(c.data || []);
  }
  useEffect(() => {
    load();
  }, [tenantId]);

  async function lancar() {
    if (!tenantId || !form.cliente_id || !form.valor)
      return toast.error("Cliente e valor obrigatórios");
    const valor = Number(form.valor);
    // Movimento
    const { error: e1 } = await supabase.from("credito_movimentos").insert({
      tenant_id: tenantId,
      cliente_id: form.cliente_id,
      tipo: form.tipo,
      valor,
      motivo: form.motivo || null,
    });
    if (e1) return toast.error(e1.message);
    // Upsert saldo
    const atual = saldos.find((s) => s.cliente_id === form.cliente_id);
    const delta = form.tipo === "credito" ? valor : -valor;
    const novoSaldo = (Number(atual?.saldo) || 0) + delta;
    if (novoSaldo < 0) return toast.error("Saldo não pode ficar negativo");
    if (atual) {
      await supabase
        .from("credito_cliente")
        .update({ saldo: novoSaldo, updated_at: new Date().toISOString() })
        .eq("id", atual.id);
    } else {
      await supabase
        .from("credito_cliente")
        .insert({ tenant_id: tenantId, cliente_id: form.cliente_id, saldo: novoSaldo });
    }
    toast.success("Movimento lançado");
    setOpen(false);
    setForm({ cliente_id: "", tipo: "credito", valor: "", motivo: "" });
    load();
  }

  const totalCarteira = saldos.reduce((s, r) => s + Number(r.saldo || 0), 0);
  const ativos = saldos.filter((s) => Number(s.saldo) > 0);
  const filtrados = ativos.filter(
    (s) => !busca || (s.clientes?.nome || "").toLowerCase().includes(busca.toLowerCase()),
  );

  const hoje0 = new Date().setHours(0, 0, 0, 0);
  const linhasP = parcelas.map((p) => {
    const venc = new Date(p.data_vencimento + "T00:00:00");
    const dias = Math.round((venc.getTime() - hoje0) / 86_400_000);
    return { ...p, venc, dias };
  });
  const emAberto = linhasP.reduce((a, p) => a + Number(p.valor || 0), 0);
  const atrasadas = linhasP.filter((p) => p.dias < 0);
  const escolhida = linhasP.find((p) => p.id === sel) ?? atrasadas[0] ?? linhasP[0] ?? null;
  const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const textoCobranca = escolhida
    ? `Oi, ${(escolhida.clientes?.nome || "").split(" ")[0]}! Sua parcela de ${brl(Number(escolhida.valor))} ${escolhida.dias < 0 ? `venceu dia ${escolhida.venc.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}. Se já pagou, pode ignorar.` : `vence dia ${escolhida.venc.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}.`} Quer o PIX?`
    : "";
  const abrirWhats = (p: any, msg: string) => {
    const tel = String(p?.clientes?.whatsapp || "").replace(/\D/g, "");
    if (!tel) return toast.error("Cliente sem WhatsApp cadastrado");
    window.open(
      `https://wa.me/${tel.length <= 11 ? "55" + tel : tel}?text=${encodeURIComponent(msg)}`,
      "_blank",
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Contas e crédito"
        sub="Crediário, parcelas e o crédito que as clientes têm na loja."
        actions={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button
                className="gap-2 h-10 rounded-lg text-white"
                style={{ background: "#1A56DB" }}
              >
                <Plus className="w-4 h-4" /> Lançar movimento
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo movimento</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Cliente</Label>
                  <Select
                    value={form.cliente_id}
                    onValueChange={(v) => setForm((f) => ({ ...f, cliente_id: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Escolha…" />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {clientes.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Tipo</Label>
                    <Select
                      value={form.tipo}
                      onValueChange={(v) => setForm((f) => ({ ...f, tipo: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="credito">Crédito (entrada)</SelectItem>
                        <SelectItem value="debito">Débito (saída)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Valor (R$)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={form.valor}
                      onChange={(e) => setForm((f) => ({ ...f, valor: e.target.value }))}
                    />
                  </div>
                </div>
                <div>
                  <Label>Motivo</Label>
                  <Textarea
                    value={form.motivo}
                    onChange={(e) => setForm((f) => ({ ...f, motivo: e.target.value }))}
                    placeholder="Ex: Devolução troca #1234"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button onClick={lancar}>Lançar</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      <StatStrip
        items={[
          ["Crediário em aberto", brl(emAberto), `${linhasP.length} parcelas`],
          [
            "Atrasadas",
            String(atrasadas.length),
            brl(atrasadas.reduce((a, p) => a + Number(p.valor || 0), 0)),
          ],
          ["Crédito de clientes", brl(totalCarteira), `${ativos.length} carteiras`],
          ["Movimentos de crédito", String(movs.length), "últimos 50"],
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-4 items-start">
        <V2Card title="Quem deve à loja" right={`Crediário · ${brl(emAberto)} em aberto`}>
          <GridTable
            cols={[
              ["Cliente", "1fr"],
              ["Parcela", "80px"],
              ["Valor", "100px"],
              ["Vence", "70px"],
              ["Situação", "120px"],
            ]}
            empty="Ninguém deve à loja."
            onRow={(k) => setSel(k)}
            rows={linhasP.map((p) => ({
              key: p.id,
              cells: [
                <span key="n" className="font-semibold">
                  {p.clientes?.nome ?? "—"}
                </span>,
                `nº ${p.numero_parcela}`,
                brl(Number(p.valor)),
                p.venc.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
                p.dias < 0 ? (
                  <Pill key="s" tone="red">
                    Atrasada {-p.dias} d
                  </Pill>
                ) : p.dias <= 1 ? (
                  <Pill key="s" tone="amber">
                    {p.dias === 0 ? "Vence hoje" : "Vence em 1 dia"}
                  </Pill>
                ) : (
                  <Pill key="s" tone="green">
                    Em dia
                  </Pill>
                ),
              ],
            }))}
          />
        </V2Card>

        <V2Card title="Cobrar pelo WhatsApp">
          {escolhida ? (
            <>
              <div className="p-3 border border-[#E4E7EC] rounded-[10px] text-[13px] text-[#475467]">
                “{textoCobranca}”
              </div>
              <p className="my-3 rounded-lg bg-[#EEF3FF] text-[#1A44B4] text-[13px] p-3">
                A cobrança educada sai sozinha 1 dia antes e 3 dias depois do vencimento.
              </p>
              <Button
                className="w-full h-10 rounded-lg gap-2 text-white"
                style={{ background: "#1A56DB" }}
                onClick={() => abrirWhats(escolhida, textoCobranca)}
              >
                <MessageCircle size={16} /> Cobrar {(escolhida.clientes?.nome || "").split(" ")[0]}
              </Button>
            </>
          ) : (
            <p className="text-sm text-[#667085] py-4 text-center">Nada para cobrar agora.</p>
          )}
          <div className="mt-4 text-[13px] text-[#475467]">
            Crédito de clientes: <b className="text-[#101828]">{brl(totalCarteira)}</b> em{" "}
            {ativos.length} carteiras
          </div>
        </V2Card>
      </div>

      <V2Card
        title="Crédito das clientes"
        right={
          <Input
            placeholder="Buscar cliente…"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="h-9 w-56"
          />
        }
      >
        <GridTable
          cols={[
            ["Cliente", "1fr"],
            ["Telefone", "140px"],
            ["Saldo", "110px"],
            ["Atualizado", "110px"],
          ]}
          empty="Nenhuma cliente com saldo."
          rows={filtrados.map((s) => ({
            key: s.id,
            cells: [
              <span key="n" className="font-semibold">
                {s.clientes?.nome ?? "—"}
              </span>,
              s.clientes?.telefone ?? "—",
              brl(Number(s.saldo)),
              new Date(s.updated_at).toLocaleDateString("pt-BR"),
            ],
          }))}
        />
      </V2Card>

      <V2Card title="Últimos movimentos">
        <GridTable
          cols={[
            ["Data", "120px"],
            ["Cliente", "1fr"],
            ["Tipo", "90px"],
            ["Valor", "110px"],
            ["Motivo", "1fr"],
          ]}
          empty="Sem movimentos."
          rows={movs.map((m) => ({
            key: m.id,
            cells: [
              new Date(m.created_at).toLocaleDateString("pt-BR"),
              m.clientes?.nome ?? "—",
              <Pill key="t" tone={m.tipo === "credito" ? "green" : "red"}>
                {m.tipo === "credito" ? "Crédito" : "Débito"}
              </Pill>,
              `${m.tipo === "credito" ? "+" : "−"} ${brl(Number(m.valor))}`,
              m.motivo ?? "—",
            ],
          }))}
        />
      </V2Card>
    </div>
  );
}

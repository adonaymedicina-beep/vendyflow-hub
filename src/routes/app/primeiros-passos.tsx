/**
 * Primeiro uso — checklist de 6 passos (prancha "PrimeiroUso").
 * Cada passo se marca sozinho com os dados reais e leva à tela certa.
 */
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { IconCheck } from "@tabler/icons-react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/layout/v2";
import { usePrimeirosPassos, type PassoId } from "@/hooks/use-primeiros-passos";

export const Route = createFileRoute("/app/primeiros-passos")({ component: PrimeirosPassos });

function PrimeirosPassos() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { tenantId } = useTenant();
  const { data: passos = [], isLoading } = usePrimeirosPassos();
  const [pixOpen, setPixOpen] = useState(false);
  const [pix, setPix] = useState("");
  const [salvando, setSalvando] = useState(false);

  const feitos = passos.filter((p) => p.feito).length;
  const total = passos.length || 6;
  const primeiroPendente = passos.find((p) => !p.feito)?.id;

  const ir = (id: PassoId) => {
    const dest: Record<Exclude<PassoId, "pix">, string> = {
      loja: "/app/configuracoes",
      clientes: "/app/importacao",
      produtos: "/app/produtos/novo",
      whatsapp: "/app/configuracoes",
      meta: "/app/metas",
    };
    if (id === "pix") return setPixOpen(true);
    navigate({ to: dest[id] as never });
  };

  const salvarPix = async () => {
    if (!pix.trim()) return toast.error("Digite a chave PIX.");
    setSalvando(true);
    try {
      const { data: t } = await supabase
        .from("tenants")
        .select("settings, store_name, address")
        .eq("id", tenantId!)
        .maybeSingle();
      const atual = ((t?.settings as any)?.pix ?? {}) as { nome?: string; cidade?: string };
      const nome = (atual.nome || t?.store_name || "Loja").toString().slice(0, 25);
      const cidade = (atual.cidade || (t?.address as any)?.cidade || "Brasil")
        .toString()
        .slice(0, 15);
      const { error } = await supabase.rpc("set_pix_config", {
        _tenant: tenantId!,
        _chave: pix.trim(),
        _nome: nome,
        _cidade: cidade,
      });
      if (error) throw error;
      toast.success("Chave PIX salva.");
      setPixOpen(false);
      qc.invalidateQueries({ queryKey: ["primeiros-passos"] });
    } catch (e: any) {
      toast.error(e?.message || "Não foi possível salvar.");
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vamos deixar a loja pronta"
        sub="Seis passos curtos. Você pode parar e continuar depois."
        actions={
          <Button
            variant="outline"
            className="h-10 rounded-lg"
            onClick={() => navigate({ to: "/app/hoje" as never })}
          >
            Pular por enquanto
          </Button>
        }
      />

      <div className="mx-auto max-w-[720px] space-y-4">
        <div className="rounded-xl border border-[#E4E7EC] bg-white p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <span className="text-lg font-semibold text-[#101828]">
              {feitos} de {total} passos concluídos
            </span>
            <span className="text-sm text-[#667085]">
              {feitos === total ? "tudo pronto" : "falta pouco"}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#EAECF0]">
            <div
              className="h-full rounded-full bg-[#1A56DB] transition-all"
              style={{ width: `${(feitos / total) * 100}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-[#E4E7EC] bg-white px-5 py-2">
          {isLoading && <p className="py-6 text-center text-sm text-[#667085]">Carregando…</p>}
          {passos.map((p) => (
            <div
              key={p.id}
              className="flex items-center gap-3.5 border-b border-[#EAECF0] py-3.5 last:border-0"
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                  p.feito ? "bg-[#12B76A] text-white" : "border-2 border-[#D0D5DD]"
                }`}
              >
                {p.feito && <IconCheck size={16} stroke={3} />}
              </span>
              <div className="min-w-0 flex-1">
                <div
                  className={`font-semibold ${p.feito ? "text-[#475467] line-through" : "text-[#101828]"}`}
                >
                  {p.titulo}
                </div>
                <div className="text-[13px] text-[#667085]">{p.desc}</div>
              </div>
              {p.feito ? (
                <span className="text-[13px] text-[#667085]">Concluído</span>
              ) : (
                <Button
                  size="sm"
                  variant={p.id === primeiroPendente ? "default" : "outline"}
                  className="h-9 rounded-lg"
                  onClick={() => ir(p.id)}
                >
                  Fazer agora
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>

      <Dialog open={pixOpen} onOpenChange={setPixOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Chave PIX da loja</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-[#475467]">
            Usada para gerar o QR Code de cobrança no PDV. Pode ser CPF/CNPJ, e-mail, telefone ou
            chave aleatória.
          </p>
          <Input
            value={pix}
            onChange={(e) => setPix(e.target.value)}
            placeholder="Sua chave PIX"
            className="h-11"
          />
          <Button onClick={salvarPix} disabled={salvando} className="h-10">
            {salvando ? "Salvando…" : "Salvar chave"}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

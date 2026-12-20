/**
 * Configuração da chave PIX da loja (usada no PDV e pela Lu Bot).
 */
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PixConfigCard() {
  const { tenantId, tenant } = useTenant();
  const qc = useQueryClient();
  const atual =
    (tenant as { settings?: { pix?: { chave?: string; nome?: string; cidade?: string } } } | null)
      ?.settings?.pix ?? {};
  const [chave, setChave] = useState("");
  const [nome, setNome] = useState("");
  const [cidade, setCidade] = useState("");
  useEffect(() => {
    setChave(atual.chave ?? "");
    setNome(atual.nome ?? "");
    setCidade(atual.cidade ?? "");
  }, [atual.chave, atual.nome, atual.cidade]);

  async function salvar() {
    if (!tenantId) return;
    const { error } = await supabase.rpc("set_pix_config", {
      _tenant: tenantId,
      _chave: chave.trim(),
      _nome: nome.trim(),
      _cidade: cidade.trim(),
    });
    if (error) return toast.error("Não foi possível salvar");
    toast.success("Chave PIX salva");
    qc.invalidateQueries({ queryKey: ["tenant"] });
  }
  return (
    <div className="bg-white border border-[#E4E7EC] rounded-xl p-5 space-y-3">
      <div>
        <h2 className="text-[15px] font-semibold text-[#101828]">Receber pagamentos</h2>
        <p className="text-sm text-[#7B7B8A]">
          Usada para gerar o QR Code no PDV e o PIX enviado pela Lu Bot.
        </p>
      </div>
      <div className="grid md:grid-cols-3 gap-2">
        <Input
          placeholder="Chave PIX (CPF/CNPJ, e-mail, celular ou aleatória)"
          value={chave}
          onChange={(e) => setChave(e.target.value)}
        />
        <Input
          placeholder="Nome do recebedor"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
        <Input placeholder="Cidade" value={cidade} onChange={(e) => setCidade(e.target.value)} />
      </div>
      <Button onClick={salvar} className="bg-[#1A56DB] hover:bg-[#1A44B4]">
        Salvar PIX
      </Button>
    </div>
  );
}

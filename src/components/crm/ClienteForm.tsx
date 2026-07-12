/**
 * VENDY360-DOC — Formulário de Cliente
 * Arquivo: src/components/crm/ClienteForm.tsx
 *
 * Cria/edita ficha de cliente com contato, endereço e tags.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import { useState } from "react";
import { useTenant } from "@/hooks/use-tenant";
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
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ClienteFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function ClienteForm({ open, onOpenChange, onSuccess }: ClienteFormProps) {
  const { tenantId } = useTenant();
  const [loading, setLoading] = useState(false);

  const [nome, setNome] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [documento, setDocumento] = useState("");
  const [dataNascimento, setDataNascimento] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenantId) return;

    setLoading(true);
    try {
      const { error } = await supabase.from("clientes").insert({
        tenant_id: tenantId,
        nome,
        whatsapp,
        email,
        documento,
        data_nascimento: dataNascimento || null,
      });

      if (error) throw error;

      toast.success("Cliente cadastrado com sucesso!");
      onOpenChange(false);
      onSuccess();

      // Reset
      setNome("");
      setWhatsapp("");
      setEmail("");
      setDocumento("");
      setDataNascimento("");
    } catch (error: any) {
      toast.error(error.message || "Erro ao cadastrar cliente");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 overflow-hidden rounded-[32px] border-none shadow-2xl">
        <DialogHeader className="p-8 pb-0">
          <DialogTitle className="text-2xl font-black text-slate-900">Novo Cliente</DialogTitle>
          <DialogDescription className="font-bold text-slate-500">
            Cadastre um novo cliente para acompanhar seu histórico e fidelidade.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <ScrollArea className="max-h-[70vh] p-8 pt-6">
            <div className="space-y-6">
              <div className="space-y-2">
                <Label
                  htmlFor="cli-nome"
                  className="text-xs font-black uppercase tracking-widest text-slate-400"
                >
                  Nome Completo
                </Label>
                <Input
                  id="cli-nome"
                  required
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex: Maria Silva"
                  className="h-12 bg-slate-50 border-none font-bold rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="cli-whatsapp"
                    className="text-xs font-black uppercase tracking-widest text-slate-400"
                  >
                    WhatsApp
                  </Label>
                  <Input
                    id="cli-whatsapp"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="(00) 00000-0000"
                    className="h-12 bg-slate-50 border-none font-bold rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="cli-doc"
                    className="text-xs font-black uppercase tracking-widest text-slate-400"
                  >
                    CPF / CNPJ
                  </Label>
                  <Input
                    id="cli-doc"
                    value={documento}
                    onChange={(e) => setDocumento(e.target.value)}
                    placeholder="000.000.000-00"
                    className="h-12 bg-slate-50 border-none font-bold rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="cli-email"
                  className="text-xs font-black uppercase tracking-widest text-slate-400"
                >
                  E-mail
                </Label>
                <Input
                  id="cli-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maria@exemplo.com"
                  className="h-12 bg-slate-50 border-none font-bold rounded-xl"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="cli-nasc"
                  className="text-xs font-black uppercase tracking-widest text-slate-400"
                >
                  Data de Nascimento
                </Label>
                <Input
                  id="cli-nasc"
                  type="date"
                  value={dataNascimento}
                  onChange={(e) => setDataNascimento(e.target.value)}
                  className="h-12 bg-slate-50 border-none font-bold rounded-xl"
                />
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="p-8 bg-slate-50/50 border-t border-slate-50">
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="font-black text-slate-500"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-blue-600 hover:bg-blue-700 text-white font-black h-12 px-8 rounded-xl shadow-lg shadow-blue-100"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Salvar Cliente"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

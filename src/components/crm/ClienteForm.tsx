/**
 * VENDY360-DOC — Formulário de Cliente
 * Arquivo: src/components/crm/ClienteForm.tsx
 *
 * Cria/edita ficha de cliente com contato, endereço e tags.
 * Piloto de validação Zod + react-hook-form.
 */

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import {
  clienteSchema,
  formatarDocumento,
  formatarTelefone,
  soDigitosExport as soDigitos,
  type ClienteInput,
} from "@/lib/validators/cliente";
import { z } from "zod";

interface ClienteFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

// Schema local acrescenta data_nascimento, que não faz parte do contrato base.
const formSchema = clienteSchema.extend({
  data_nascimento: z.string().optional().or(z.literal("")),
  // Datas especiais usadas pelas automações de aniversário (guardadas em clientes.metadata)
  parceiro_nome: z.string().max(80).optional().or(z.literal("")),
  parceiro_nascimento: z.string().optional().or(z.literal("")),
  data_casamento: z.string().optional().or(z.literal("")),
  data_namoro: z.string().optional().or(z.literal("")),
});
type FormValues = ClienteInput & {
  data_nascimento?: string;
  parceiro_nome?: string;
  parceiro_nascimento?: string;
  data_casamento?: string;
  data_namoro?: string;
};

const empty: FormValues = {
  nome: "",
  documento: "",
  email: "",
  whatsapp: "",
  data_nascimento: "",
  parceiro_nome: "",
  parceiro_nascimento: "",
  data_casamento: "",
  data_namoro: "",
};

export function ClienteForm({ open, onOpenChange, onSuccess }: ClienteFormProps) {
  const { tenantId } = useTenant();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    mode: "onBlur",
    defaultValues: empty,
  });

  const documentoValue = watch("documento") ?? "";
  const whatsappValue = watch("whatsapp") ?? "";

  const onSubmit = async (values: FormValues) => {
    if (!tenantId) return;
    setLoading(true);
    try {
      const documento = values.documento ? soDigitos(values.documento) : null;
      const whatsapp = values.whatsapp ? soDigitos(values.whatsapp) : null;
      const email = values.email && values.email.trim() ? values.email.trim() : null;

      const { error } = await supabase.from("clientes").insert({
        tenant_id: tenantId,
        nome: values.nome.trim(),
        whatsapp,
        email,
        documento,
        data_nascimento: values.data_nascimento || null,
        metadata: Object.fromEntries(
          (
            [
              ["parceiro_nome", values.parceiro_nome?.trim()],
              ["parceiro_nascimento", values.parceiro_nascimento],
              ["data_casamento", values.data_casamento],
              ["data_namoro", values.data_namoro],
            ] as const
          ).filter(([, v]) => !!v),
        ),
      } as any);

      if (error) throw error;

      toast.success("Cliente cadastrado com sucesso!");
      onOpenChange(false);
      onSuccess();
      reset(empty);
    } catch (error: any) {
      toast.error(error.message || "Erro ao cadastrar cliente");
    } finally {
      setLoading(false);
    }
  };

  const errClass = "text-xs font-bold text-red-500 mt-1";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0 overflow-hidden rounded-[32px] border-none shadow-2xl">
        <DialogHeader className="p-8 pb-0">
          <DialogTitle className="text-2xl font-black text-slate-900">Novo Cliente</DialogTitle>
          <DialogDescription className="font-bold text-slate-500">
            Cadastre um novo cliente para acompanhar seu histórico e fidelidade.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)}>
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
                  {...register("nome")}
                  placeholder="Ex: Maria Silva"
                  className="h-12 bg-slate-50 border-none font-bold rounded-xl"
                />
                {errors.nome && <p className={errClass}>{errors.nome.message}</p>}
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
                    value={formatarTelefone(whatsappValue)}
                    onChange={(e) =>
                      setValue("whatsapp", e.target.value, { shouldValidate: false })
                    }
                    onBlur={(e) => setValue("whatsapp", e.target.value, { shouldValidate: true })}
                    placeholder="(00) 00000-0000"
                    inputMode="tel"
                    className="h-12 bg-slate-50 border-none font-bold rounded-xl"
                  />
                  {errors.whatsapp && <p className={errClass}>{errors.whatsapp.message}</p>}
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
                    value={formatarDocumento(documentoValue)}
                    onChange={(e) =>
                      setValue("documento", e.target.value, { shouldValidate: false })
                    }
                    onBlur={(e) => setValue("documento", e.target.value, { shouldValidate: true })}
                    placeholder="000.000.000-00"
                    inputMode="numeric"
                    className="h-12 bg-slate-50 border-none font-bold rounded-xl"
                  />
                  {errors.documento && <p className={errClass}>{errors.documento.message}</p>}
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
                  {...register("email")}
                  placeholder="maria@exemplo.com"
                  className="h-12 bg-slate-50 border-none font-bold rounded-xl"
                />
                {errors.email && <p className={errClass}>{errors.email.message}</p>}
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
                  {...register("data_nascimento")}
                  className="h-12 bg-slate-50 border-none font-bold rounded-xl"
                />
              </div>
              {(
                [
                  ["parceiro_nome", "Nome do parceiro(a)", "text"],
                  ["parceiro_nascimento", "Aniversário do parceiro(a)", "date"],
                  ["data_casamento", "Data de casamento", "date"],
                  ["data_namoro", "Data de namoro", "date"],
                ] as const
              ).map(([campo, rotulo, tipo]) => (
                <div className="space-y-2" key={campo}>
                  <Label
                    htmlFor={`cli-${campo}`}
                    className="text-xs font-black uppercase tracking-widest text-slate-400"
                  >
                    {rotulo}
                  </Label>
                  <Input
                    id={`cli-${campo}`}
                    type={tipo}
                    {...register(campo)}
                    className="h-12 bg-slate-50 border-none font-bold rounded-xl"
                  />
                </div>
              ))}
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

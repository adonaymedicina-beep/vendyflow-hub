/**
 * VENDY360 — Configuração geral
 * src/routes/app/configuracoes.tsx
 *
 * Perfil da loja, endereço e segurança (redefinir senha).
 * As demais áreas (Equipe, Lojas, Descontos, Importação, Notas, Backups,
 * Cancelamento) agora são itens próprios no grupo Configurações do menu.
 */

import { PixConfigCard } from "@/components/app/PixConfigCard";
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { IconBuildingStore, IconMapPin, IconLock, IconInfoCircle } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTenant } from "@/hooks/use-tenant";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export const Route = createFileRoute("/app/configuracoes/")({ component: Configuracoes });

type FormState = {
  store_name: string;
  document: string;
  whatsapp_phone: string;
  rua: string;
  numero: string;
  bairro: string;
  cidade: string;
  uf: string;
  cep: string;
};
const EMPTY: FormState = {
  store_name: "",
  document: "",
  whatsapp_phone: "",
  rua: "",
  numero: "",
  bairro: "",
  cidade: "",
  uf: "",
  cep: "",
};

function Configuracoes() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>(EMPTY);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const { data: tenantFull } = useQuery({
    queryKey: ["tenant-full", tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data, error } = await supabase
        .from("tenants")
        .select("store_name, document, whatsapp_phone, address")
        .eq("id", tenantId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!tenantId,
  });

  useEffect(() => {
    if (!tenantFull) return;
    const addr = (tenantFull.address ?? {}) as Record<string, string>;
    setForm({
      store_name: tenantFull.store_name ?? "",
      document: tenantFull.document ?? "",
      whatsapp_phone: tenantFull.whatsapp_phone ?? "",
      rua: addr.rua ?? "",
      numero: addr.numero ?? "",
      bairro: addr.bairro ?? "",
      cidade: addr.cidade ?? "",
      uf: addr.uf ?? "",
      cep: addr.cep ?? "",
    });
  }, [tenantFull]);

  const save = useMutation({
    mutationFn: async () => {
      if (!tenantId) throw new Error("Tenant não encontrado");
      if (!form.store_name || form.store_name.trim().length < 2) {
        throw new Error("Nome comercial deve ter ao menos 2 caracteres");
      }
      const { error } = await supabase
        .from("tenants")
        .update({
          store_name: form.store_name.trim(),
          document: form.document || null,
          whatsapp_phone: form.whatsapp_phone || null,
          address: {
            rua: form.rua,
            numero: form.numero,
            bairro: form.bairro,
            cidade: form.cidade,
            uf: form.uf,
            cep: form.cep,
          },
        })
        .eq("id", tenantId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Dados da loja salvos com sucesso");
      qc.invalidateQueries({ queryKey: ["tenant-full", tenantId] });
      qc.invalidateQueries({ queryKey: ["tenant"] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao salvar"),
  });

  const set = <K extends keyof FormState>(k: K, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const redefinirSenha = async () => {
    if (pw.length < 8) {
      toast.error("A nova senha deve ter ao menos 8 caracteres");
      return;
    }
    if (pw !== pw2) {
      toast.error("As senhas não conferem");
      return;
    }
    setSavingPw(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: pw });
      if (error) throw error;
      toast.success("Senha redefinida com sucesso");
      setPw("");
      setPw2("");
    } catch (e: any) {
      toast.error(e?.message ?? "Não foi possível redefinir a senha");
    } finally {
      setSavingPw(false);
    }
  };

  const inputCls = "h-[42px] rounded-[10px] border-[#E7E7EC] text-sm";
  const labelCls = "block text-xs font-medium text-[#7B7B8A] mb-1.5";

  return (
    <div className="max-w-[920px] mx-auto space-y-[18px] animate-in fade-in duration-300">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1A1A2E]">Configuração geral</h1>
        <p className="text-sm text-[#7B7B8A] mt-1">
          Perfil da loja, endereço e segurança da sua conta.
        </p>
      </div>

      <PixConfigCard />

      {/* Perfil da loja */}
      <div className="bg-white border border-[#E7E7EC] rounded-[14px] overflow-hidden">
        <div className="flex items-center gap-2.5 px-[22px] py-4 border-b border-[#E7E7EC]">
          <span className="w-8 h-8 rounded-[9px] bg-[#EEF3FF] text-[#1A56DB] flex items-center justify-center">
            <IconBuildingStore className="w-[17px] h-[17px]" stroke={1.8} />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[#1A1A2E]">Perfil da loja</h3>
            <p className="text-xs text-[#7B7B8A]">
              Dados que aparecem em recibos, etiquetas e notas.
            </p>
          </div>
        </div>
        <div className="p-[22px] grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Nome comercial</label>
            <Input
              value={form.store_name}
              onChange={(e) => set("store_name", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>CNPJ / CPF</label>
            <Input
              value={form.document}
              onChange={(e) => set("document", e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>WhatsApp de contato</label>
            <Input
              value={form.whatsapp_phone}
              onChange={(e) => set("whatsapp_phone", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </div>

      {/* Endereço */}
      <div className="bg-white border border-[#E7E7EC] rounded-[14px] overflow-hidden">
        <div className="flex items-center gap-2.5 px-[22px] py-4 border-b border-[#E7E7EC]">
          <span className="w-8 h-8 rounded-[9px] bg-[#EEF3FF] text-[#1A56DB] flex items-center justify-center">
            <IconMapPin className="w-[17px] h-[17px]" stroke={1.8} />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[#1A1A2E]">Endereço</h3>
            <p className="text-xs text-[#7B7B8A]">Localização usada em documentos e no catálogo.</p>
          </div>
        </div>
        <div className="p-[22px] grid grid-cols-2 md:grid-cols-6 gap-4">
          <div className="col-span-2 md:col-span-3">
            <label className={labelCls}>Rua</label>
            <Input
              value={form.rua}
              onChange={(e) => set("rua", e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="md:col-span-1">
            <label className={labelCls}>Número</label>
            <Input
              value={form.numero}
              onChange={(e) => set("numero", e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="col-span-2 md:col-span-2">
            <label className={labelCls}>Bairro</label>
            <Input
              value={form.bairro}
              onChange={(e) => set("bairro", e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="col-span-2 md:col-span-3">
            <label className={labelCls}>Cidade</label>
            <Input
              value={form.cidade}
              onChange={(e) => set("cidade", e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="md:col-span-1">
            <label className={labelCls}>UF</label>
            <Input
              value={form.uf}
              onChange={(e) => set("uf", e.target.value)}
              maxLength={2}
              className={inputCls}
            />
          </div>
          <div className="col-span-2 md:col-span-2">
            <label className={labelCls}>CEP</label>
            <Input
              value={form.cep}
              onChange={(e) => set("cep", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        <div className="flex justify-end px-[22px] py-4 bg-[#FBFBFD] border-t border-[#E7E7EC]">
          <Button
            onClick={() => save.mutate()}
            disabled={save.isPending}
            className="h-[42px] rounded-[10px] bg-[#1A56DB] hover:bg-[#4335d6] text-white font-semibold px-[18px]"
          >
            {save.isPending ? "Salvando..." : "Salvar alterações"}
          </Button>
        </div>
      </div>

      {/* Segurança / redefinir senha */}
      <div className="bg-white border border-[#E7E7EC] rounded-[14px] overflow-hidden">
        <div className="flex items-center gap-2.5 px-[22px] py-4 border-b border-[#E7E7EC]">
          <span className="w-8 h-8 rounded-[9px] bg-[#EEF3FF] text-[#1A56DB] flex items-center justify-center">
            <IconLock className="w-[17px] h-[17px]" stroke={1.8} />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[#1A1A2E]">Segurança</h3>
            <p className="text-xs text-[#7B7B8A]">Redefina a senha de acesso da sua conta.</p>
          </div>
        </div>
        <div className="p-[22px]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Nova senha</label>
              <Input
                type="password"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                className={inputCls}
                placeholder="Mínimo 8 caracteres"
              />
            </div>
            <div>
              <label className={labelCls}>Confirmar nova senha</label>
              <Input
                type="password"
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
          <div className="flex items-start gap-2 mt-4 rounded-[10px] bg-[#EEF7F3] border border-[#CFE9DF] text-[#0F6E56] px-3.5 py-3 text-xs">
            <IconInfoCircle className="w-4 h-4 shrink-0 mt-0.5" stroke={1.8} />
            <span>Use pelo menos 8 caracteres. Você continuará logado após a troca.</span>
          </div>
        </div>
        <div className="flex justify-end gap-2.5 px-[22px] py-4 bg-[#FBFBFD] border-t border-[#E7E7EC]">
          <Button
            variant="ghost"
            onClick={() => {
              setPw("");
              setPw2("");
            }}
            className="h-[42px] rounded-[10px] border border-[#E7E7EC] bg-white text-[#1A1A2E] font-semibold px-[18px] hover:bg-[#F6F6F9]"
          >
            Cancelar
          </Button>
          <Button
            onClick={redefinirSenha}
            disabled={savingPw}
            className="h-[42px] rounded-[10px] bg-[#1A56DB] hover:bg-[#4335d6] text-white font-semibold px-[18px]"
          >
            {savingPw ? "Salvando..." : "Redefinir senha"}
          </Button>
        </div>
      </div>
    </div>
  );
}

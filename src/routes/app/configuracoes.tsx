/**
 * VENDY360-DOC — Configurações (Hub)
 * Arquivo: src/routes/app/configuracoes.tsx
 *
 * Hub central da Administração: agrupa Geral, Equipe, Lojas, Importação,
 * Limites de Desconto e Cancelar Assinatura em uma única página.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Settings, Store, CreditCard, ShieldCheck, Users, Database,
  Percent, XCircle, ChevronRight, Globe, Image as ImageIcon, Loader2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTenant } from "@/hooks/use-tenant";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export const Route = createFileRoute("/app/configuracoes")({ component: Configuracoes });

const SECOES = [
  { key: "equipe", titulo: "Equipe", desc: "Usuários, cargos e permissões", href: "/app/equipe", icon: Users, cor: "bg-blue-50 text-blue-600" },
  { key: "lojas", titulo: "Lojas", desc: "Filiais, endereços e multi-loja", href: "/app/configuracoes/lojas", icon: Store, cor: "bg-purple-50 text-purple-600" },
  { key: "assistente", titulo: "Assistente Lu", desc: "O que a Lu mostra ao abrir o chat", href: "/app/configuracoes/assistente", icon: Settings, cor: "bg-violet-50 text-violet-600" },
  { key: "importacao", titulo: "Importação", desc: "Migrar clientes, produtos e estoque via planilha", href: "/app/importacao", icon: Database, cor: "bg-emerald-50 text-emerald-600" },
  { key: "descontos", titulo: "Limites de Desconto", desc: "Teto de desconto por cargo no PDV", href: "/app/configuracoes/descontos", icon: Percent, cor: "bg-amber-50 text-amber-600" },
  { key: "cancelamento", titulo: "Cancelar Assinatura", desc: "Encerrar plano com feedback", href: "/app/configuracoes/cancelamento", icon: XCircle, cor: "bg-red-50 text-red-600" },
] as const;

type FormState = {
  store_name: string; document: string; whatsapp_phone: string;
  rua: string; numero: string; bairro: string; cidade: string; cep: string;
};
const EMPTY: FormState = { store_name: "", document: "", whatsapp_phone: "", rua: "", numero: "", bairro: "", cidade: "", cep: "" };

function Configuracoes() {
  const [tab, setTab] = useState("geral");
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>(EMPTY);

  const { data: tenantFull, isLoading } = useQuery({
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
      rua: addr.rua ?? "", numero: addr.numero ?? "", bairro: addr.bairro ?? "",
      cidade: addr.cidade ?? "", cep: addr.cep ?? "",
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
          address: { rua: form.rua, numero: form.numero, bairro: form.bairro, cidade: form.cidade, cep: form.cep },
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

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-600">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Configurações</h1>
            <p className="text-slate-500 font-bold text-sm">Central de administração do seu negócio</p>
          </div>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-8">
        <TabsList className="bg-white p-1 rounded-2xl shadow-sm border border-slate-100 flex flex-wrap h-auto">
          <TabsTrigger value="geral" className="rounded-xl font-bold text-xs uppercase tracking-widest px-6">Geral</TabsTrigger>
          <TabsTrigger value="assinatura" className="rounded-xl font-bold text-xs uppercase tracking-widest px-6">Assinatura</TabsTrigger>
          <TabsTrigger value="modulos" className="rounded-xl font-bold text-xs uppercase tracking-widest px-6">Módulos</TabsTrigger>
        </TabsList>

        {/* ---------------- GERAL ---------------- */}
        <TabsContent value="geral" className="space-y-6 animate-in fade-in duration-300">
          <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
            <h3 className="text-lg font-black mb-8 flex items-center gap-2">
              <Store className="w-5 h-5 text-blue-600" /> Perfil da Loja
            </h3>
            <div className="space-y-6">
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 bg-slate-100 rounded-[24px] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-1 cursor-pointer hover:bg-slate-50 transition-all">
                  <ImageIcon className="w-6 h-6" />
                  <span className="text-[10px] font-black uppercase">Logo</span>
                </div>
                <div className="flex-1">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Nome Comercial</label>
                  <Input placeholder="Minha Loja" value={form.store_name} onChange={(e) => set("store_name", e.target.value)} className="h-12 bg-slate-50 border-none font-bold rounded-xl" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">CNPJ / CPF</label>
                  <Input placeholder="00.000.000/0000-00" value={form.document} onChange={(e) => set("document", e.target.value)} className="h-12 bg-slate-50 border-none font-bold rounded-xl" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">WhatsApp de Contato</label>
                  <Input placeholder="(11) 99999-9999" value={form.whatsapp_phone} onChange={(e) => set("whatsapp_phone", e.target.value)} className="h-12 bg-slate-50 border-none font-bold rounded-xl" />
                </div>
              </div>
            </div>
          </Card>

          <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
            <h3 className="text-lg font-black mb-8 flex items-center gap-2">
              <Globe className="w-5 h-5 text-blue-600" /> Endereço
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2"><label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Rua</label><Input value={form.rua} onChange={(e) => set("rua", e.target.value)} className="h-12 bg-slate-50 border-none font-bold rounded-xl" /></div>
              <div><label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Número</label><Input value={form.numero} onChange={(e) => set("numero", e.target.value)} className="h-12 bg-slate-50 border-none font-bold rounded-xl" /></div>
              <div><label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Bairro</label><Input value={form.bairro} onChange={(e) => set("bairro", e.target.value)} className="h-12 bg-slate-50 border-none font-bold rounded-xl" /></div>
              <div><label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Cidade</label><Input value={form.cidade} onChange={(e) => set("cidade", e.target.value)} className="h-12 bg-slate-50 border-none font-bold rounded-xl" /></div>
              <div><label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">CEP</label><Input value={form.cep} onChange={(e) => set("cep", e.target.value)} className="h-12 bg-slate-50 border-none font-bold rounded-xl" /></div>
            </div>
            <Button
              onClick={() => save.mutate()}
              disabled={save.isPending || isLoading || !tenantId}
              className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-black h-12 rounded-xl"
            >
              {save.isPending ? (<><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Salvando...</>) : "Salvar Alterações"}
            </Button>
          </Card>


          <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-8">
            <h3 className="text-lg font-black mb-6 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" /> Segurança
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <Button variant="outline" className="bg-white/5 border-white/10 hover:bg-white/10 h-12 rounded-xl font-black text-xs uppercase tracking-widest text-white">Trocar Senha</Button>
              <Button variant="outline" className="bg-white/5 border-white/10 hover:bg-white/10 h-12 rounded-xl font-black text-xs uppercase tracking-widest text-white">Ativar 2FA</Button>
            </div>
          </Card>
        </TabsContent>

        {/* ---------------- ASSINATURA ---------------- */}
        <TabsContent value="assinatura" className="space-y-6 animate-in fade-in duration-300">
          <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
            <h3 className="text-lg font-black mb-6 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-blue-600" /> Plano e Cobrança
            </h3>
            <p className="text-sm font-bold text-slate-500 mb-6">Gerencie seu plano, veja faturas e antecipe pagamentos.</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/app/configuracoes/cancelamento">
                <Button variant="ghost" className="h-12 rounded-xl font-black text-xs uppercase tracking-widest text-red-500 hover:bg-red-50">Cancelar Assinatura</Button>
              </Link>
            </div>
          </Card>
        </TabsContent>

        {/* ---------------- MÓDULOS ---------------- */}
        <TabsContent value="modulos" className="animate-in fade-in duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SECOES.map((s) => {
              const Icon = s.icon;
              return (
                <Link key={s.key} to={s.href}>
                  <Card className="border border-slate-100 shadow-sm bg-white rounded-2xl p-6 hover:shadow-md hover:border-blue-200 transition-all cursor-pointer group">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${s.cor}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-black text-slate-900 mb-1 group-hover:text-blue-600 transition">{s.titulo}</h4>
                        <p className="text-xs font-bold text-slate-500">{s.desc}</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition" />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

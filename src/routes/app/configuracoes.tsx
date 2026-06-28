/**
 * VENDY360-DOC — Configurações (Hub)
 * Arquivo: src/routes/app/configuracoes.tsx
 *
 * Hub central da Administração: agrupa Geral, Equipe, Lojas, Importação,
 * Limites de Desconto e Cancelar Assinatura em uma única página.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { IconSettings, IconBuildingStore, IconCreditCard, IconShieldCheck, IconUsers, IconDatabase, IconPercentage, IconCircleX, IconChevronRight, IconWorld, IconPhoto } from "@tabler/icons-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/app/configuracoes")({ component: Configuracoes });

const SECOES = [
  { key: "equipe", titulo: "Equipe", desc: "Usuários, cargos e permissões", href: "/app/equipe", icon: IconUsers, cor: "bg-blue-50 text-blue-600" },
  { key: "lojas", titulo: "Lojas", desc: "Filiais, endereços e multi-loja", href: "/app/configuracoes/lojas", icon: IconBuildingStore, cor: "bg-purple-50 text-purple-600" },
  { key: "importacao", titulo: "Importação", desc: "Migrar clientes, produtos e estoque via planilha", href: "/app/importacao", icon: IconDatabase, cor: "bg-emerald-50 text-emerald-600" },
  { key: "descontos", titulo: "Limites de Desconto", desc: "Teto de desconto por cargo no PDV", href: "/app/configuracoes/descontos", icon: IconPercentage, cor: "bg-amber-50 text-amber-600" },
  { key: "cancelamento", titulo: "Cancelar Assinatura", desc: "Encerrar plano com feedback", href: "/app/configuracoes/cancelamento", icon: IconCircleX, cor: "bg-red-50 text-red-600" },
] as const;

function Configuracoes() {
  const [tab, setTab] = useState("geral");

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-600">
            <IconSettings size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Configurações</h1>
            <p className="text-slate-500 font-semibold text-sm">Central de administração do seu negócio</p>
          </div>
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab} className="space-y-8">
        <TabsList className="bg-white p-1 rounded-2xl shadow-sm border border-slate-100 flex flex-wrap h-auto">
          <TabsTrigger value="geral" className="rounded-xl font-semibold text-xs uppercase tracking-widest px-6">Geral</TabsTrigger>
          <TabsTrigger value="assinatura" className="rounded-xl font-semibold text-xs uppercase tracking-widest px-6">Assinatura</TabsTrigger>
          <TabsTrigger value="modulos" className="rounded-xl font-semibold text-xs uppercase tracking-widest px-6">Módulos</TabsTrigger>
        </TabsList>

        {/* ---------------- GERAL ---------------- */}
        <TabsContent value="geral" className="space-y-6 animate-in fade-in duration-300">
          <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
            <h3 className="text-lg font-semibold mb-8 flex items-center gap-2">
              <IconBuildingStore className="text-blue-600" size={20} /> Perfil da Loja
            </h3>
            <div className="space-y-6">
              <div className="flex items-center gap-6">
                <div className="w-24 h-24 bg-slate-100 rounded-[24px] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-1 cursor-pointer hover:bg-slate-50 transition-all">
                  <IconPhoto size={24} />
                  <span className="text-xs font-semibold uppercase">Logo</span>
                </div>
                <div className="flex-1">
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-2">Nome Comercial</label>
                  <Input placeholder="Minha Loja" className="h-12 bg-slate-50 border-none font-semibold rounded-xl" />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-2">CNPJ / CPF</label>
                  <Input placeholder="00.000.000/0000-00" className="h-12 bg-slate-50 border-none font-semibold rounded-xl" />
                </div>
                <div>
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-2">WhatsApp de Contato</label>
                  <Input placeholder="(11) 99999-9999" className="h-12 bg-slate-50 border-none font-semibold rounded-xl" />
                </div>
              </div>
            </div>
          </Card>

          <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
            <h3 className="text-lg font-semibold mb-8 flex items-center gap-2">
              <IconWorld className="text-blue-600" size={20} /> Endereço
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="md:col-span-2"><label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-2">Rua</label><Input className="h-12 bg-slate-50 border-none font-semibold rounded-xl" /></div>
              <div><label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-2">Número</label><Input className="h-12 bg-slate-50 border-none font-semibold rounded-xl" /></div>
              <div><label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-2">Bairro</label><Input className="h-12 bg-slate-50 border-none font-semibold rounded-xl" /></div>
              <div><label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-2">Cidade</label><Input className="h-12 bg-slate-50 border-none font-semibold rounded-xl" /></div>
              <div><label className="text-xs font-semibold uppercase tracking-widest text-slate-400 block mb-2">CEP</label><Input className="h-12 bg-slate-50 border-none font-semibold rounded-xl" /></div>
            </div>
            <Button className="mt-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold h-12 rounded-xl">Salvar Alterações</Button>
          </Card>

          <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-8">
            <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
              <IconShieldCheck size={20} /> Segurança
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <Button variant="outline" className="bg-white/5 border-white/10 hover:bg-white/10 h-12 rounded-xl font-semibold text-xs uppercase tracking-widest text-white">Trocar Senha</Button>
              <Button variant="outline" className="bg-white/5 border-white/10 hover:bg-white/10 h-12 rounded-xl font-semibold text-xs uppercase tracking-widest text-white">Ativar 2FA</Button>
            </div>
          </Card>
        </TabsContent>

        {/* ---------------- ASSINATURA ---------------- */}
        <TabsContent value="assinatura" className="space-y-6 animate-in fade-in duration-300">
          <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
            <h3 className="text-lg font-semibold mb-6 flex items-center gap-2">
              <IconCreditCard className="text-blue-600" size={20} /> Plano e Cobrança
            </h3>
            <p className="text-sm font-semibold text-slate-500 mb-6">Gerencie seu plano, veja faturas e antecipe pagamentos.</p>
            <div className="flex flex-wrap gap-3">
              <IconLink to="/app/configuracoes/cancelamento">
                <Button variant="ghost" className="h-12 rounded-xl font-semibold text-xs uppercase tracking-widest text-red-500 hover:bg-red-50">Cancelar Assinatura</Button>
              </IconLink>
            </div>
          </Card>
        </TabsContent>

        {/* ---------------- MÓDULOS ---------------- */}
        <TabsContent value="modulos" className="animate-in fade-in duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SECOES.map((s) => {
              const Icon = s.icon;
              return (
                <IconLink key={s.key} to={s.href}>
                  <Card className="border border-slate-100 shadow-sm bg-white rounded-2xl p-6 hover:shadow-md hover:border-blue-200 transition-all cursor-pointer group">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${s.cor}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-slate-900 mb-1 group-hover:text-blue-600 transition">{s.titulo}</h4>
                        <p className="text-xs font-semibold text-slate-500">{s.desc}</p>
                      </div>
                      <IconChevronRight className="text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition" size={20} />
                    </div>
                  </Card>
                </IconLink>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

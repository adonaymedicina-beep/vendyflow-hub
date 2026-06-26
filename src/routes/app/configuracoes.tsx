/**
 * VENDY360-DOC — Configurações — Geral
 * Arquivo: src/routes/app/configuracoes.tsx
 *
 * Layout pai e configurações gerais do tenant.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { 
  Settings, 
  Store, 
  CreditCard, 
  Bell, 
  ShieldCheck, 
  Smartphone, 
  Globe, 
  Image as ImageIcon,
  ChevronRight,
  Lock,
  Zap,
  Palette,
  History as HistoryIcon,
  FileText,
  CheckCircle2
} from "lucide-react";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/configuracoes")({
  component: Configuracoes,
});

function Configuracoes() {
  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-600">
            <Settings className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Configurações</h1>
            <p className="text-slate-500 font-bold text-sm">Personalize sua loja, pagamentos e acessos</p>
          </div>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black h-12 rounded-xl shadow-lg">
          Salvar Alterações
        </Button>
      </div>

      <Tabs defaultValue="geral" className="space-y-8">
        <TabsList className="bg-white p-1 rounded-2xl shadow-sm border border-slate-50">
          <TabsTrigger value="geral" className="rounded-xl font-bold text-xs uppercase tracking-widest px-8">Geral</TabsTrigger>
          <TabsTrigger value="assinatura" className="rounded-xl font-bold text-xs uppercase tracking-widest px-8">Assinatura</TabsTrigger>
          <TabsTrigger value="whatsapp" className="rounded-xl font-bold text-xs uppercase tracking-widest px-8">WhatsApp</TabsTrigger>
          <TabsTrigger value="aparencia" className="rounded-xl font-bold text-xs uppercase tracking-widest px-8">Aparência</TabsTrigger>
        </TabsList>

        <TabsContent value="geral" className="space-y-8 animate-in fade-in zoom-in duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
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
                        <div className="flex-1 space-y-4">
                           <div>
                              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Nome Comercial</label>
                              <Input defaultValue="Minha Boutique Fashion" className="h-12 bg-slate-50 border-none font-bold rounded-xl" />
                           </div>
                        </div>
                     </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                           <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">CNPJ / CPF</label>
                           <Input defaultValue="12.345.678/0001-90" className="h-12 bg-slate-50 border-none font-bold rounded-xl" />
                        </div>
                        <div>
                           <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">WhatsApp de Contato</label>
                           <Input defaultValue="(11) 98888-7777" className="h-12 bg-slate-50 border-none font-bold rounded-xl" />
                        </div>
                     </div>
                  </div>
               </Card>

               <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
                  <h3 className="text-lg font-black mb-8 flex items-center gap-2">
                    <Globe className="w-5 h-5 text-blue-600" /> Endereço
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                     <div className="md:col-span-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Rua / Logradouro</label>
                        <Input defaultValue="Av. Paulista, 1000" className="h-12 bg-slate-50 border-none font-bold rounded-xl" />
                     </div>
                     <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Número</label>
                        <Input defaultValue="Sala 12" className="h-12 bg-slate-50 border-none font-bold rounded-xl" />
                     </div>
                     <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Bairro</label>
                        <Input defaultValue="Bela Vista" className="h-12 bg-slate-50 border-none font-bold rounded-xl" />
                     </div>
                     <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Cidade</label>
                        <Input defaultValue="São Paulo" className="h-12 bg-slate-50 border-none font-bold rounded-xl" />
                     </div>
                     <div>
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">CEP</label>
                        <Input defaultValue="01310-100" className="h-12 bg-slate-50 border-none font-bold rounded-xl" />
                     </div>
                  </div>
               </Card>
            </div>

            <div className="space-y-8">
               <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <ShieldCheck className="w-24 h-24" />
                  </div>
                  <h3 className="text-lg font-black mb-6 relative z-10">Segurança</h3>
                  <div className="space-y-4 relative z-10">
                     <Button variant="outline" className="w-full bg-white/5 border-white/10 hover:bg-white/10 h-12 rounded-xl font-black text-xs uppercase tracking-widest text-white flex justify-between px-4">
                        <span>Trocar Senha</span>
                        <ChevronRight className="w-4 h-4" />
                     </Button>
                     <Button variant="outline" className="w-full bg-white/5 border-white/10 hover:bg-white/10 h-12 rounded-xl font-black text-xs uppercase tracking-widest text-white flex justify-between px-4">
                        <span>Ativar 2FA</span>
                        <Badge className="bg-emerald-500 text-[8px] font-black border-none">NOVO</Badge>
                     </Button>
                  </div>
               </Card>

               <Card className="border-none shadow-sm bg-blue-50 rounded-[32px] p-6 border border-blue-100">
                  <div className="flex items-center gap-3 text-blue-600 mb-4">
                    <Zap className="w-6 h-6" />
                    <h3 className="font-black text-sm uppercase tracking-widest">Suporte VIP</h3>
                  </div>
                  <p className="text-xs font-bold text-blue-700 leading-relaxed">
                    Como cliente <span className="font-black">Profissional</span>, você tem acesso ao suporte prioritário via WhatsApp das 08h às 22h.
                  </p>
                  <Button className="w-full bg-blue-600 hover:bg-blue-700 h-11 rounded-xl font-black text-xs uppercase tracking-widest text-white mt-6 shadow-lg shadow-blue-200">
                    Falar com Suporte
                  </Button>
               </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="assinatura" className="animate-in fade-in zoom-in duration-300">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
                <h3 className="text-lg font-black mb-8 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-blue-600" /> Detalhes do Plano
                </h3>
                <div className="space-y-8">
                  <div className="flex justify-between items-center p-6 bg-slate-50 rounded-[24px] border border-slate-100">
                    <div>
                      <Badge className="bg-blue-600 text-[9px] font-black border-none uppercase mb-2">PLANO ATIVO</Badge>
                      <h4 className="text-2xl font-black text-slate-900">Profissional Mensal</h4>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Próxima renovação: 14/07/2026</p>
                    </div>
                    <div className="text-right">
                      <div className="flex flex-col items-end">
                        <span className="text-3xl font-black text-slate-900">R$ 189,90</span>
                        <div className="flex items-center gap-1 text-[10px] font-black text-emerald-600 uppercase tracking-widest mt-1 bg-emerald-50 px-2 py-1 rounded-full">
                          <Zap className="w-3 h-3" /> Abacatepay PIX
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Recursos do Plano</h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {[
                        "PDV Ilimitado", 
                        "Estoque Inteligente", 
                        "CRM Premium", 
                        "Z-API Própria", 
                        "IA Lu-Bot", 
                        "Multiloja Enterprise",
                        "Backups Diários",
                        "Suporte Prioritário"
                      ].map((f, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm font-bold text-slate-600">
                          <CheckCircle2 className="w-4 h-4 text-emerald-500" /> {f}
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator className="bg-slate-50" />

                  <div className="flex flex-col md:flex-row gap-4">
                    <Button variant="outline" className="flex-1 h-12 rounded-xl font-black text-xs uppercase tracking-widest border-slate-200">Trocar Plano</Button>
                    <Button variant="ghost" className="flex-1 h-12 rounded-xl font-black text-xs uppercase tracking-widest text-red-500 hover:bg-red-50">Cancelar Assinatura</Button>
                  </div>
                </div>
              </Card>

              <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
                <h3 className="text-lg font-black mb-8 flex items-center gap-2">
                  <HistoryIcon className="w-5 h-5 text-blue-600" /> Histórico de Cobranças
                </h3>
                <div className="space-y-4">
                  {[
                    { date: "14/06/2026", status: "Pago", amount: "R$ 189,90", method: "PIX QR Code" },
                    { date: "14/05/2026", status: "Pago", amount: "R$ 189,90", method: "PIX QR Code" },
                    { date: "14/04/2026", status: "Pago", amount: "R$ 189,90", method: "PIX QR Code" },
                  ].map((inv, i) => (
                    <div key={i} className="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-50">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                          <FileText className="w-4 h-4 text-slate-400" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-slate-900">{inv.date}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{inv.method}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-sm font-black text-slate-900">{inv.amount}</span>
                        <Badge className="bg-emerald-100 text-emerald-700 text-[9px] font-black border-none uppercase">{inv.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="border-none shadow-sm bg-emerald-50 rounded-[32px] p-6 border border-emerald-100 relative overflow-hidden">
                <div className="absolute -right-4 -top-4 opacity-5">
                  <Zap className="w-32 h-32 text-emerald-600" />
                </div>
                <div className="flex items-center gap-3 text-emerald-600 mb-4">
                  <Zap className="w-6 h-6" />
                  <h3 className="font-black text-sm uppercase tracking-widest">Renovação Inteligente</h3>
                </div>
                <p className="text-xs font-bold text-emerald-800 leading-relaxed mb-6">
                  Sua assinatura utiliza o <span className="font-black">Abacatepay PIX</span>. No dia do vencimento, você receberá um QR Code via WhatsApp para pagamento instantâneo.
                </p>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-[10px] font-black text-emerald-700 uppercase">
                    <CheckCircle2 className="w-3 h-3" /> Ativação Automática
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-black text-emerald-700 uppercase">
                    <CheckCircle2 className="w-3 h-3" /> Sem Cartão de Crédito
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-black text-emerald-700 uppercase">
                    <CheckCircle2 className="w-3 h-3" /> Notificações no WhatsApp
                  </div>
                </div>
              </Card>

              <Card className="border-none shadow-sm bg-slate-900 text-white rounded-[32px] p-6">
                <h3 className="text-sm font-black mb-4 uppercase tracking-widest">Próxima Fatura</h3>
                <div className="text-center py-4 bg-white/5 rounded-2xl border border-white/10 mb-6">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Vence em 7 dias</p>
                  <p className="text-3xl font-black">R$ 189,90</p>
                </div>
                <Button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black h-12 rounded-xl">
                  Antecipar Pagamento
                </Button>
              </Card>
            </div>
          </div>
        </TabsContent>

      </Tabs>
    </div>
  );
}


import { createFileRoute } from "@tanstack/react-router";
import { 
  Users, 
  Link as LinkIcon, 
  Gift, 
  Copy, 
  CheckCircle2, 
  TrendingUp, 
  MoreVertical,
  History,
  AlertCircle,
  Share2,
  DollarSign,
  ArrowRight
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/indicacoes")({
  component: Indicacoes,
});

function Indicacoes() {
  const [copied, setCopy] = useState(false);
  const referralLink = "vendy360.com.br/r/boutique-fashion-912";

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    setCopy(true);
    toast.success("Link copiado com sucesso!");
    setTimeout(() => setCopy(false), 2000);
  };

  const mockReferrals = [
    { id: 1, loja: "Moda Verão", status: "convertida", data: "10/06/2026", recompensa: "1 mês grátis", ganho: true },
    { id: 2, loja: "Estilo & Cia", status: "pendente", data: "12/06/2026", recompensa: "Aguardando pagamento", ganho: false },
    { id: 3, loja: "Boutique Chic", status: "convertida", data: "05/06/2026", recompensa: "1 mês grátis", ganho: true },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-pink-100 rounded-2xl flex items-center justify-center text-[#FF2D8D]">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Programa de Indicação</h1>
            <p className="text-slate-500 font-bold text-sm">Convide lojistas e ganhe mensalidades grátis</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
           {/* Referral Link Card */}
           <Card className="border-none shadow-sm bg-white rounded-[32px] p-8 border border-slate-50">
              <div className="flex items-center gap-4 mb-8">
                 <div className="w-16 h-16 bg-blue-50 rounded-[24px] flex items-center justify-center text-blue-600">
                    <Share2 className="w-8 h-8" />
                 </div>
                 <div>
                    <h3 className="text-xl font-black text-slate-900">Seu Link Exclusivo</h3>
                    <p className="text-sm font-bold text-slate-400">Compartilhe e ganhe benefícios reais</p>
                 </div>
              </div>
              
              <div className="flex gap-4 p-2 bg-slate-50 rounded-2xl border border-slate-100 mb-8">
                 <div className="flex-1 px-4 py-3 font-bold text-slate-600 truncate">
                    {referralLink}
                 </div>
                 <Button 
                   onClick={handleCopy}
                   className={cn(
                     "h-12 px-8 rounded-xl font-black text-xs uppercase tracking-widest transition-all",
                     copied ? "bg-emerald-500 hover:bg-emerald-600" : "bg-slate-900 hover:bg-slate-800"
                   )}
                 >
                    {copied ? <CheckCircle2 className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                    {copied ? "Copiado" : "Copiar Link"}
                 </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="p-6 bg-pink-50 rounded-[24px] border border-pink-100">
                    <div className="text-[10px] font-black uppercase tracking-widest text-[#FF2D8D] mb-2">Para quem entra</div>
                    <div className="text-2xl font-black text-slate-900">20% de Desconto</div>
                    <p className="text-xs font-bold text-slate-500 mt-1">Válido para a primeira mensalidade de qualquer plano.</p>
                 </div>
                 <div className="p-6 bg-emerald-50 rounded-[24px] border border-emerald-100">
                    <div className="text-[10px] font-black uppercase tracking-widest text-emerald-600 mb-2">Para você</div>
                    <div className="text-2xl font-black text-slate-900">1 Mês Grátis</div>
                    <p className="text-xs font-bold text-slate-500 mt-1">Ganhos ilimitados. Indicou 12? Tem 1 ano grátis.</p>
                 </div>
              </div>
           </Card>

           {/* Referrals History */}
           <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
              <CardHeader className="p-6 border-b border-slate-50">
                 <CardTitle className="text-lg font-black">Histórico de Indicações</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                 <ScrollArea className="h-[400px]">
                    <div className="divide-y divide-slate-50">
                       {mockReferrals.map((r) => (
                         <div key={r.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all">
                            <div className="flex items-center gap-4">
                               <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black">
                                  {r.loja[0]}
                               </div>
                               <div>
                                  <h4 className="font-black text-slate-900">{r.loja}</h4>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Cadastrado em {r.data}</p>
                               </div>
                            </div>
                            <div className="flex items-center gap-8">
                               <div className="text-right">
                                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 mb-1">Status</p>
                                  <Badge className={cn(
                                    "font-black text-[9px] uppercase tracking-widest px-3 py-1 border-none",
                                    r.status === 'convertida' ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'
                                  )}>
                                     {r.status}
                                  </Badge>
                               </div>
                               <div className="text-right">
                                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 mb-1">Recompensa</p>
                                  <p className={cn("text-xs font-black", r.ganho ? "text-emerald-600" : "text-slate-400")}>{r.recompensa}</p>
                               </div>
                            </div>
                         </div>
                       ))}
                    </div>
                 </ScrollArea>
              </CardContent>
           </Card>
        </div>

        <div className="space-y-8">
           {/* Rewards Summary */}
           <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                 <Gift className="w-24 h-24" />
              </div>
              <h3 className="text-lg font-black mb-6 relative z-10 flex items-center gap-2">
                <Gift className="w-5 h-5 text-pink-400" /> Seus Ganhos
              </h3>
              <div className="space-y-4 relative z-10">
                 <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/50 mb-1">Meses Economizados</p>
                    <div className="text-3xl font-black">02 Meses</div>
                    <p className="text-[10px] font-bold text-pink-400 mt-1 uppercase tracking-widest">Total: R$ 379,80</p>
                 </div>
                 <div className="p-4 bg-white/5 rounded-2xl border border-white/10">
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/50 mb-1">Taxa de Conversão</p>
                    <div className="text-3xl font-black">66%</div>
                    <p className="text-[10px] font-bold text-blue-400 mt-1 uppercase tracking-widest">Acima da média (40%)</p>
                 </div>
                 <Separator className="bg-white/10" />
                 <Button className="w-full bg-pink-600 hover:bg-pink-700 h-12 rounded-xl font-black text-xs uppercase tracking-widest shadow-lg shadow-pink-900">
                    Resgatar Créditos <ArrowRight className="w-4 h-4 ml-2" />
                 </Button>
              </div>
           </Card>

           <Card className="border-none shadow-sm bg-white rounded-[32px] p-6 border border-slate-50">
              <div className="flex items-center gap-3 text-blue-600 mb-4">
                 <AlertCircle className="w-6 h-6" />
                 <h3 className="font-black text-sm uppercase tracking-widest">Dica de Sucesso</h3>
              </div>
              <p className="text-xs font-bold text-slate-500 leading-relaxed">
                Lojistas que compartilham o link em <span className="text-slate-900 font-black">grupos de empreendedores</span> no WhatsApp convertem 3x mais.
              </p>
              <div className="mt-6 space-y-3">
                 <Button variant="outline" className="w-full h-11 rounded-xl font-black text-[10px] uppercase tracking-widest border-slate-100 flex items-center justify-center gap-2">
                    <Share2 className="w-4 h-4" /> Whatsapp
                 </Button>
                 <Button variant="outline" className="w-full h-11 rounded-xl font-black text-[10px] uppercase tracking-widest border-slate-100 flex items-center justify-center gap-2">
                    <History className="w-4 h-4" /> Ver Regulamento
                 </Button>
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}

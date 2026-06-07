import { createFileRoute } from "@tanstack/react-router";
import { 
  Users, 
  Gift, 
  Copy, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  Share2,
  TrendingUp,
  History
} from "lucide-react";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/indicacoes")({
  component: Indicacoes,
});

function Indicacoes() {
  const { toast } = useToast();
  const [referralCode] = useState("VENDY88X");
  const referralLink = `vendy360.com.br/r/${referralCode}`;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado!",
      description: "Link de indicação copiado para a área de transferência.",
    });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight text-slate-900">Programa de Indicação</h1>
            <p className="text-slate-500 font-bold text-sm">Indique amigos e ganhe meses grátis</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Main Referral Card */}
          <Card className="border-none shadow-sm bg-white rounded-[32px] p-8 overflow-hidden relative">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <Gift className="w-32 h-32 text-emerald-600" />
            </div>
            
            <div className="relative z-10">
              <h3 className="text-xl font-black mb-2">Seu link de indicação</h3>
              <p className="text-slate-500 font-bold text-sm mb-8">
                Compartilhe este link. Seus amigos ganham 20% de desconto no primeiro mês e você ganha 1 mês grátis!
              </p>

              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Input 
                    value={referralLink} 
                    readOnly 
                    className="h-14 bg-slate-50 border-none font-bold rounded-2xl pr-12 text-slate-600" 
                  />
                  <div className="absolute right-4 top-1/2 -translate-y-1/2">
                    <Share2 className="w-5 h-5 text-slate-300" />
                  </div>
                </div>
                <Button 
                  onClick={() => copyToClipboard(referralLink)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-black h-14 px-8 rounded-2xl shadow-lg shadow-emerald-100 flex gap-2"
                >
                  <Copy className="w-4 h-4" /> Copiar Link
                </Button>
              </div>
            </div>
          </Card>

          {/* Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: "Indicações Pendentes", value: "3", icon: Clock, color: "text-amber-500", bg: "bg-amber-50" },
              { label: "Convertidas", value: "12", icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-50" },
              { label: "Meses Ganhos", value: "8", icon: Gift, color: "text-blue-500", bg: "bg-blue-50" },
            ].map((stat, i) => (
              <Card key={i} className="border-none shadow-sm bg-white rounded-3xl p-6">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-4", stat.bg)}>
                  <stat.icon className={cn("w-5 h-5", stat.color)} />
                </div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">{stat.label}</p>
                <h4 className="text-2xl font-black text-slate-900">{stat.value}</h4>
              </Card>
            ))}
          </div>

          {/* History */}
          <Card className="border-none shadow-sm bg-white rounded-[32px] p-8">
            <h3 className="text-lg font-black mb-8 flex items-center gap-2">
              <History className="w-5 h-5 text-emerald-600" /> Histórico de Indicações
            </h3>
            
            <div className="space-y-4">
              {[
                { name: "Loja da Maria", date: "15/05/2026", status: "Convertida", reward: "1 mês grátis aplicado" },
                { name: "Fashion Kids", date: "02/05/2026", status: "Pendente", reward: "Aguardando pagamento" },
                { name: "Tech Solutions", date: "28/04/2026", status: "Convertida", reward: "1 mês grátis aplicado" },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-50">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center shadow-sm">
                      <Users className="w-4 h-4 text-slate-400" />
                    </div>
                    <div>
                      <p className="text-sm font-black text-slate-900">{item.name}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.date}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge className={cn(
                      "text-[9px] font-black border-none uppercase mb-1",
                      item.status === "Convertida" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                    )}>
                      {item.status}
                    </Badge>
                    <p className="text-[10px] font-bold text-slate-400 italic">{item.reward}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-8">
          {/* Info Card */}
          <Card className="border-none shadow-sm bg-[#0D1B3E] text-white rounded-[32px] p-6">
            <h3 className="text-lg font-black mb-6">Como funciona?</h3>
            <div className="space-y-6">
              {[
                { title: "Compartilhe seu link", desc: "Envie para amigos que possuem lojas ou negócios." },
                { title: "Eles ganham desconto", desc: "Ao assinar, eles recebem 20% de desconto no 1º mês." },
                { title: "Você ganha tempo", desc: "Assim que eles pagarem a primeira mensalidade, você ganha 1 mês grátis." },
              ].map((step, i) => (
                <div key={i} className="flex gap-4">
                  <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-[10px] font-black shrink-0">
                    {i + 1}
                  </div>
                  <div>
                    <h4 className="font-black text-sm mb-1">{step.title}</h4>
                    <p className="text-xs text-slate-400 font-bold leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Warning Card */}
          <Card className="border-none shadow-sm bg-amber-50 border border-amber-100 rounded-[32px] p-6">
            <div className="flex items-center gap-3 text-amber-600 mb-4">
              <AlertCircle className="w-5 h-5" />
              <h3 className="font-black text-sm uppercase tracking-widest">Atenção</h3>
            </div>
            <p className="text-xs font-bold text-amber-800 leading-relaxed">
              O benefício de indicação é aplicado automaticamente no próximo ciclo de faturamento após a conversão bem-sucedida do indicado.
            </p>
          </Card>

          {/* Quick Stats Sidebar */}
          <Card className="border-none shadow-sm bg-blue-50 rounded-[32px] p-6 border border-blue-100">
            <h3 className="text-sm font-black mb-4 uppercase tracking-widest text-blue-900">Performance</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-blue-700 mb-2">
                  <span>Conversão de Links</span>
                  <span>65%</span>
                </div>
                <div className="h-2 bg-blue-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 w-[65%]" />
                </div>
              </div>
              <p className="text-[10px] font-bold text-blue-600 leading-relaxed italic">
                Seu link tem uma taxa de conversão acima da média da plataforma! Continue compartilhando.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

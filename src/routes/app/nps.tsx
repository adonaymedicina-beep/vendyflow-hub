import { useState, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { 
  Smile, 
  Meh, 
  Frown, 
  TrendingUp, 
  MessageSquare, 
  Settings,
  BrainCircuit,
  Calendar,
  AlertTriangle
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from "recharts";

export const Route = createFileRoute("/app/nps")({
  component: NPSPage,
});

export default function NPSPage() {
  const [stats, setStats] = useState({
    total: 0,
    promotores: 0,
    neutros: 0,
    detratores: 0,
    score: 0
  });

  useEffect(() => {
    fetchNPSData();
  }, []);

  const fetchNPSData = async () => {
    const { data, error } = await supabase
      .from('nps_respostas')
      .select('*');

    if (data) {
      const respondidos = data.filter(d => d.respondido_em !== null);
      const p = respondidos.filter(d => d.nota >= 9).length;
      const n = respondidos.filter(d => d.nota >= 7 && d.nota <= 8).length;
      const d = respondidos.filter(d => d.nota <= 6).length;
      const total = respondidos.length;
      
      const score = total > 0 ? Math.round(((p - d) / total) * 100) : 0;

      setStats({ total, promotores: p, neutros: n, detratores: d, score });
      setFeedbacks(respondidos.sort((a, b) => new Date(b.respondido_em!).getTime() - new Date(a.respondido_em!).getTime()));
    }
  };

  const [feedbacks, setFeedbacks] = useState<any[]>([]);

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">NPS — Net Promoter Score</h1>
          <p className="text-muted-foreground">Monitore a lealdade e satisfação dos seus clientes</p>
        </div>
        <div className="flex gap-2">
          <Settings className="h-5 w-5 text-muted-foreground cursor-pointer" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center">
              <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Score Geral</span>
              <span className="text-5xl font-bold mt-2">{stats.score}</span>
              <div className="mt-4 w-full">
                <div className="flex justify-between text-xs mb-1">
                  <span>Crítico</span>
                  <span>Excelente</span>
                </div>
                <Progress value={(stats.score + 100) / 2} className="h-2" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Promotores</p>
              <h3 className="text-2xl font-bold text-green-600">{stats.promotores}</h3>
            </div>
            <Smile className="h-10 w-10 text-green-600/20" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Neutros</p>
              <h3 className="text-2xl font-bold text-yellow-600">{stats.neutros}</h3>
            </div>
            <Meh className="h-10 w-10 text-yellow-600/20" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground">Detratores</p>
              <h3 className="text-2xl font-bold text-red-600">{stats.detratores}</h3>
            </div>
            <Frown className="h-10 w-10 text-red-600/20" />
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="feedback">Feedbacks</TabsTrigger>
          <TabsTrigger value="config">Configuração Automática</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" /> Tendência 6 Meses
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={[]}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="#8884d8" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BrainCircuit className="h-5 w-5" /> Distribuição por Categoria (IA)
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[]}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="feedback">
          <Card>
            <CardHeader>
              <CardTitle>Últimos Feedbacks</CardTitle>
              <CardDescription>Respostas recentes com análise de sentimento via IA</CardDescription>
            </CardHeader>
            <CardContent>
              {feedbacks.length > 0 ? (
                <div className="space-y-4">
                  {feedbacks.map((f, i) => (
                    <div key={i} className="p-4 border rounded-lg flex gap-4">
                      <div className={cn(
                        "h-10 w-10 rounded-full flex items-center justify-center shrink-0",
                        f.nota >= 9 ? "bg-green-100 text-green-700" : 
                        f.nota >= 7 ? "bg-yellow-100 text-yellow-700" : "bg-red-100 text-red-700"
                      )}>
                        {f.nota}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex justify-between">
                          <span className="font-bold">Cliente #{f.cliente_id?.substring(0, 5)}</span>
                          <span className="text-xs text-muted-foreground">{new Date(f.respondido_em).toLocaleDateString()}</span>
                        </div>
                        <p className="text-sm italic">"{f.comentario || 'Sem comentário'}"</p>
                        <div className="flex gap-2 mt-2">
                          {f.sentimento && (
                            <Badge variant="outline" className={cn(
                              f.sentimento === 'Positivo' ? 'border-green-200 text-green-700' :
                              f.sentimento === 'Negativo' ? 'border-red-200 text-red-700' : ''
                            )}>
                              {f.sentimento}
                            </Badge>
                          )}
                          {f.categoria && (
                            <Badge variant="secondary">{f.categoria}</Badge>
                          )}
                        </div>
                        {f.resumo_ia && (
                          <p className="text-xs text-muted-foreground mt-2 bg-slate-50 p-2 rounded flex items-center gap-1">
                            <BrainCircuit className="h-3 w-3" /> {f.resumo_ia}
                          </p>
                        )}
                        {f.nota <= 6 && (
                          <div className="text-xs text-red-600 font-bold flex items-center gap-1 mt-1">
                            <AlertTriangle className="h-3 w-3" /> Alerta enviado para o time
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-20" />
                  <p>Nenhum feedback recebido ainda.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

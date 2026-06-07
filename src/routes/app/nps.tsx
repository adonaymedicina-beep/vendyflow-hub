import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Smile, 
  Meh, 
  Frown, 
  TrendingUp, 
  MessageSquare, 
  Settings,
  BrainCircuit,
  Calendar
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
      .select('*')
      .not('respondido_em', 'is', null);

    if (data) {
      const p = data.filter(d => d.score >= 9).length;
      const n = data.filter(d => d.score >= 7 && d.score <= 8).length;
      const d = data.filter(d => d.score <= 6).length;
      const total = data.length;
      
      const score = total > 0 ? Math.round(((p - d) / total) * 100) : 0;

      setStats({ total, promotores: p, neutros: n, detratores: d, score });
    }
  };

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
              <CardTitle>Últimos Comentários</CardTitle>
              <CardDescription>Respostas recentes com análise de sentimento</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-20" />
                <p>Nenhum feedback recebido ainda.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

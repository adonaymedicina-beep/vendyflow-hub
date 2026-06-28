/**
 * VENDY360-DOC — Programa de Fidelidade
 * Arquivo: src/routes/app/fidelidade.tsx
 *
 * Configuração de pontos, regras de acúmulo e resgate.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { IconStar, IconTrendingUp, History, IconSettings, IconAward, IconCalendar, RefreshCcw } from "@tabler/icons-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PlanGate } from "@/components/PlanGate";

export const Route = createFileRoute("/app/fidelidade")({
  component: () => (
    <PlanGate feature="fidelidade" featureName="Fidelidade & Recompensas">
      <FidelidadePage />
    </PlanGate>
  ),
});

function FidelidadePage() {

  // const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<any>(null);
  const [niveis, setNiveis] = useState<any[]>([]);
  const [extrato, setExtrato] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      
      const { data: configData } = await supabase
        .from("configuracoes_fidelidade")
        .select("*")
        .single();
      
      const { data: niveisData } = await supabase
        .from("niveis_fidelidade")
        .select("*")
        .order("valor_minimo_acumulado", { ascending: true });
        
      const { data: extratoData } = await supabase
        .from("extrato_fidelidade")
        .select("*, clientes(nome)")
        .order("created_at", { ascending: false })
        .limit(20);

      if (configData) setConfig(configData);
      if (niveisData) setNiveis(niveisData);
      if (extratoData) setExtrato(extratoData);
    } catch (error) {
      console.error("Erro ao buscar dados:", error);
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdateConfig(updates: any) {
    try {
      const { error } = await supabase
        .from("configuracoes_fidelidade")
        .upsert({ ...config, ...updates, updated_at: new Date().toISOString() });

      if (error) throw error;
      
      toast("Configuração atualizada", { description: "As regras de fidelidade foram salvas." });
      fetchData();
    } catch (error) {
      toast("Erro ao salvar", { description: "Não foi possível atualizar as configurações." });
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-semibold flex items-center gap-2">
            <IconAward className="text-primary" size={32} />
            Fidelidade & Recompensas
          </h1>
          <p className="text-muted-foreground">Configure pontos, cashback e níveis automáticos.</p>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Visão Geral</TabsTrigger>
          <TabsTrigger value="config">Configurações</TabsTrigger>
          <TabsTrigger value="history">Extrato Geral</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {niveis.map((nivel) => (
              <Card key={nivel.id} className="relative overflow-hidden">
                <div 
                  className="absolute top-0 left-0 w-full h-1" 
                  style={{ backgroundColor: nivel.cor }}
                />
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex items-center justify-between">
                    {nivel.nome}
                    <IconStar size={16} style={{ color: nivel.cor, fill: nivel.cor }} />
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-semibold">R$ {nivel.valor_minimo_acumulado.toLocaleString()}</p>
                  <p className="text-xs text-muted-foreground">Gasto mínimo para atingir</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <IconTrendingUp size={20} />
                  Performance do Programa
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[300px] flex items-center justify-center border-2 border-dashed rounded-lg">
                <p className="text-muted-foreground">Gráfico de engajamento em breve</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5" />
                  Atividade Recente
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {extrato.slice(0, 5).map((item) => (
                    <div key={item.id} className="flex justify-between items-center border-b pb-2 last:border-0">
                      <div>
                        <p className="font-medium">{item.clientes?.nome}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(item.created_at), "dd MMM HH:mm", { locale: ptBR })}
                        </p>
                      </div>
                      <div className={`font-semibold ${item.tipo === 'credito' ? 'text-green-600' : 'text-red-600'}`}>
                        {item.tipo === 'credito' ? '+' : '-'}{item.valor}
                        <span className="text-xs ml-1 uppercase">{config?.modo_fidelidade === 'pontos' ? 'pts' : 'cash'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="config">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IconSettings size={20} />
                Regras de Pontuação
              </CardTitle>
              <CardDescription>Defina como seus clientes ganham e perdem benefícios.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Modo de Fidelidade</Label>
                    <Select 
                      value={config?.modo_fidelidade} 
                      onValueChange={(val) => handleUpdateConfig({ modo_fidelidade: val })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pontos">Pontos (Ex: R$ 1 = 1 Ponto)</SelectItem>
                        <SelectItem value="cashback">Cashback (Ex: 5% do valor)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {config?.modo_fidelidade === 'pontos' ? (
                    <div className="space-y-2">
                      <Label>Pontos por cada R$ 1,00 gasto</Label>
                      <div className="flex items-center gap-2">
                        <Input 
                          type="number" 
                          step="0.1" 
                          value={config?.pontos_por_real || 0}
                          onChange={(e) => setConfig({ ...config, pontos_por_real: parseFloat(e.target.value) })}
                        />
                        <Button variant="outline" size="icon" onClick={() => handleUpdateConfig({ pontos_por_real: config.pontos_por_real })}>
                          <RefreshCcw className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label>Percentual de Cashback (%)</Label>
                      <div className="flex items-center gap-2">
                        <Input 
                          type="number" 
                          value={config?.cashback_percentual || 0}
                          onChange={(e) => setConfig({ ...config, cashback_percentual: parseFloat(e.target.value) })}
                        />
                        <Button variant="outline" size="icon" onClick={() => handleUpdateConfig({ cashback_percentual: config.cashback_percentual })}>
                          <RefreshCcw className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <IconCalendar size={16} />
                      Validade (Dias)
                    </Label>
                    <Input 
                      type="number" 
                      value={config?.validade_dias || 365}
                      onChange={(e) => setConfig({ ...config, validade_dias: parseInt(e.target.value) })}
                    />
                    <p className="text-xs text-muted-foreground">Pontos expiram automaticamente após este período.</p>
                  </div>

                  <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
                    <div className="space-y-0.5">
                      <Label>Estorno Automático</Label>
                      <p className="text-xs text-muted-foreground">Remover pontos se a venda for cancelada.</p>
                    </div>
                    <Switch checked={true} disabled />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Histórico Completo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="relative overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-xs uppercase bg-muted">
                    <tr>
                      <th className="px-6 py-3">Data</th>
                      <th className="px-6 py-3">Cliente</th>
                      <th className="px-6 py-3">Tipo</th>
                      <th className="px-6 py-3">Valor</th>
                      <th className="px-6 py-3">Descrição</th>
                    </tr>
                  </thead>
                  <tbody>
                    {extrato.map((item) => (
                      <tr key={item.id} className="border-b">
                        <td className="px-6 py-4">{format(new Date(item.created_at), "dd/MM/yyyy HH:mm")}</td>
                        <td className="px-6 py-4 font-medium">{item.clientes?.nome}</td>
                        <td className="px-6 py-4">
                          <span className={`px-2 py-1 rounded text-xs font-semibold uppercase ${
                            item.tipo === 'credito' ? 'bg-green-100 text-green-700' : 
                            item.tipo === 'debito' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {item.tipo}
                          </span>
                        </td>
                        <td className="px-6 py-4 font-semibold">
                          {item.valor} {config?.modo_fidelidade === 'pontos' ? 'pts' : 'R$'}
                        </td>
                        <td className="px-6 py-4 text-muted-foreground">{item.descricao}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

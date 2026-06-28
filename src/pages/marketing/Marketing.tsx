import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { IconSpeakerphone, IconBolt, IconHistory, IconSettings, IconPlus, IconSend, IconWand } from "@tabler/icons-react";

export default function MarketingPage() {
  const [activeTab, setActiveTab] = useState("campanhas");

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-semibold">Marketing & Automações</h1>
          <p className="text-muted-foreground">Gerencie suas campanhas de WhatsApp e gatilhos automáticos.</p>
        </div>
        <Button>
          <IconPlus className="mr-2" size={16} /> Nova Campanha
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4 max-w-2xl">
          <TabsTrigger value="campanhas">
            <IconSpeakerphone className="mr-2" size={16} /> Campanhas
          </TabsTrigger>
          <TabsTrigger value="automacoes">
            <IconBolt className="mr-2" size={16} /> Automações
          </TabsTrigger>
          <TabsTrigger value="historico">
            <IconHistory className="mr-2" size={16} /> Histórico
          </TabsTrigger>
          <TabsTrigger value="configuracoes">
            <IconSettings className="mr-2" size={16} /> Z-API
          </TabsTrigger>
        </TabsList>

        <TabsContent value="campanhas" className="space-y-4 pt-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Promoção de Inverno</CardTitle>
                <Badge>Rascunho</Badge>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-4">Segmentação: Clientes VIP</p>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" size="sm">Editar</Button>
                  <Button size="sm"><IconSend className="mr-2" size={12} /> Enviar</Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="automacoes" className="space-y-4 pt-4">
          <div className="grid gap-4">
            {[
              { title: "Pós-venda", trigger: "Após finalização no PDV", status: "Ativo" },
              { title: "Aniversário do Cliente", trigger: "No dia do aniversário", status: "Ativo" },
              { title: "Cliente Inativo 60d", trigger: "60 dias sem compras", status: "Inativo" },
              { title: "Boleto Vencendo", trigger: "3, 1 e 0 dias do vencimento", status: "Ativo" },
            ].map((auto) => (
              <Card key={auto.title}>
                <CardContent className="flex items-center justify-between p-6">
                  <div className="space-y-1">
                    <h3 className="font-semibold">{auto.title}</h3>
                    <p className="text-sm text-muted-foreground">{auto.trigger}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge variant={auto.status === "Ativo" ? "default" : "secondary"}>
                      {auto.status}
                    </Badge>
                    <Button variant="outline" size="sm">Configurar</Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="configuracoes" className="pt-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuração Z-API</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="instance">ID da Instância</Label>
                <Input id="instance" placeholder="Ex: 3B..." />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="token">Token da Instância</Label>
                <Input id="token" type="password" />
              </div>
              <Button>Salvar Configurações</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

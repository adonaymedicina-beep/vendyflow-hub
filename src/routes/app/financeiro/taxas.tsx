/**
 * VENDY360-DOC — Taxas de Adquirentes
 * Arquivo: src/routes/app/financeiro/taxas.tsx
 *
 * Cadastro de taxas por bandeira/parcelamento para cálculo de líquido.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { CreditCard, Plus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/app/financeiro/taxas")({
  component: TaxasMaquininhas,
});

function TaxasMaquininhas() {
  const mockTaxas = [
    { id: 1, nome: "Stone", debito: "1.2%", credito: "2.5%", pix: "0%", status: "ativa" },
    { id: 2, nome: "Rede", debito: "1.4%", credito: "3.1%", pix: "0%", status: "ativa" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Taxas & Maquininhas</h1>
          <p className="text-slate-500 font-bold text-sm">Configure as taxas para cálculo automático de margem</p>
        </div>
        <Button className="bg-blue-600 hover:bg-blue-700 text-white font-black rounded-xl h-11">
          <Plus className="w-5 h-5 mr-2" /> Nova Maquininha
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {mockTaxas.map((t) => (
          <Card key={t.id} className="border-none shadow-sm bg-white overflow-hidden relative group">
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-600">
                  <CreditCard className="w-5 h-5" />
                </div>
                <CardTitle className="text-lg font-black">{t.nome}</CardTitle>
              </div>
              <Badge className="bg-emerald-100 text-emerald-600 border-none font-black text-[10px] uppercase">{t.status}</Badge>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <span className="block text-[10px] font-black uppercase text-slate-400">Débito</span>
                  <span className="font-black text-slate-900">{t.debito}</span>
                </div>
                <div className="text-center">
                  <span className="block text-[10px] font-black uppercase text-slate-400">Crédito (Vista)</span>
                  <span className="font-black text-slate-900">{t.credito}</span>
                </div>
                <div className="text-center">
                  <span className="block text-[10px] font-black uppercase text-slate-400">PIX</span>
                  <span className="font-black text-slate-900">{t.pix}</span>
                </div>
              </div>
              <div className="flex gap-2 pt-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="outline" className="flex-1 font-black text-xs uppercase h-10 rounded-xl">Editar</Button>
                <Button variant="ghost" className="text-red-500 hover:bg-red-50 h-10 w-10 p-0 rounded-xl">
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
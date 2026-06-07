import { createFileRoute } from "@tanstack/react-router";
import { TrendingUp, TrendingDown, DollarSign, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/financeiro/dre")({
  component: DREView,
});

function DREView() {
  const mockDRE = [
    { categoria: "RECEITA BRUTA", valor: 4500000, tipo: "entrada" },
    { categoria: "Custo de Mercadoria (CMV)", valor: -1800000, tipo: "saida" },
    { categoria: "MARGEM DE CONTRIBUIÇÃO", valor: 2700000, tipo: "subtotal" },
    { categoria: "Despesas Operacionais", valor: -850000, tipo: "saida" },
    { categoria: "Impostos", valor: -250000, tipo: "saida" },
    { categoria: "RESULTADO LÍQUIDO", valor: 1600000, tipo: "total" },
  ];

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(val / 100);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">DRE & Fluxo</h1>
          <p className="text-slate-500 font-bold text-sm">Demonstrativo de Resultado do Exercício</p>
        </div>
        <div className="bg-white p-2 rounded-xl shadow-sm flex items-center gap-2 border border-slate-100">
           <Calendar className="w-4 h-4 text-slate-400" />
           <span className="text-xs font-black uppercase tracking-widest text-slate-600">Junho 2026</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-sm bg-emerald-50 border border-emerald-100">
          <CardContent className="pt-6">
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-600">Faturamento</span>
            <div className="text-2xl font-black text-emerald-700 mt-1">{formatCurrency(4500000)}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-red-50 border border-red-100">
          <CardContent className="pt-6">
            <span className="text-[10px] font-black uppercase tracking-widest text-red-600">Custo Total</span>
            <div className="text-2xl font-black text-red-700 mt-1">{formatCurrency(2900000)}</div>
          </CardContent>
        </Card>
        <Card className="border-none shadow-sm bg-blue-50 border border-blue-100">
          <CardContent className="pt-6">
            <span className="text-[10px] font-black uppercase tracking-widest text-blue-600">Lucro Líquido</span>
            <div className="text-2xl font-black text-blue-700 mt-1">{formatCurrency(1600000)}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-sm bg-white rounded-[32px] overflow-hidden">
        <CardHeader className="p-8">
          <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-400">Detalhamento Operacional</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow className="hover:bg-transparent border-slate-50">
                <TableHead className="px-8 h-12 font-black text-[10px] uppercase text-slate-400">Categoria</TableHead>
                <TableHead className="px-8 h-12 font-black text-[10px] uppercase text-slate-400 text-right">Valor</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockDRE.map((row, i) => (
                <TableRow key={i} className={cn(
                  "hover:bg-slate-50 transition-colors border-slate-50",
                  (row.tipo === "total" || row.tipo === "subtotal") && "bg-slate-50/50"
                )}>
                  <TableCell className={cn(
                    "px-8 py-4 font-bold text-slate-900",
                    (row.tipo === "total" || row.tipo === "subtotal") && "font-black"
                  )}>
                    {row.categoria}
                  </TableCell>
                  <TableCell className={cn(
                    "px-8 py-4 text-right font-black",
                    row.valor < 0 ? "text-red-500" : "text-emerald-500",
                    row.tipo === "total" && "text-blue-600 text-lg"
                  )}>
                    {formatCurrency(row.valor)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { fetchVencimentos } from "@/hooks/use-impostos";
import { format, isBefore, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { IconBell, IconCalendar, IconCurrencyDollar } from "@tabler/icons-react";

export default function ContadorImpostos() {
  const { data: vencimentos, isLoading } = useQuery({
    queryKey: ['impostos-vencimentos'],
    queryFn: () => fetchVencimentos()
  });

  const getStatusColor = (status: string, dataVencimento: string) => {
    if (status === 'pago') return 'bg-green-100 text-green-800';
    if (isBefore(parseISO(dataVencimento), new Date())) return 'bg-red-100 text-red-800';
    return 'bg-blue-100 text-blue-800';
  };

  const getStatusLabel = (status: string, dataVencimento: string) => {
    if (status === 'pago') return 'Pago';
    if (isBefore(parseISO(dataVencimento), new Date())) return 'Vencido';
    return 'Pendente';
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Vencimentos este mês</CardTitle>
            <IconCalendar className="text-muted-foreground" size={16} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {vencimentos?.filter(v => format(parseISO(v.data_vencimento), 'MM') === format(new Date(), 'MM')).length || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Pendente</CardTitle>
            <IconCurrencyDollar className="text-muted-foreground" size={16} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              R$ {vencimentos?.filter(v => v.status === 'pendente').reduce((acc, v) => acc + (v.valor || 0), 0).toFixed(2)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Alertas Ativos</CardTitle>
            <IconBell className="text-muted-foreground" size={16} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-semibold">
              {vencimentos?.filter(v => v.status === 'pendente' && !isBefore(parseISO(v.data_vencimento), new Date())).length || 0}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Próximos Vencimentos de Impostos</CardTitle>
        </CardHeader>
        <CardContent>
          <IconTable>
            <TableHeader>
              <TableRow>
                <TableHead>Imposto</TableHead>
                <TableHead>Competência</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">Carregando...</TableCell>
                </TableRow>
              ) : vencimentos?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">Nenhum vencimento encontrado.</TableCell>
                </TableRow>
              ) : (
                vencimentos?.map((v) => (
                  <TableRow key={v.id}>
                    <TableCell className="font-medium">{v.nome_imposto}</TableCell>
                    <TableCell>{v.competencia || '-'}</TableCell>
                    <TableCell>{format(parseISO(v.data_vencimento), 'dd/MM/yyyy', { locale: ptBR })}</TableCell>
                    <TableCell>R$ {v.valor?.toFixed(2) || '0.00'}</TableCell>
                    <TableCell>
                      <Badge className={getStatusColor(v.status, v.data_vencimento)}>
                        {getStatusLabel(v.status, v.data_vencimento)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </IconTable>
        </CardContent>
      </Card>
    </div>
  );
}

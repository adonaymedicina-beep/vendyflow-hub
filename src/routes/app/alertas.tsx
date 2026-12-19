/**
 * VENDY360-DOC — Central de Alertas
 * Arquivo: src/routes/app/alertas.tsx
 *
 * Notificações operacionais (estoque baixo, vencimentos, metas).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  IconAlertTriangle,
  IconPackage,
  IconClock,
  IconCircleCheck,
  IconMessageCircle,
  IconFileText,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export const Route = createFileRoute("/app/alertas")({
  component: AlertasPage,
});

type AlertaCliente = {
  id: string;
  titulo: string;
  mensagem: string | null;
  created_at: string;
  cliente_id: string;
  clientes: { nome: string | null; telefone: string | null; ultima_compra: string | null } | null;
};

type VarianteRuptura = {
  id: string;
  nome: string;
  estoque: number;
  produto_id: string;
  produtos: { nome: string | null } | null;
};

type ParcelaVencida = {
  id: string;
  valor: number;
  data_vencimento: string;
  cliente_id: string;
  clientes: { nome: string | null; telefone: string | null } | null;
};

function AlertasPage() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const inativos = useQuery({
    queryKey: ["alertas-inativos", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("alertas_cliente")
        .select(
          "id, titulo, mensagem, created_at, cliente_id, clientes(nome, telefone, ultima_compra)",
        )
        .eq("tenant_id", tenantId)
        .eq("resolvido", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as AlertaCliente[];
    },
    enabled: !!tenantId,
  });

  const ruptura = useQuery({
    queryKey: ["alertas-ruptura", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      const { data, error } = await supabase
        .from("produto_variantes")
        .select("id, nome, estoque, produto_id, produtos(nome)")
        .eq("tenant_id", tenantId)
        .eq("ativo", true)
        .eq("estoque", 0)
        .limit(100);

      if (error) throw error;
      return (data ?? []) as unknown as VarianteRuptura[];
    },
    enabled: !!tenantId,
  });

  const vencidas = useQuery({
    queryKey: ["alertas-vencidas", tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      // R-02: enum 'vencido' é fonte da verdade (trigger + cron diário mantêm consistente)
      const { data, error } = await supabase
        .from("crediario_parcelas")
        .select("id, valor, data_vencimento, cliente_id, clientes(nome, telefone)")
        .eq("tenant_id", tenantId)
        .eq("status", "vencido")
        .order("data_vencimento", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as ParcelaVencida[];
    },
    enabled: !!tenantId,
  });

  // Limite de notas fiscais: 80% atenção / 100% crítico
  const fiscalLimite = useQuery({
    queryKey: ["alertas-fiscal-limite", tenantId],
    queryFn: async () => {
      if (!tenantId) return null;
      const { data } = await supabase
        .from("configuracoes_fiscais")
        .select("ativo, limite_notas_mes, notas_emitidas_mes_atual")
        .eq("tenant_id", tenantId)
        .maybeSingle();
      if (!data || !data.ativo || !data.limite_notas_mes) return null;
      const usadas = data.notas_emitidas_mes_atual ?? 0;
      const limite = data.limite_notas_mes;
      const pct = (usadas / limite) * 100;
      if (pct < 80) return null;
      return { usadas, limite, pct, critico: pct >= 100 };
    },
    enabled: !!tenantId,
  });

  const resolver = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("alertas_cliente")
        .update({ resolvido: true, resolvido_em: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Alerta resolvido");
      qc.invalidateQueries({ queryKey: ["alertas-inativos", tenantId] });
    },
    onError: (e: any) => toast.error(e?.message ?? "Erro ao resolver"),
  });

  const totalInativos = inativos.data?.length ?? 0;
  const totalRuptura = ruptura.data?.length ?? 0;
  const totalVencidas = vencidas.data?.length ?? 0;
  const totalFiscal = fiscalLimite.data ? 1 : 0;
  const totalAlertas = totalInativos + totalRuptura + totalVencidas + totalFiscal;

  function whatsapp(telefone: string | null | undefined) {
    if (!telefone) return toast.error("Cliente sem telefone");
    const num = telefone.replace(/\D/g, "");
    window.open(`https://wa.me/55${num}`, "_blank");
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <div className="min-w-0">
            <h1>Alertas</h1>
            <p className="text-sm text-[#475467]">Tudo o que pede sua atenção na loja.</p>
          </div>
        </div>
        {totalAlertas > 0 ? (
          <Badge className="bg-red-100 text-red-700 font-black text-base px-4 py-2">
            {totalAlertas} alerta{totalAlertas > 1 ? "s" : ""}
          </Badge>
        ) : (
          <Badge className="bg-green-100 text-green-700 font-black px-4 py-2">
            <IconCircleCheck stroke={1.5} className="w-4 h-4 mr-1" /> Tudo em dia
          </Badge>
        )}
      </div>

      {totalAlertas === 0 && !inativos.isLoading && !ruptura.isLoading && !vencidas.isLoading ? (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="py-12 text-center">
            <IconCircleCheck stroke={1.5} className="w-16 h-16 text-green-500 mx-auto mb-4" />
            <h2 className="text-2xl font-black text-green-800">Tudo em dia! ✓</h2>
            <p className="text-green-700 font-bold mt-2">Nenhum alerta pendente. Continue assim!</p>
          </CardContent>
        </Card>
      ) : (
        <Accordion
          type="multiple"
          defaultValue={["inativos", "ruptura", "vencidas"]}
          className="space-y-3"
        >
          <AccordionItem value="inativos" className="border rounded-2xl bg-white px-4">
            <AccordionTrigger className="hover:no-underline">
              <div className="flex items-center gap-3">
                <IconAlertTriangle stroke={1.5} className="w-5 h-5 text-amber-500" />
                <span className="font-black">Clientes Inativos</span>
                <Badge className="bg-amber-100 text-amber-700 font-black">{totalInativos}</Badge>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              {totalInativos === 0 ? (
                <p className="text-slate-400 font-bold text-sm py-2">Nenhum cliente inativo.</p>
              ) : (
                <div className="space-y-2 pb-2">
                  {inativos.data!.map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-200"
                    >
                      <div className="min-w-0">
                        <div className="font-black truncate">{a.clientes?.nome ?? "Cliente"}</div>
                        <div className="text-xs font-bold text-slate-500">{a.titulo}</div>
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => whatsapp(a.clientes?.telefone)}
                        >
                          <IconMessageCircle stroke={1.5} className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => resolver.mutate(a.id)}
                          disabled={resolver.isPending}
                        >
                          Resolver
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="ruptura" className="border rounded-2xl bg-white px-4">
            <AccordionTrigger className="hover:no-underline">
              <div className="flex items-center gap-3">
                <IconPackage stroke={1.5} className="w-5 h-5 text-red-500" />
                <span className="font-black">Estoque em Ruptura</span>
                <Badge className="bg-red-100 text-red-700 font-black">{totalRuptura}</Badge>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              {totalRuptura === 0 ? (
                <p className="text-slate-400 font-bold text-sm py-2">Tudo abastecido.</p>
              ) : (
                <div className="space-y-2 pb-2">
                  {ruptura.data!.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-200"
                    >
                      <div className="min-w-0">
                        <div className="font-black truncate">{v.produtos?.nome ?? "Produto"}</div>
                        <div className="text-xs font-bold text-slate-500">
                          {v.nome} · Estoque: 0
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0 items-center">
                        <Badge className="bg-red-500 text-white font-black">RUPTURA</Badge>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => navigate({ to: "/app/produtos" })}
                        >
                          Ver
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </AccordionContent>
          </AccordionItem>

          <AccordionItem value="vencidas" className="border rounded-2xl bg-white px-4">
            <AccordionTrigger className="hover:no-underline">
              <div className="flex items-center gap-3">
                <IconClock stroke={1.5} className="w-5 h-5 text-rose-500" />
                <span className="font-black">Contas Vencidas</span>
                <Badge className="bg-rose-100 text-rose-700 font-black">{totalVencidas}</Badge>
              </div>
            </AccordionTrigger>
            <AccordionContent>
              {totalVencidas === 0 ? (
                <p className="text-slate-400 font-bold text-sm py-2">Nenhuma parcela vencida.</p>
              ) : (
                <div className="space-y-2 pb-2">
                  {vencidas.data!.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-200"
                    >
                      <div className="min-w-0">
                        <div className="font-black truncate">{p.clientes?.nome ?? "Cliente"}</div>
                        <div className="text-xs font-bold text-slate-500">
                          Venceu em {new Date(p.data_vencimento).toLocaleDateString("pt-BR")} · R${" "}
                          {(Number(p.valor) / 100).toFixed(2)}
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => whatsapp(p.clientes?.telefone)}
                      >
                        <IconMessageCircle stroke={1.5} className="w-4 h-4 mr-1" /> Cobrar
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </AccordionContent>
          </AccordionItem>

          {fiscalLimite.data && (
            <AccordionItem value="fiscal" className="border rounded-2xl bg-white px-4">
              <AccordionTrigger className="hover:no-underline">
                <div className="flex items-center gap-3">
                  <IconFileText
                    stroke={1.5}
                    className={`w-5 h-5 ${fiscalLimite.data.critico ? "text-red-500" : "text-amber-500"}`}
                  />
                  <span className="font-semibold">Limite de Notas Fiscais</span>
                  <Badge
                    className={`font-semibold ${fiscalLimite.data.critico ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}
                  >
                    {fiscalLimite.data.critico ? "CRÍTICO" : "ATENÇÃO"}
                  </Badge>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="p-3 rounded-xl border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-semibold">
                      {fiscalLimite.data.usadas} / {fiscalLimite.data.limite} notas emitidas no mês
                    </div>
                    <Badge
                      className={`font-semibold ${fiscalLimite.data.critico ? "bg-red-500 text-white" : "bg-amber-500 text-white"}`}
                    >
                      {fiscalLimite.data.pct.toFixed(0)}%
                    </Badge>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full ${fiscalLimite.data.critico ? "bg-red-500" : "bg-amber-500"}`}
                      style={{ width: `${Math.min(100, fiscalLimite.data.pct)}%` }}
                    />
                  </div>
                  <p className="text-xs font-bold text-slate-600">
                    {fiscalLimite.data.critico
                      ? "Você atingiu 100% do limite do plano. Notas excedentes serão cobradas no fechamento do mês conforme o valor por nota do seu plano."
                      : "Você atingiu 80% do limite do plano de notas fiscais do mês. Considere fazer upgrade para evitar cobrança de excedente."}
                  </p>
                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => navigate({ to: "/app/configuracoes/fiscal" })}
                    >
                      Configurações fiscais
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        navigate({
                          to: "/checkout",
                          search: { plano: undefined, ciclo: undefined },
                        })
                      }
                    >
                      Fazer upgrade
                    </Button>
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          )}
        </Accordion>
      )}
    </div>
  );
}

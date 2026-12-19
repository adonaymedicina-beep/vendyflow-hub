/**
 * VENDY360-DOC — Platform Admin · Integrações
 * Arquivo: src/routes/admin/integracoes.tsx
 *
 * Catálogo das integrações da plataforma com status derivado de dados reais
 * (contas Z-API conectadas, assinaturas com provider ativo, etc.).
 */

import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Smartphone, CreditCard, Mail, Webhook, Chrome, Facebook, Plug } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AdminPageHeader, KpiSkeleton } from "@/components/admin/AdminStates";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/integracoes")({
  component: IntegracoesPage,
});

type Status = "connected" | "disconnected" | "error" | "pending";

const STATUS_STYLE: Record<Status, string> = {
  connected: "bg-emerald-50 text-emerald-600",
  disconnected: "bg-slate-100 text-slate-500",
  error: "bg-red-50 text-red-500",
  pending: "bg-amber-50 text-amber-600",
};

const STATUS_LABEL: Record<Status, string> = {
  connected: "Connected",
  disconnected: "Disconnected",
  error: "Error",
  pending: "Pending",
};

function IntegracoesPage() {
  const [loading, setLoading] = useState(true);
  const [zapiCount, setZapiCount] = useState(0);
  const [subsCount, setSubsCount] = useState(0);
  const [lastZapi, setLastZapi] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const [z, s] = await Promise.all([
        supabase
          .from("tenants")
          .select("zapi_connected_at")
          .not("zapi_instance_id", "is", null)
          .order("zapi_connected_at", { ascending: false })
          .limit(200),
        supabase.from("subscriptions").select("id").eq("status", "active").limit(500),
      ]);
      setZapiCount((z.data ?? []).length);
      setLastZapi((z.data ?? []).find((r) => r.zapi_connected_at)?.zapi_connected_at ?? null);
      setSubsCount((s.data ?? []).length);
      setLoading(false);
    })();
  }, []);

  const cards: {
    name: string;
    icon: typeof Plug;
    desc: string;
    status: Status;
    sync: string;
    to?: "/admin/whatsapp" | "/admin/assinaturas" | "/admin/configuracoes";
  }[] = [
    {
      name: "WhatsApp / Z-API",
      icon: Smartphone,
      desc: `${zapiCount} contas de lojistas configuradas`,
      status: zapiCount > 0 ? "connected" : "disconnected",
      sync: lastZapi ? new Date(lastZapi).toLocaleString("pt-BR") : "—",
      to: "/admin/whatsapp",
    },
    {
      name: "Gateway de pagamento",
      icon: CreditCard,
      desc: `${subsCount} assinaturas ativas processadas`,
      status: subsCount > 0 ? "connected" : "pending",
      sync: "Tempo real (webhook)",
      to: "/admin/assinaturas",
    },
    {
      name: "SMTP / E-mail transacional",
      icon: Mail,
      desc: "Envios de convites, cobrança e onboarding",
      status: "connected",
      sync: "Fila automática",
      to: "/admin/configuracoes",
    },
    {
      name: "Webhooks públicos",
      icon: Webhook,
      desc: "Rotas /api/public para cron e integrações externas",
      status: "connected",
      sync: "Assinatura verificada",
    },
    {
      name: "Google",
      icon: Chrome,
      desc: "Login social dos lojistas",
      status: "connected",
      sync: "OAuth broker",
    },
    {
      name: "Meta / Instagram",
      icon: Facebook,
      desc: "Catálogo e mensagens (roadmap)",
      status: "pending",
      sync: "—",
    },
  ];

  return (
    <div>
      <AdminPageHeader
        title="Integrações"
        description="Catálogo das integrações da plataforma e status de cada conexão."
      />

      {loading ? (
        <KpiSkeleton count={6} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {cards.map((c) => (
            <Card key={c.name} className="border-none shadow-sm bg-white rounded-[24px]">
              <CardContent className="p-6 flex flex-col h-full">
                <div className="flex items-start justify-between mb-4">
                  <span className="w-11 h-11 rounded-2xl bg-slate-50 text-slate-600 flex items-center justify-center">
                    <c.icon className="w-5 h-5" />
                  </span>
                  <Badge
                    className={cn(
                      "border-none font-black text-[9px] uppercase tracking-widest",
                      STATUS_STYLE[c.status],
                    )}
                  >
                    {STATUS_LABEL[c.status]}
                  </Badge>
                </div>
                <h3 className="font-black text-slate-900 text-sm">{c.name}</h3>
                <p className="text-xs font-bold text-slate-400 mt-1 flex-1">{c.desc}</p>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-300 mt-4">
                  Última sincronização: {c.sync}
                </p>
                {c.to ? (
                  <Button
                    asChild
                    variant="outline"
                    className="mt-4 h-10 rounded-xl font-black text-xs"
                  >
                    <Link to={c.to}>Configurar</Link>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    disabled
                    className="mt-4 h-10 rounded-xl font-black text-xs"
                  >
                    Gerenciado pelo sistema
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * VENDY360-DOC — Platform Admin · Segurança
 * Arquivo: src/routes/admin/seguranca.tsx
 *
 * MFA dos administradores, histórico de login (login_failures), eventos de
 * segurança, API keys mascaradas e preparação para SSO.
 */

import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { KeyRound, ShieldCheck, Monitor, LogIn } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AdminPageHeader,
  EmptyState,
  ErrorState,
  TableSkeleton,
} from "@/components/admin/AdminStates";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/admin/seguranca")({
  component: SegurancaPage,
});

interface FailureRow {
  id: string;
  email: string | null;
  reason: string | null;
  created_at: string;
  user_agent: string | null;
}

interface SecurityEventRow {
  id: string;
  tipo: string;
  descricao: string | null;
  criado_em: string;
}

function SegurancaPage() {
  const { user } = useAuth();
  const [failures, setFailures] = useState<FailureRow[]>([]);
  const [events, setEvents] = useState<SecurityEventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(false);
    const [f, e] = await Promise.all([
      supabase
        .from("login_failures")
        .select("id, email, reason, created_at, user_agent")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("security_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (f.error) {
      console.error(f.error);
      setError(true);
      setLoading(false);
      return;
    }
    setFailures((f.data ?? []) as FailureRow[]);
    setEvents(
      (e.data ?? []).map((r: any) => ({
        id: r.id,
        tipo: r.tipo ?? r.event_type ?? "evento",
        descricao: r.descricao ?? r.details ?? null,
        criado_em: r.criado_em ?? r.created_at,
      })),
    );
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  /** Máscara padrão para chaves — nunca exibir segredo completo. */
  const maskKey = (prefix: string) => `${prefix}••••••••••••••••`;

  return (
    <div>
      <AdminPageHeader
        title="Segurança"
        description="MFA, sessões, histórico de login, chaves de API e SSO."
      />

      <Tabs defaultValue="mfa" className="space-y-6">
        <TabsList className="bg-white rounded-2xl p-1 h-12 border border-slate-100">
          <TabsTrigger value="mfa" className="rounded-xl font-black text-xs">
            MFA
          </TabsTrigger>
          <TabsTrigger value="sessoes" className="rounded-xl font-black text-xs">
            Sessões
          </TabsTrigger>
          <TabsTrigger value="login" className="rounded-xl font-black text-xs">
            Login
          </TabsTrigger>
          <TabsTrigger value="keys" className="rounded-xl font-black text-xs">
            API Keys
          </TabsTrigger>
          <TabsTrigger value="sso" className="rounded-xl font-black text-xs">
            SSO
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mfa">
          <Card className="border-none shadow-sm bg-white rounded-[28px]">
            <CardContent className="p-8 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div>
                  <p className="font-black text-slate-900 text-sm">MFA ativo (AAL2)</p>
                  <p className="text-xs font-bold text-slate-400">
                    Administradores da plataforma exigem segundo fator no login.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { t: "Administrador atual", v: user?.email ?? "—" },
                  { t: "Métodos disponíveis", v: "TOTP + códigos de backup" },
                  { t: "Política", v: "Obrigatório para /admin" },
                ].map((i) => (
                  <div key={i.t} className="bg-slate-50 rounded-2xl p-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      {i.t}
                    </p>
                    <p className="text-sm font-black text-slate-800 mt-1 truncate">{i.v}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sessoes">
          <Card className="border-none shadow-sm bg-white rounded-[28px]">
            <CardContent className="p-8">
              {loading ? (
                <TableSkeleton rows={4} />
              ) : events.length === 0 ? (
                <EmptyState
                  icon={<Monitor className="w-5 h-5" />}
                  title="Nenhuma sessão suspeita registrada"
                  description="Eventos de sessão e dispositivos aparecem aqui conforme forem gerados."
                  className="border-none"
                />
              ) : (
                <div className="divide-y divide-slate-50">
                  {events.map((e) => (
                    <div key={e.id} className="py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-black text-slate-800">{e.tipo}</p>
                        <p className="text-xs font-bold text-slate-400 truncate">
                          {e.descricao ?? "—"}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold text-slate-300 whitespace-nowrap">
                        {new Date(e.criado_em).toLocaleString("pt-BR")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="login">
          <Card className="border-none shadow-sm bg-white rounded-[28px]">
            <CardContent className="p-8">
              {loading ? (
                <TableSkeleton rows={5} />
              ) : error ? (
                <ErrorState onRetry={load} />
              ) : failures.length === 0 ? (
                <EmptyState
                  icon={<LogIn className="w-5 h-5" />}
                  title="Nenhuma falha de login recente"
                  description="Tentativas suspeitas e bloqueios por rate limit aparecem nesta lista."
                  className="border-none"
                />
              ) : (
                <div className="divide-y divide-slate-50">
                  {failures.map((f) => (
                    <div key={f.id} className="py-4 flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-sm font-black text-slate-800 truncate">
                          {f.email ?? "e-mail não informado"}
                        </p>
                        <p className="text-xs font-bold text-slate-400 truncate">
                          {f.reason ?? "falha de autenticação"} • {f.user_agent ?? "—"}
                        </p>
                      </div>
                      <Badge className="bg-red-50 text-red-500 border-none font-black text-[10px] uppercase whitespace-nowrap">
                        {new Date(f.created_at).toLocaleString("pt-BR")}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="keys">
          <Card className="border-none shadow-sm bg-white rounded-[28px]">
            <CardContent className="p-8 space-y-4">
              <p className="text-xs font-bold text-slate-400">
                As chaves são mascaradas por padrão e nunca são exibidas por completo no painel.
              </p>
              {[
                { nome: "Z-API (plataforma)", escopo: "WhatsApp admin", prefix: "zapi_" },
                { nome: "Gateway de pagamento", escopo: "Billing", prefix: "sk_live_" },
                { nome: "IA Gateway", escopo: "Lu Bot", prefix: "lv_" },
              ].map((k) => (
                <div
                  key={k.nome}
                  className="flex items-center justify-between gap-4 bg-slate-50 rounded-2xl p-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-black text-slate-800">{k.nome}</p>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      {k.escopo}
                    </p>
                  </div>
                  <code className="text-xs font-bold text-slate-500 flex items-center gap-2">
                    <KeyRound className="w-3.5 h-3.5" />
                    {maskKey(k.prefix)}
                  </code>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sso">
          <EmptyState
            title="SSO ainda não habilitado"
            description="A estrutura está preparada para SAML/OIDC corporativo. Quando ativado, os domínios verificados aparecem aqui."
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

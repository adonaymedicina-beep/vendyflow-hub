/**
 * VENDY360-DOC — Painel Super Admin
 * Arquivo: src/routes/admin.tsx
 *
 * Acesso restrito (tabela platform_admins) à dashboard administrativa: tenants, assinaturas, suporte, comunicação, feature flags, waitlist e settings da plataforma.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  BarChart3,
  Users,
  Building2,
  DollarSign,
  Settings,
  ShieldCheck,
  Search,
  Filter,
  ArrowUpRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Lock,
  PauseCircle,
  PlayCircle,
  Clock,
  Database,
  Smartphone,
  Mail,
  Flag,
  MessageSquare,
  LifeBuoy,
} from "lucide-react";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardView } from "@/components/admin/DashboardView";
import { Logo } from "@/components/Logo";
import { TenantsView } from "@/components/admin/TenantsView";
import { SubscriptionsView } from "@/components/admin/SubscriptionsView";
import { WaitlistView } from "@/components/admin/WaitlistView";
import { CommunicationView } from "@/components/admin/CommunicationView";
import { FeatureFlagsView } from "@/components/admin/FeatureFlagsView";
import { SettingsView } from "@/components/admin/SettingsView";
import { SupportView } from "@/components/admin/SupportView";
import { WhatsAppView } from "@/components/admin/WhatsAppView";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin")({
  component: AdminPlatform,
  head: () => ({
    meta: [
      { title: "Admin — Vendy360" },
      {
        name: "description",
        content:
          "Painel administrativo interno do Vendy360 para gestão de tenants, assinaturas e suporte.",
      },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Admin — Vendy360" },
      { property: "og:description", content: "Painel administrativo interno do Vendy360." },
    ],
  }),
});

function AdminPlatform() {
  const [activeTab, setActiveTab] = useState("dashboard");
  const navigate = useNavigate();
  const { user, loading, signOut } = useAuth();
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [supportUnread, setSupportUnread] = useState(0);

  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const { data, error } = await supabase
          .from("platform_admins")
          .select("user_id")
          .eq("user_id", user!.id)
          .maybeSingle();

        if (error) throw error;
        setIsAuthorized(Boolean(data));
      } catch (err) {
        console.error("Não autorizado:", err);
        setIsAuthorized(false);
      }
    };

    if (loading) return;
    if (!user) {
      navigate({ to: "/login", search: { redirect: "/admin" } });
      return;
    }

    checkAdmin();
  }, [loading, navigate, user]);

  // Badge de chamados não-lidos no menu admin
  useEffect(() => {
    if (!isAuthorized) return;
    const refresh = async () => {
      const { data } = await supabase.from("support_tickets").select("unread_admin");
      const total = (data ?? []).reduce((s, t: any) => s + (t.unread_admin || 0), 0);
      setSupportUnread(total);
    };
    refresh();
    const ch = supabase
      .channel("admin-support-badge")
      .on("postgres_changes", { event: "*", schema: "public", table: "support_tickets" }, () =>
        refresh(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [isAuthorized]);

  if (isAuthorized === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <Card className="max-w-md w-full border-none shadow-2xl p-8 text-center space-y-6">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto">
            <Lock className="w-10 h-10 text-red-600" />
          </div>
          <div>
            <h2 className="text-2xl font-black text-slate-900">Acesso Negado</h2>
            <p className="text-slate-500 font-bold mt-2">
              Esta área é restrita ao login administrador autorizado.
            </p>
          </div>
          <Button
            className="w-full h-12 bg-slate-900 font-black rounded-xl"
            onClick={() => (window.location.href = "/")}
          >
            Voltar para o Sistema
          </Button>
        </Card>
      </div>
    );
  }

  if (isAuthorized === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-black animate-pulse uppercase tracking-widest text-xs">
            Validando Credenciais Admin...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col md:flex-row overflow-hidden">
      {/* Sidebar Administrativo */}
      <aside className="w-full md:w-80 bg-white border-r border-slate-100 flex flex-col h-screen sticky top-0">
        <div className="p-8 border-b border-slate-50">
          <div className="flex flex-col gap-2">
            <Logo height={96} />
            <div>
              <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">
                Platform Admin
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {[
            { id: "dashboard", label: "Dashboard", icon: BarChart3, badge: 0 },
            { id: "tenants", label: "Gestão de Tenants", icon: Building2, badge: 0 },
            { id: "subscriptions", label: "Assinaturas", icon: DollarSign, badge: 0 },
            { id: "support", label: "Suporte / Chamados", icon: LifeBuoy, badge: supportUnread },
            { id: "waitlist", label: "Waitlist", icon: Clock, badge: 0 },
            { id: "communication", label: "Comunicações", icon: MessageSquare, badge: 0 },
            { id: "features", label: "Feature Flags", icon: Flag, badge: 0 },
            { id: "whatsapp", label: "WhatsApp / Z-API", icon: Smartphone, badge: 0 },
            { id: "settings", label: "Configurações", icon: Settings, badge: 0 },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl font-black text-sm transition-all",
                activeTab === item.id
                  ? "bg-slate-900 text-white shadow-lg shadow-slate-200"
                  : "text-slate-400 hover:bg-slate-50 hover:text-slate-600",
              )}
            >
              <item.icon className="w-4 h-4" />
              <span className="flex-1 text-left">{item.label}</span>
              {item.badge > 0 && (
                <span className="bg-red-500 text-white text-[10px] font-black rounded-full px-2 py-0.5">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="p-6 border-t border-slate-50">
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-900 uppercase">MFA Ativo</p>
                <p className="text-[8px] font-bold text-slate-400 uppercase">AAL2 Protegido</p>
              </div>
            </div>
            <Button
              variant="ghost"
              className="w-full h-8 text-[10px] font-black uppercase text-slate-400 hover:text-red-500"
              onClick={async () => {
                try {
                  await signOut();
                } finally {
                  navigate({ to: "/" });
                }
              }}
            >
              Sair do Painel
            </Button>
          </div>
        </div>
      </aside>

      {/* Área de Conteúdo */}
      <main className="flex-1 overflow-y-auto p-8 lg:p-12">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <TabsContent value="dashboard" className="m-0 focus-visible:outline-none">
            <DashboardView />
          </TabsContent>
          <TabsContent value="tenants" className="m-0 focus-visible:outline-none">
            <TenantsView />
          </TabsContent>
          <TabsContent value="subscriptions" className="m-0 focus-visible:outline-none">
            <SubscriptionsView />
          </TabsContent>
          <TabsContent value="support" className="m-0 focus-visible:outline-none">
            <SupportView />
          </TabsContent>
          <TabsContent value="waitlist" className="m-0 focus-visible:outline-none">
            <WaitlistView />
          </TabsContent>
          <TabsContent value="communication" className="m-0 focus-visible:outline-none">
            <CommunicationView />
          </TabsContent>
          <TabsContent value="features" className="m-0 focus-visible:outline-none">
            <FeatureFlagsView />
          </TabsContent>
          <TabsContent value="whatsapp" className="m-0 focus-visible:outline-none">
            <WhatsAppView />
          </TabsContent>
          <TabsContent value="settings" className="m-0 focus-visible:outline-none">
            <SettingsView />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

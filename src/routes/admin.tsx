/**
 * VENDY360-DOC — Layout Super Admin
 * Arquivo: src/routes/admin.tsx
 *
 * Layout pai de /admin/*. Verifica autorização (tabela platform_admins)
 * e renderiza a sidebar fixa + <Outlet /> com a sub-rota ativa.
 *
 * - Não autenticado → redireciona para /auth com retorno.
 * - Autenticado sem registro em platform_admins → tela "Acesso Negado".
 * - Sub-rotas placeholder vivem em src/routes/admin/*.
 */

import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { IconLock } from "@tabler/icons-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { AdminSidebar } from "@/components/admin/layout/AdminSidebar";

export const Route = createFileRoute("/admin")({
  component: AdminLayout,
});

function AdminLayout() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    if (loading) return;
    if (!user) {
      navigate({ to: "/auth", search: { redirect: "/admin" } });
      return;
    }
    (async () => {
      try {
        const { data, error } = await supabase
          .from("platform_admins")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle();
        if (error) throw error;
        const ok = Boolean(data);
        setIsAuthorized(ok);
        if (ok) {
          const flagKey = `admin_login_logged_${user.id}`;
          if (!sessionStorage.getItem(flagKey)) {
            sessionStorage.setItem(flagKey, "1");
            const { insertAuditLog } = await import("@/lib/audit");
            insertAuditLog({ tipo_acao: "admin_login", descricao: "Login no painel admin" });
          }
        }
      } catch (err) {
        console.error("Não autorizado:", err);
        setIsAuthorized(false);
      }
    })();
  }, [loading, navigate, user]);

  if (isAuthorized === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <Card className="max-w-md w-full border-none shadow-2xl p-8 text-center space-y-6">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto">
            <IconLock className="text-red-600" size={40} />
          </div>
          <div>
            <h2 className="text-2xl font-semibold text-slate-900">Acesso Negado</h2>
            <p className="text-slate-500 font-semibold mt-2">
              Esta área é restrita ao login administrador autorizado.
            </p>
          </div>
          <Button
            className="w-full h-12 bg-slate-900 font-semibold rounded-xl"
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
          <div className="w-12 h-12 border-4 border-[#3C3489] border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 font-semibold animate-pulse uppercase tracking-widest text-xs">
            Validando Credenciais Admin...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex overflow-hidden">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-6 lg:p-10">
        <Outlet />
      </main>
    </div>
  );
}

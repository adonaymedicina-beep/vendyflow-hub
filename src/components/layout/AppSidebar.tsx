/**
 * Menu lateral do app (visual 2.0): marca, loja, 8 áreas, Configurações e Ajuda,
 * e o usuário no rodapé. As telas de cada área ficam nas abas do topo da página.
 */
import * as React from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  Calendar,
  ShoppingCart,
  Package,
  Users,
  DollarSign,
  Briefcase,
  Sparkles,
  TrendingUp,
  Settings,
  HelpCircle,
  LogOut,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LojaSelector } from "./LojaSelector";
import { useMyRole } from "@/hooks/use-role";
import { useTenant } from "@/hooks/use-tenant";
import { can, resourceForPath } from "@/lib/permissions";
import { useAuth } from "@/contexts/AuthContext";
import { NAV_AREAS, areaDaRota, type NavArea } from "@/lib/nav-areas";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const ICONES: Record<NavArea["icone"], React.ReactNode> = {
  hoje: <Calendar className="w-[18px] h-[18px]" />,
  vender: <ShoppingCart className="w-[18px] h-[18px]" />,
  produtos: <Package className="w-[18px] h-[18px]" />,
  clientes: <Users className="w-[18px] h-[18px]" />,
  dinheiro: <DollarSign className="w-[18px] h-[18px]" />,
  equipe: <Briefcase className="w-[18px] h-[18px]" />,
  lu: <Sparkles className="w-[18px] h-[18px]" />,
  analises: <TrendingUp className="w-[18px] h-[18px]" />,
  config: <Settings className="w-[18px] h-[18px]" />,
  ajuda: <HelpCircle className="w-[18px] h-[18px]" />,
};

const ROTULO_PAPEL: Record<string, string> = {
  admin: "Proprietário",
  gerente: "Gerente",
  vendedor: "Vendedor",
  caixa: "Caixa",
};

/** Áreas visíveis para o papel, já com as abas filtradas (rota sem recurso fica visível). */
export function useAreasVisiveis(): NavArea[] {
  const { role } = useMyRole();
  return React.useMemo(() => {
    if (!role || role === "admin") return NAV_AREAS;
    return NAV_AREAS.map((a) => ({
      ...a,
      tabs: a.tabs.filter((t) => {
        const r = resourceForPath(t.href);
        return r === null || can(role, r);
      }),
    })).filter((a) => a.tabs.length > 0);
  }, [role]);
}

interface AppSidebarProps {
  onNavigate?: () => void;
}

export function AppSidebar({ onNavigate }: AppSidebarProps = {}) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const { role } = useMyRole();
  const { tenant } = useTenant();
  const areas = useAreasVisiveis();

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/login", replace: true });
  };

  const principais = areas.filter((a) => a.icone !== "config" && a.icone !== "ajuda");
  const rodape = areas.filter((a) => a.icone === "config" || a.icone === "ajuda");
  const nomeLoja = (tenant as { store_name?: string } | null)?.store_name ?? "Minha loja";
  const email = user?.email ?? "Usuário";
  const nomeUsuario =
    (user?.user_metadata as { full_name?: string; name?: string } | undefined)?.full_name ??
    (user?.user_metadata as { name?: string } | undefined)?.name ??
    email.split("@")[0];

  const item = (a: NavArea) => {
    const ativo = areaDaRota(pathname)?.nome === a.nome;
    return (
      <Link
        key={a.nome}
        to={a.tabs[0].href}
        onClick={() => onNavigate?.()}
        aria-current={ativo ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 px-3 py-2.5 text-[15px] rounded-lg transition-colors",
          ativo
            ? "bg-[#EEF3FF] text-[#1A44B4] font-semibold dark:bg-blue-900/20 dark:text-blue-300"
            : "text-[#344054] font-medium hover:bg-[#F2F4F7] dark:text-slate-300 dark:hover:bg-slate-800/60",
        )}
      >
        {ICONES[a.icone]}
        {a.nome}
      </Link>
    );
  };

  return (
    <div className="flex flex-col h-screen w-[16.5rem] max-w-[85vw] bg-white dark:bg-[#0F172A] border-r border-[#E4E7EC] dark:border-slate-800">
      {onNavigate && (
        <div className="lg:hidden flex justify-end px-2 pt-2">
          <button
            onClick={onNavigate}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Recorte da logo oficial (a imagem tem margens grandes); a arte não é alterada. */}
      <div className="px-5 pt-5 pb-2">
        <div
          role="img"
          aria-label="Vendy360"
          className="relative overflow-hidden"
          style={{ width: 150, height: 35 }}
        >
          <img
            src="/vendy360-logo.png"
            alt=""
            draggable={false}
            className="absolute max-w-none select-none"
            style={{ width: 199, height: 133, left: -21, top: -44 }}
          />
        </div>
      </div>

      <LojaSelector nomeLoja={nomeLoja} />

      <nav
        className="flex-1 overflow-y-auto px-3 py-1 flex flex-col gap-0.5"
        aria-label="Menu principal"
      >
        {principais.map(item)}
      </nav>

      <div className="px-3 pt-3 pb-2 border-t border-[#E4E7EC] dark:border-slate-800 flex flex-col gap-0.5">
        {rodape.map(item)}
      </div>

      <div className="px-4 py-3 border-t border-[#E4E7EC] dark:border-slate-800 flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-[#EEF3FF] text-[#1A44B4] font-semibold flex items-center justify-center shrink-0">
          {nomeUsuario.charAt(0).toUpperCase()}
        </div>
        <div className="flex flex-col min-w-0 flex-1">
          <span className="text-[15px] font-semibold truncate dark:text-white">{nomeUsuario}</span>
          <span className="text-[13px] text-[#667085]">
            {ROTULO_PAPEL[role ?? "admin"] ?? "Usuário"}
          </span>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              className="text-[13px] text-[#475467] hover:text-red-600 flex items-center gap-1"
              aria-label="Sair"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Sair do sistema?</AlertDialogTitle>
              <AlertDialogDescription>
                Você será desconectado e precisará fazer login novamente para acessar o sistema.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={handleSignOut} className="bg-red-600 hover:bg-red-700">
                Sair
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

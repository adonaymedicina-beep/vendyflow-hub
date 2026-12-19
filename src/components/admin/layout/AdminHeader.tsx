/**
 * VENDY360-DOC — Header global do Platform Admin
 * Arquivo: src/components/admin/layout/AdminHeader.tsx
 *
 * Breadcrumb, busca global (Ctrl+K), notificações, status da plataforma e
 * menu do administrador. No mobile expõe o botão do drawer da sidebar.
 */

import { Link, useNavigate } from "@tanstack/react-router";
import { Bell, Menu, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

export interface AdminNotification {
  id: string;
  title: string;
  description: string;
  at: string;
  to: string;
  read: boolean;
}

interface AdminHeaderProps {
  pageTitle: string;
  onOpenSearch: () => void;
  onOpenMobileNav: () => void;
  notifications: AdminNotification[];
  onMarkAllRead: () => void;
  onMarkRead: (id: string) => void;
}

export function AdminHeader({
  pageTitle,
  onOpenSearch,
  onOpenMobileNav,
  notifications,
  onMarkAllRead,
  onMarkRead,
}: AdminHeaderProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const unread = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-100">
      <div className="h-16 px-4 md:px-8 flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden text-slate-500"
          aria-label="Abrir menu"
          onClick={onOpenMobileNav}
        >
          <Menu className="w-5 h-5" />
        </Button>

        {/* Breadcrumb */}
        <nav className="hidden sm:flex items-center gap-2 text-[11px] font-black uppercase tracking-widest">
          <Link to="/admin" className="text-slate-300 hover:text-slate-500">
            Admin
          </Link>
          <span className="text-slate-200">/</span>
          <span className="text-slate-700">{pageTitle}</span>
        </nav>

        <div className="flex-1" />

        <button
          onClick={onOpenSearch}
          className="hidden md:flex items-center gap-2 h-10 px-3 rounded-xl bg-slate-50 border border-slate-100 text-slate-400 hover:text-slate-600 transition-colors w-64"
        >
          <Search className="w-4 h-4" />
          <span className="text-xs font-bold flex-1 text-left">Buscar...</span>
          <kbd className="text-[9px] font-black bg-white border border-slate-200 rounded px-1.5 py-0.5">
            ⌘K
          </kbd>
        </button>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden text-slate-500"
          aria-label="Buscar"
          onClick={onOpenSearch}
        >
          <Search className="w-5 h-5" />
        </Button>

        {/* Notificações */}
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Notificações"
              className="relative text-slate-500"
            >
              <Bell className="w-5 h-5" />
              {unread > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-80 p-0 rounded-2xl">
            <div className="p-4 flex items-center justify-between border-b border-slate-50">
              <p className="text-xs font-black uppercase tracking-widest text-slate-500">
                Notificações {unread > 0 && `(${unread})`}
              </p>
              {unread > 0 && (
                <button
                  onClick={onMarkAllRead}
                  className="text-[10px] font-black uppercase text-blue-600 hover:underline"
                >
                  Marcar lidas
                </button>
              )}
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-50">
              {notifications.length === 0 && (
                <p className="p-6 text-center text-xs font-bold text-slate-400">
                  Nenhuma notificação por aqui.
                </p>
              )}
              {notifications.map((n) => (
                <Link
                  key={n.id}
                  to={n.to}
                  onClick={() => onMarkRead(n.id)}
                  className={cn(
                    "block p-4 hover:bg-slate-50 transition-colors",
                    !n.read && "bg-blue-50/40",
                  )}
                >
                  <p className="text-[13px] font-black text-slate-800">{n.title}</p>
                  <p className="text-xs font-bold text-slate-400 mt-0.5">{n.description}</p>
                  <p className="text-[10px] font-bold text-slate-300 mt-1 uppercase">{n.at}</p>
                </Link>
              ))}
            </div>
          </PopoverContent>
        </Popover>

        {/* Status da plataforma */}
        <Badge className="hidden lg:flex bg-emerald-50 text-emerald-600 border-none font-black text-[10px] uppercase tracking-widest gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Sistema operacional
        </Badge>

        {/* Perfil */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-10 px-2 gap-2 font-black">
              <span className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center text-xs">
                {(user?.email ?? "A")[0]?.toUpperCase()}
              </span>
              <span className="hidden xl:block text-xs text-slate-600 max-w-[140px] truncate">
                {user?.email ?? "Admin"}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56 rounded-2xl">
            <DropdownMenuLabel className="font-black text-xs">
              {user?.email ?? "Administrador"}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="font-bold">
              <Link to="/admin/configuracoes">Configurações</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="font-bold">
              <Link to="/admin/seguranca">Segurança</Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="font-bold text-red-500"
              onClick={async () => {
                try {
                  await signOut();
                } finally {
                  navigate({ to: "/login" });
                }
              }}
            >
              Sair do painel
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

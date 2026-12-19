import * as React from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { can, resourceForPath } from "@/lib/permissions";
import { useMyRole } from "@/hooks/use-role";
import { NAV_GROUPS, type NavItem } from "@/components/layout/AppSidebar";

const casa = (path: string, href: string) =>
  href === "/app" ? path === "/app" : path === href || path.startsWith(href + "/");

/** Abas da área atual: os mesmos itens do menu, na mesma ordem, filtrados pelo papel. */
export function AreaTabs() {
  const { pathname } = useLocation();
  const { role } = useMyRole();
  const itens = React.useMemo<NavItem[]>(() => {
    const grupo = NAV_GROUPS.find((g) => g.items.some((it) => casa(pathname, it.href)));
    if (!grupo) return [];
    return grupo.items.filter((it) => {
      if (!role || role === "admin") return true;
      const r = resourceForPath(it.href);
      return r === null || can(role, r);
    });
  }, [pathname, role]);
  if (itens.length < 2) return null;
  const ativo = [...itens]
    .filter((it) => casa(pathname, it.href))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return (
    <nav aria-label="Abas da área" className="mb-5 -mx-1 overflow-x-auto border-b border-[#E4E7EC]">
      <ul className="flex gap-1 px-1 min-w-max">
        {itens.map((it) => (
          <li key={it.href}>
            <Link
              to={it.href}
              className={cn(
                "inline-block whitespace-nowrap px-3 py-2.5 text-[13px] border-b-2 -mb-px transition-colors",
                ativo?.href === it.href
                  ? "border-primary text-foreground font-semibold"
                  : "border-transparent text-muted-foreground hover:text-foreground font-medium",
              )}
            >
              {it.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

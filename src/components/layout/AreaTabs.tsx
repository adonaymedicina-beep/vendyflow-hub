import { Link, useLocation } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { abaAtiva, areaDaRota } from "@/lib/nav-areas";
import { useAreasVisiveis } from "@/components/layout/AppSidebar";

/** Abas da área atual, como no protótipo (só aparecem com 2 ou mais telas). */
export function AreaTabs() {
  const { pathname } = useLocation();
  const areas = useAreasVisiveis();
  const nome = areaDaRota(pathname)?.nome;
  const area = areas.find((a) => a.nome === nome);
  if (!area || area.tabs.length < 2) return null;
  const ativa = abaAtiva(area, pathname);
  return (
    <nav aria-label="Telas da área" className="mb-5 overflow-x-auto border-b border-[#E4E7EC]">
      <ul className="flex min-w-max">
        {area.tabs.map((t) => (
          <li key={t.href}>
            <Link
              to={t.href}
              className={cn(
                "inline-block whitespace-nowrap px-3.5 py-2.5 text-[14px] border-b-2 -mb-px transition-colors",
                ativa?.href === t.href
                  ? "border-[#1A56DB] text-[#101828] font-semibold"
                  : "border-transparent text-[#475467] font-medium hover:text-[#101828]",
              )}
            >
              {t.titulo}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

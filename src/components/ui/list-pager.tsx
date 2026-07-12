/**
 * VENDY360-DOC — Paginador híbrido para listagens
 * Arquivo: src/components/ui/list-pager.tsx
 *
 * Desktop: paginação numerada (Anterior / 1 2 3 … / Próxima).
 * Mobile: contador "Página X de Y" + botões Anterior / Próxima.
 *
 * Uso pareado com useQuery + .range(from, to) e count exato.
 */

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useIsMobile } from "@/hooks/use-mobile";

export interface ListPagerProps {
  page: number; // 0-indexed
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
  className?: string;
  isFetching?: boolean;
}

function buildPageWindow(current: number, totalPages: number): (number | "…")[] {
  // Sempre inclui 0, current-1, current, current+1, totalPages-1.
  const pages = new Set<number>();
  pages.add(0);
  pages.add(totalPages - 1);
  for (let i = current - 1; i <= current + 1; i++) {
    if (i >= 0 && i < totalPages) pages.add(i);
  }
  const sorted = Array.from(pages).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  let prev = -1;
  for (const p of sorted) {
    if (prev >= 0 && p - prev > 1) out.push("…");
    out.push(p);
    prev = p;
  }
  return out;
}

export function ListPager({
  page,
  pageSize,
  total,
  onPageChange,
  className,
  isFetching,
}: ListPagerProps) {
  const isMobile = useIsMobile();
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages - 1);
  const from = total === 0 ? 0 : currentPage * pageSize + 1;
  const to = Math.min((currentPage + 1) * pageSize, total);

  if (total === 0) return null;

  const canPrev = currentPage > 0 && !isFetching;
  const canNext = currentPage < totalPages - 1 && !isFetching;

  return (
    <div
      className={cn(
        "flex flex-col md:flex-row md:items-center md:justify-between gap-3 pt-4",
        className,
      )}
    >
      <div className="text-xs text-slate-500 text-center md:text-left">
        Mostrando{" "}
        <span className="font-semibold text-slate-700">
          {from}–{to}
        </span>{" "}
        de <span className="font-semibold text-slate-700">{total}</span>
      </div>

      {isMobile ? (
        <div className="flex items-center justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!canPrev}
            onClick={() => onPageChange(currentPage - 1)}
            className="gap-1 rounded-xl"
          >
            <ChevronLeft className="h-4 w-4" /> Anterior
          </Button>
          <span className="text-xs font-semibold text-slate-600">
            Página {currentPage + 1} de {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!canNext}
            onClick={() => onPageChange(currentPage + 1)}
            className="gap-1 rounded-xl"
          >
            Próxima <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            disabled={!canPrev}
            onClick={() => onPageChange(currentPage - 1)}
            className="gap-1 rounded-lg"
          >
            <ChevronLeft className="h-4 w-4" /> Anterior
          </Button>
          {buildPageWindow(currentPage, totalPages).map((p, idx) =>
            p === "…" ? (
              <span key={`e-${idx}`} className="px-2 text-slate-400">
                …
              </span>
            ) : (
              <Button
                key={p}
                variant={p === currentPage ? "default" : "ghost"}
                size="sm"
                onClick={() => onPageChange(p)}
                className={cn(
                  "min-w-[36px] rounded-lg",
                  p === currentPage && "bg-indigo-600 hover:bg-indigo-700 text-white",
                )}
              >
                {p + 1}
              </Button>
            ),
          )}
          <Button
            variant="ghost"
            size="sm"
            disabled={!canNext}
            onClick={() => onPageChange(currentPage + 1)}
            className="gap-1 rounded-lg"
          >
            Próxima <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

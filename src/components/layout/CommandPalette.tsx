/**
 * VENDY360-DOC — Command Palette (Ctrl+K)
 * Arquivo: src/components/layout/CommandPalette.tsx
 *
 * Paleta de comandos para busca rápida e navegação em ~55 páginas do sistema.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import * as React from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface PaletteItem {
  title: string;
  href: string;
  group: string;
  icon?: React.ReactNode;
}

interface CommandPaletteProps {
  items: PaletteItem[];
  /** Renderiza também um botão de gatilho (default: só o listener Ctrl/⌘+K). */
  showTrigger?: boolean;
}

export function CommandPalette({ items, showTrigger = false }: CommandPaletteProps) {
  const [open, setOpen] = React.useState(false);
  const navigate = useNavigate();

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const grouped = React.useMemo(() => {
    const map = new Map<string, PaletteItem[]>();
    for (const it of items) {
      if (!map.has(it.group)) map.set(it.group, []);
      map.get(it.group)!.push(it);
    }
    return Array.from(map.entries());
  }, [items]);

  return (
    <>
      {showTrigger && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setOpen(true)}
          className={cn(
            "w-full justify-between gap-2 text-xs text-muted-foreground",
            "border-slate-200 dark:border-slate-800",
          )}
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5" />
            Buscar página…
          </span>
          <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
            ⌘K
          </kbd>
        </Button>
      )}

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Buscar páginas, módulos, ações…" />
        <CommandList>
          <CommandEmpty>Nada encontrado.</CommandEmpty>
          {grouped.map(([group, groupItems], idx) => (
            <React.Fragment key={group}>
              {idx > 0 && <CommandSeparator />}
              <CommandGroup heading={group}>
                {groupItems.map((it) => (
                  <CommandItem
                    key={it.href}
                    value={`${it.title} ${it.group}`}
                    onSelect={() => {
                      setOpen(false);
                      navigate({ to: it.href });
                    }}
                    className="gap-2"
                  >
                    {it.icon}
                    <span>{it.title}</span>
                    <span className="ml-auto text-[10px] uppercase tracking-wider text-muted-foreground">
                      {it.href}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </React.Fragment>
          ))}
        </CommandList>
      </CommandDialog>
    </>
  );
}

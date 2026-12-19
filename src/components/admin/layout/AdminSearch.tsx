/**
 * VENDY360-DOC — Busca global do Platform Admin (Ctrl+K)
 * Arquivo: src/components/admin/layout/AdminSearch.tsx
 *
 * Command palette que pesquisa navegação, tenants, chamados e waitlist.
 * A busca no backend é debounced para evitar chamadas duplicadas.
 */

import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { ADMIN_NAV } from "@/components/admin/nav-config";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { supabase } from "@/integrations/supabase/client";
import { Building2, LifeBuoy, Clock } from "lucide-react";

interface Hit {
  id: string;
  label: string;
  sub?: string;
  to: string;
}

export function AdminSearch({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query, 250);
  const [tenants, setTenants] = useState<Hit[]>([]);
  const [tickets, setTickets] = useState<Hit[]>([]);
  const [waitlist, setWaitlist] = useState<Hit[]>([]);

  // Busca global no backend (tenants / chamados / waitlist)
  useEffect(() => {
    let cancelled = false;
    const term = debounced.trim();
    if (term.length < 2) {
      setTenants([]);
      setTickets([]);
      setWaitlist([]);
      return;
    }

    (async () => {
      const [t, s, w] = await Promise.all([
        supabase
          .from("tenants")
          .select("id, store_name, slug, plan")
          .ilike("store_name", `%${term}%`)
          .limit(5),
        supabase
          .from("support_tickets")
          .select("id, subject, status")
          .ilike("subject", `%${term}%`)
          .limit(5),
        supabase.from("waitlist").select("id, name, email").ilike("email", `%${term}%`).limit(5),
      ]);
      if (cancelled) return;
      setTenants(
        (t.data ?? []).map((r: any) => ({
          id: r.id,
          label: r.store_name,
          sub: `${r.plan} • ${r.slug}`,
          to: `/admin/tenants/${r.id}`,
        })),
      );
      setTickets(
        (s.data ?? []).map((r: any) => ({
          id: r.id,
          label: r.subject ?? "Chamado",
          sub: r.status,
          to: "/admin/suporte",
        })),
      );
      setWaitlist(
        (w.data ?? []).map((r: any) => ({
          id: r.id,
          label: r.email,
          sub: r.name ?? "Waitlist",
          to: "/admin/waitlist",
        })),
      );
    })();

    return () => {
      cancelled = true;
    };
  }, [debounced]);

  const go = (to: string) => {
    onOpenChange(false);
    setQuery("");
    navigate({ to });
  };

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput
        placeholder="Buscar tenants, usuários, chamados, waitlist..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>

        {tenants.length > 0 && (
          <CommandGroup heading="Tenants">
            {tenants.map((h) => (
              <CommandItem key={h.id} value={`tenant-${h.label}`} onSelect={() => go(h.to)}>
                <Building2 className="w-4 h-4 mr-2 text-slate-400" />
                <span className="font-bold">{h.label}</span>
                <span className="ml-2 text-xs text-slate-400">{h.sub}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {tickets.length > 0 && (
          <CommandGroup heading="Chamados">
            {tickets.map((h) => (
              <CommandItem key={h.id} value={`ticket-${h.label}`} onSelect={() => go(h.to)}>
                <LifeBuoy className="w-4 h-4 mr-2 text-slate-400" />
                <span className="font-bold">{h.label}</span>
                <span className="ml-2 text-xs text-slate-400">{h.sub}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {waitlist.length > 0 && (
          <CommandGroup heading="Waitlist">
            {waitlist.map((h) => (
              <CommandItem key={h.id} value={`waitlist-${h.label}`} onSelect={() => go(h.to)}>
                <Clock className="w-4 h-4 mr-2 text-slate-400" />
                <span className="font-bold">{h.label}</span>
                <span className="ml-2 text-xs text-slate-400">{h.sub}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        <CommandGroup heading="Navegação">
          {ADMIN_NAV.flatMap((g) => g.items).map((item) => (
            <CommandItem key={item.to} value={`nav-${item.label}`} onSelect={() => go(item.to)}>
              <item.icon className="w-4 h-4 mr-2 text-slate-400" />
              <span className="font-bold">{item.label}</span>
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}

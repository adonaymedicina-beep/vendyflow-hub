/**
 * Busca de cliente: nome, WhatsApp/telefone, CPF ou e-mail.
 * Procura no banco enquanto digita (até 8 resultados) e abre o perfil completo ao escolher.
 */
import * as React from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { cn } from "@/lib/utils";
import { montarFiltroBusca } from "@/lib/cliente-busca";

type Resultado = {
  id: string;
  nome: string;
  whatsapp: string | null;
  email: string | null;
  documento: string | null;
  total_compras: number | null;
  ultima_compra: string | null;
};

const brl = (cents: number | null | undefined) =>
  ((cents ?? 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function ClienteBusca({ className }: { className?: string }) {
  const navigate = useNavigate();
  const { tenantId } = useTenant();
  const [texto, setTexto] = React.useState("");
  const [termo, setTermo] = React.useState("");
  const [aberto, setAberto] = React.useState(false);
  const [ativo, setAtivo] = React.useState(0);
  const caixa = React.useRef<HTMLDivElement>(null);

  // Espera 250 ms depois de parar de digitar antes de procurar
  React.useEffect(() => {
    const t = setTimeout(() => setTermo(texto), 250);
    return () => clearTimeout(t);
  }, [texto]);

  const filtro = montarFiltroBusca(termo);
  const { data: resultados = [], isFetching } = useQuery({
    queryKey: ["cliente-busca", tenantId, filtro],
    enabled: !!tenantId && !!filtro,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clientes")
        .select("id, nome, whatsapp, email, documento, total_compras, ultima_compra")
        .eq("tenant_id", tenantId!)
        .or(filtro!)
        .order("nome", { ascending: true })
        .limit(8);
      if (error) throw error;
      return (data ?? []) as Resultado[];
    },
  });

  React.useEffect(() => setAtivo(0), [filtro]);

  // Fecha ao clicar fora
  React.useEffect(() => {
    const fora = (e: MouseEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, []);

  const abrirPerfil = (id: string) => {
    setAberto(false);
    setTexto("");
    setTermo("");
    navigate({ to: "/app/crm/cliente/$id", params: { id } });
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      setAberto(false);
      return;
    }
    if (!resultados.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAberto(true);
      setAtivo((a) => (a + 1) % resultados.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setAtivo((a) => (a - 1 + resultados.length) % resultados.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      abrirPerfil(resultados[ativo].id);
    }
  };

  const mostrarLista = aberto && !!filtro;

  return (
    <div ref={caixa} className={cn("relative", className)} data-testid="cliente-busca">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]"
        aria-hidden="true"
      />
      <input
        type="text"
        value={texto}
        onChange={(e) => {
          setTexto(e.target.value);
          setAberto(true);
        }}
        onFocus={() => setAberto(true)}
        onKeyDown={onKeyDown}
        placeholder="Buscar cliente"
        aria-label="Buscar cliente por nome, telefone, CPF ou e-mail"
        role="combobox"
        aria-expanded={mostrarLista}
        aria-controls="cliente-busca-lista"
        autoComplete="off"
        className="h-9 w-full rounded-lg border border-[#D0D5DD] bg-white pl-9 pr-8 text-sm text-[#101828] placeholder:text-[#667085] focus:border-[#1A56DB] focus:outline-none focus:ring-2 focus:ring-[#1A56DB]/20"
      />
      {texto && (
        <button
          type="button"
          onClick={() => {
            setTexto("");
            setTermo("");
          }}
          aria-label="Limpar busca"
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-[#667085] hover:text-[#101828]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}

      {mostrarLista && (
        <ul
          id="cliente-busca-lista"
          role="listbox"
          className="absolute right-0 top-full z-50 mt-1 max-h-[26rem] w-[min(26rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-[#E4E7EC] bg-white p-1 shadow-lg"
        >
          {resultados.length === 0 ? (
            <li className="px-3 py-3 text-sm text-[#667085]">
              {isFetching ? "Procurando…" : "Nenhuma cliente encontrada."}
            </li>
          ) : (
            resultados.map((c, i) => (
              <li key={c.id} role="option" aria-selected={i === ativo}>
                <button
                  type="button"
                  onMouseEnter={() => setAtivo(i)}
                  onClick={() => abrirPerfil(c.id)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left",
                    i === ativo ? "bg-[#EEF3FF]" : "hover:bg-[#F2F4F7]",
                  )}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF3FF] text-[13px] font-semibold text-[#1A44B4]">
                    {c.nome.trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-[#101828]">
                      {c.nome}
                    </span>
                    <span className="block truncate text-xs text-[#667085]">
                      {[c.whatsapp || "Sem telefone", c.email].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-xs font-medium text-[#344054]">
                      {brl(c.total_compras)}
                    </span>
                    <span className="block text-[11px] text-[#667085]">
                      {c.ultima_compra
                        ? `última ${new Date(c.ultima_compra).toLocaleDateString("pt-BR")}`
                        : "sem compras"}
                    </span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}

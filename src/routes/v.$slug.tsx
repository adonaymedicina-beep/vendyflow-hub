import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/v/$slug")({ component: VitrinePublica });

type Item = {
  id: string;
  nome: string;
  descricao: string | null;
  preco: number | null;
  destaque: boolean;
  foto: string | null;
  disponivel: boolean;
  tamanhos: string[];
};

const brl = (c: number) =>
  (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function ReservaSheet({
  slug,
  item,
  cor,
  onClose,
}: {
  slug: string;
  item: Item;
  cor: string;
  onClose: () => void;
}) {
  const [tam, setTam] = useState(item.tamanhos?.length === 1 ? item.tamanhos[0] : "");
  const [nome, setNome] = useState("");
  const [tel, setTel] = useState("");
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [feita, setFeita] = useState<{ expira_em: string } | null>(null);

  const reservar = async () => {
    setErro(null);
    if (item.tamanhos?.length > 0 && !tam) return setErro("Escolha o tamanho");
    setBusy(true);
    const { data, error } = await supabase.rpc("vitrine_reservar" as any, {
      p_slug: slug,
      p_produto: item.id,
      p_tamanho: tam,
      p_nome: nome,
      p_telefone: tel,
    });
    setBusy(false);
    const r = data as any;
    if (error || !r?.ok)
      return setErro(r?.erro || "Não foi possível reservar agora. Tente de novo.");
    setFeita({ expira_em: r.expira_em });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-t-2xl bg-white p-5 sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {feita ? (
          <div className="space-y-3 text-center">
            <h2 className="text-lg font-semibold">Reserva feita</h2>
            <p className="text-sm text-[#475467]">
              {item.nome} está guardada para você até{" "}
              {new Date(feita.expira_em).toLocaleString("pt-BR", {
                day: "2-digit",
                month: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })}
              . A loja vai confirmar o pagamento com você; passado o prazo, a peça volta para a
              venda.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="h-11 w-full rounded-lg font-semibold text-white"
              style={{ background: cor }}
            >
              Fechar
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">{item.nome}</h2>
            {item.preco != null && <p className="text-base font-semibold">{brl(item.preco)}</p>}
            {item.tamanhos?.length > 0 && (
              <div>
                <p className="mb-1 text-xs text-[#667085]">Tamanho</p>
                <div className="flex flex-wrap gap-2">
                  {item.tamanhos.map((t) => (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={tam === t}
                      onClick={() => setTam(t)}
                      className={
                        "h-9 min-w-9 rounded-lg border px-3 text-sm font-medium " +
                        (tam === t
                          ? "border-[#101828] bg-[#101828] text-white"
                          : "border-[#E4E7EC] text-[#344054]")
                      }
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Seu nome"
              maxLength={80}
              className="h-11 w-full rounded-lg border border-[#E4E7EC] px-3 text-sm"
            />
            <input
              value={tel}
              onChange={(e) => setTel(e.target.value)}
              placeholder="Seu WhatsApp com DDD"
              inputMode="tel"
              className="h-11 w-full rounded-lg border border-[#E4E7EC] px-3 text-sm"
            />
            {erro && <p className="text-sm text-[#B42318]">{erro}</p>}
            <button
              type="button"
              disabled={busy}
              onClick={reservar}
              className="h-11 w-full rounded-lg font-semibold text-white disabled:opacity-50"
              style={{ background: cor }}
            >
              {busy ? "Reservando…" : "Reservar por 48 horas"}
            </button>
            <button type="button" onClick={onClose} className="w-full text-sm text-[#667085]">
              Cancelar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function VitrinePublica() {
  const { slug } = useParams({ from: "/v/$slug" });
  const [aberto, setAberto] = useState<Item | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["vitrine", slug],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("vitrine_publica" as any, { p_slug: slug });
      if (error) throw error;
      return data as any;
    },
  });

  if (isLoading) return <div className="p-10 text-center text-sm text-[#667085]">Carregando…</div>;
  if (!data)
    return (
      <div className="p-10 text-center text-sm text-[#667085]">
        Esta vitrine não está disponível.
      </div>
    );

  const cor = /^#[0-9a-fA-F]{6}$/.test(data.cor || "") ? data.cor : "#1A56DB";
  const itens: Item[] = data.itens || [];
  const zap = String(data.whatsapp || "").replace(/\D/g, "");
  const pedir = (i: Item) =>
    `https://wa.me/${zap}?text=${encodeURIComponent(`Olá! Tenho interesse em: ${i.nome}`)}`;

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-[#101828]">
      <header className="border-b border-[#E4E7EC] bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4">
          {data.logo && (
            <img src={data.logo} alt="" className="h-10 w-10 rounded-full object-cover" />
          )}
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold">{data.titulo || "Vitrine"}</h1>
            {data.descricao && <p className="truncate text-sm text-[#475467]">{data.descricao}</p>}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        {itens.length === 0 ? (
          <p className="py-16 text-center text-sm text-[#667085]">
            Nenhum produto na vitrine por enquanto.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {itens.map((i) => (
              <article
                key={i.id}
                className="overflow-hidden rounded-xl border border-[#E4E7EC] bg-white"
              >
                <div className="aspect-[3/4] bg-[#F2F4F7]">
                  {i.foto && (
                    <img
                      src={i.foto}
                      alt={i.nome}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="space-y-1 p-3">
                  {i.destaque && (
                    <span className="text-[11px] font-medium" style={{ color: cor }}>
                      Destaque
                    </span>
                  )}
                  <h2 className="line-clamp-2 text-sm font-medium">{i.nome}</h2>
                  {i.preco != null && <p className="text-sm font-semibold">{brl(i.preco)}</p>}
                  {i.tamanhos?.length > 0 && (
                    <p className="text-xs text-[#667085]">Tam.: {i.tamanhos.join(" · ")}</p>
                  )}
                  {i.disponivel ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setAberto(i)}
                        className="mt-2 block w-full rounded-lg py-2 text-center text-sm font-medium text-white"
                        style={{ background: cor }}
                      >
                        Reservar por 48 horas
                      </button>
                      {zap && (
                        <a
                          href={pedir(i)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block pt-1 text-center text-xs text-[#667085] underline"
                        >
                          Falar no WhatsApp
                        </a>
                      )}
                    </>
                  ) : (
                    <p className="mt-2 text-center text-xs text-[#667085]">Esgotado</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
      {aberto && (
        <ReservaSheet slug={slug} item={aberto} cor={cor} onClose={() => setAberto(null)} />
      )}
      {(data.instagram || data.endereco) && (
        <footer className="mx-auto max-w-5xl px-4 pb-8 text-center text-xs text-[#667085]">
          {data.instagram && <span>{data.instagram}</span>}
          {data.instagram && data.endereco && <span> · </span>}
          {data.endereco && <span>{data.endereco}</span>}
        </footer>
      )}
    </div>
  );
}

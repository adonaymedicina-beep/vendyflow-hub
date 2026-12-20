import { createFileRoute, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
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

function VitrinePublica() {
  const { slug } = useParams({ from: "/v/$slug" });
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
                    zap && (
                      <a
                        href={pedir(i)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 block rounded-lg py-2 text-center text-sm font-medium text-white"
                        style={{ background: cor }}
                      >
                        Pedir no WhatsApp
                      </a>
                    )
                  ) : (
                    <p className="mt-2 text-center text-xs text-[#667085]">Esgotado</p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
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

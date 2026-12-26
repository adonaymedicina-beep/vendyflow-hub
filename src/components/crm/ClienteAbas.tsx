/**
 * Abas do perfil da cliente: Compras, Mensagens e Contatos.
 * Mostram TUDO da cliente, sem limite: todas as compras (com itens e pagamentos),
 * o histórico de WhatsApp (enviado pelo sistema + conversa com a Lu) e os contatos/pesquisas.
 */
import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const brl = (cents: number | null | undefined) =>
  ((cents ?? 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const soData = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");

const FORMAS: Record<string, string> = {
  dinheiro: "Dinheiro",
  pix: "Pix",
  cartao_credito: "Cartão de crédito",
  cartao_debito: "Cartão de débito",
  credito: "Cartão de crédito",
  debito: "Cartão de débito",
  crediario: "Crediário",
  credito_cliente: "Crédito da cliente",
  vale: "Vale",
};
const forma = (f: string) =>
  FORMAS[f] ?? f.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function Vazio({ children }: { children: React.ReactNode }) {
  return <p className="py-10 text-center text-sm text-[#667085]">{children}</p>;
}

function Cartao({
  titulo,
  direita,
  children,
}: {
  titulo: string;
  direita?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold text-[#101828]">{titulo}</h2>
        {direita && <span className="text-xs text-[#667085]">{direita}</span>}
      </div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* MENSAGENS: dados compartilhados com o resumo do perfil              */
/* ------------------------------------------------------------------ */

export type MensagemCliente = {
  id: string;
  /** "loja" = saiu da loja (sistema ou Lu); "cliente" = veio da cliente */
  lado: "loja" | "cliente";
  origem: "sistema" | "lu";
  texto: string;
  quando: string;
  situacao?: string;
};

function situacaoEnvio(m: any): string {
  if (m.erro) return "Falhou";
  if (m.lido_em) return "Lida";
  if (m.entregue_em || m.entrega === "entregue") return "Entregue";
  const st = String(m.status ?? "").toLowerCase();
  if (st.startsWith("envi")) return "Enviada";
  if (st.startsWith("pend") || st.startsWith("agend") || st.startsWith("fila")) return "Na fila";
  return m.status ? String(m.status) : "—";
}

/** Todas as mensagens da cliente em ordem: enviadas pelo sistema + conversa com a Lu. */
export function useMensagensCliente(
  clienteId: string,
  tenantId: string | null | undefined,
  whatsapp?: string | null,
) {
  const digitos = (whatsapp ?? "").replace(/\D/g, "");
  const final = digitos.length >= 8 ? digitos.slice(-8) : "";
  return useQuery({
    queryKey: ["cliente-mensagens", clienteId, tenantId, final],
    enabled: !!tenantId && !!clienteId,
    queryFn: async (): Promise<MensagemCliente[]> => {
      const [fila, conv] = await Promise.all([
        supabase
          .from("fila_mensagens")
          .select(
            "id, mensagem, status, erro, entrega, entregue_em, lido_em, enviado_em, created_at",
          )
          .eq("tenant_id", tenantId!)
          .eq("cliente_id", clienteId)
          .order("created_at", { ascending: true }),
        supabase
          .from("lubot_conversas")
          .select("id")
          .eq("tenant_id", tenantId!)
          .or(
            final
              ? `cliente_id.eq.${clienteId},telefone.ilike.%${final}`
              : `cliente_id.eq.${clienteId}`,
          ),
      ]);
      const lista: MensagemCliente[] = [];
      for (const m of (fila.data ?? []) as any[]) {
        lista.push({
          id: `f-${m.id}`,
          lado: "loja",
          origem: "sistema",
          texto: String(m.mensagem ?? ""),
          quando: m.enviado_em ?? m.created_at,
          situacao: situacaoEnvio(m),
        });
      }
      const convIds = ((conv.data ?? []) as any[]).map((c) => c.id as string);
      if (convIds.length) {
        const { data: msgs } = await supabase
          .from("lubot_mensagens")
          .select("id, role, content, created_at")
          .eq("tenant_id", tenantId!)
          .in("conversa_id", convIds)
          .in("role", ["user", "assistant"])
          .order("created_at", { ascending: true });
        for (const m of (msgs ?? []) as any[]) {
          if (!m.content) continue;
          lista.push({
            id: `l-${m.id}`,
            lado: m.role === "user" ? "cliente" : "loja",
            origem: m.role === "user" ? "sistema" : "lu",
            texto: String(m.content),
            quando: m.created_at,
          });
        }
      }
      return lista.sort((a, b) => +new Date(a.quando) - +new Date(b.quando));
    },
  });
}

export function MensagensTab({
  clienteId,
  tenantId,
  whatsapp,
}: {
  clienteId: string;
  tenantId: string | null | undefined;
  whatsapp?: string | null;
}) {
  const { data: msgs = [], isLoading } = useMensagensCliente(clienteId, tenantId, whatsapp);
  let diaAnterior = "";
  return (
    <Cartao
      titulo="Histórico de mensagens"
      direita={msgs.length ? `${msgs.length} mensagens` : undefined}
    >
      {isLoading ? (
        <Vazio>Carregando mensagens…</Vazio>
      ) : msgs.length === 0 ? (
        <Vazio>
          Nenhuma mensagem ainda. As mensagens enviadas pelo sistema e as conversas com a Lu vão
          aparecer aqui.
        </Vazio>
      ) : (
        <div className="space-y-2" data-testid="lista-mensagens">
          {msgs.map((m) => {
            const dia = soData(m.quando);
            const mostraDia = dia !== diaAnterior;
            diaAnterior = dia;
            const daLoja = m.lado === "loja";
            return (
              <React.Fragment key={m.id}>
                {mostraDia && (
                  <div className="py-2 text-center text-[11px] font-medium text-[#667085]">
                    {dia}
                  </div>
                )}
                <div className={cn("flex", daLoja ? "justify-end" : "justify-start")}>
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm sm:max-w-[70%]",
                      daLoja ? "bg-[#EEF3FF] text-[#101828]" : "bg-[#F2F4F7] text-[#101828]",
                    )}
                  >
                    <div className="whitespace-pre-wrap break-words">{m.texto}</div>
                    <div className="mt-1 text-[11px] text-[#667085]">
                      {dataHora(m.quando).slice(-5)}
                      {daLoja && ` · ${m.origem === "lu" ? "Lu" : "Enviada pelo sistema"}`}
                      {m.situacao && ` · ${m.situacao}`}
                    </div>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
      )}
      <p className="mt-4 border-t border-[#EAECF0] pt-3 text-xs text-[#667085]">
        Aparecem aqui as mensagens enviadas pelo sistema e as conversas com a Lu. Respostas que a
        cliente envia direto para o WhatsApp do celular da loja não passam pelo sistema.
      </p>
    </Cartao>
  );
}

/* ------------------------------------------------------------------ */
/* COMPRAS                                                             */
/* ------------------------------------------------------------------ */

function emLotes<T>(arr: T[], n: number): T[][] {
  const r: T[][] = [];
  for (let i = 0; i < arr.length; i += n) r.push(arr.slice(i, i + n));
  return r;
}

export function ComprasTab({
  clienteId,
  tenantId,
}: {
  clienteId: string;
  tenantId: string | null | undefined;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ["cliente-compras-completo", clienteId, tenantId],
    enabled: !!tenantId && !!clienteId,
    queryFn: async () => {
      const { data: vendas, error } = await supabase
        .from("vendas")
        .select("id, total, subtotal, desconto, status, created_at, observacao, vendedor_id")
        .eq("tenant_id", tenantId!)
        .eq("cliente_id", clienteId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const ids = (vendas ?? []).map((v: any) => v.id as string);
      const lotes = emLotes(ids, 100);
      const [itens, pags, trocas, func] = await Promise.all([
        Promise.all(
          lotes.map((l) =>
            supabase
              .from("itens_venda")
              .select(
                "venda_id, quantidade, preco_unitario, total, desconto, produtos(nome), produto_variantes(tamanho, cor)",
              )
              .eq("tenant_id", tenantId!)
              .in("venda_id", l),
          ),
        ),
        Promise.all(
          lotes.map((l) =>
            supabase
              .from("pagamentos_venda")
              .select("venda_id, forma_pagamento, valor, parcelas, status")
              .eq("tenant_id", tenantId!)
              .in("venda_id", l),
          ),
        ),
        supabase
          .from("trocas")
          .select("id, tipo, motivo, status, venda_id, created_at")
          .eq("tenant_id", tenantId!)
          .eq("cliente_id", clienteId)
          .order("created_at", { ascending: false }),
        supabase.from("funcionarios").select("id, nome").eq("tenant_id", tenantId!),
      ]);
      return {
        vendas: (vendas ?? []) as any[],
        itens: itens.flatMap((r) => (r.data ?? []) as any[]),
        pagamentos: pags.flatMap((r) => (r.data ?? []) as any[]),
        trocas: (trocas.data ?? []) as any[],
        vendedoras: (func.data ?? []) as { id: string; nome: string }[],
      };
    },
  });

  if (isLoading)
    return (
      <Cartao titulo="Compras">
        <Vazio>Carregando compras…</Vazio>
      </Cartao>
    );
  const { vendas = [], itens = [], pagamentos = [], trocas = [], vendedoras = [] } = data ?? {};
  if (vendas.length === 0)
    return (
      <Cartao titulo="Compras">
        <Vazio>Esta cliente ainda não comprou.</Vazio>
      </Cartao>
    );

  const validas = vendas.filter((v) => v.status !== "cancelada");
  const gasto = validas.reduce((s, v) => s + (v.total ?? 0), 0);
  const nomeVend = (id: string | null) => vendedoras.find((f) => f.id === id)?.nome;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[#E4E7EC] bg-[#E4E7EC] lg:grid-cols-4">
        {(
          [
            ["Compras", String(validas.length)],
            ["Total gasto", brl(gasto)],
            ["Ticket médio", brl(validas.length ? Math.round(gasto / validas.length) : 0)],
            ["Canceladas", String(vendas.length - validas.length)],
          ] as [string, string][]
        ).map(([l, v]) => (
          <div key={l} className="bg-white px-4 py-3">
            <div className="text-[13px] text-[#475467]">{l}</div>
            <div className="text-[17px] font-semibold text-[#101828]">{v}</div>
          </div>
        ))}
      </div>

      <div className="space-y-3" data-testid="lista-compras">
        {vendas.map((v) => {
          const its = itens.filter((i) => i.venda_id === v.id);
          const pgs = pagamentos.filter((p) => p.venda_id === v.id);
          const cancelada = v.status === "cancelada";
          return (
            <section key={v.id} className="rounded-xl border border-[#E4E7EC] bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-[#101828]">
                    Venda #{String(v.id).slice(0, 6)}
                    {cancelada && (
                      <span className="ml-2 rounded-full bg-[#FEF3F2] px-2 py-0.5 text-xs font-medium text-[#B42318]">
                        cancelada
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#667085]">
                    {dataHora(v.created_at)}
                    {nomeVend(v.vendedor_id) ? ` · ${nomeVend(v.vendedor_id)}` : ""}
                  </div>
                </div>
                <div
                  className={cn(
                    "text-base font-semibold",
                    cancelada ? "text-[#98A2B3] line-through" : "text-[#101828]",
                  )}
                >
                  {brl(v.total)}
                </div>
              </div>

              {its.length > 0 && (
                <table className="mt-3 w-full text-sm">
                  <tbody>
                    {its.map((i, k) => {
                      const detalhe = [i.produto_variantes?.tamanho, i.produto_variantes?.cor]
                        .filter(Boolean)
                        .join(" · ");
                      return (
                        <tr key={k} className="border-t border-[#EAECF0]">
                          <td className="py-2 pr-3 text-[#101828]">
                            {i.produtos?.nome ?? "Produto"}
                            {detalhe && (
                              <span className="ml-2 text-xs text-[#667085]">{detalhe}</span>
                            )}
                          </td>
                          <td className="py-2 pr-3 text-right text-[#475467]">
                            {i.quantidade} × {brl(i.preco_unitario)}
                          </td>
                          <td className="py-2 text-right font-medium">{brl(i.total)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-[#EAECF0] pt-2 text-xs text-[#667085]">
                {pgs.map((p, k) => (
                  <span key={k}>
                    {forma(p.forma_pagamento)}
                    {p.parcelas > 1 ? ` em ${p.parcelas}x` : ""}: {brl(p.valor)}
                  </span>
                ))}
                {(v.desconto ?? 0) > 0 && <span>Desconto: {brl(v.desconto)}</span>}
                {v.observacao && <span>Obs.: {v.observacao}</span>}
              </div>
            </section>
          );
        })}
      </div>

      {trocas.length > 0 && (
        <Cartao titulo="Trocas e devoluções" direita={`${trocas.length}`}>
          <ul className="divide-y divide-[#EAECF0] text-sm">
            {trocas.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="text-[#101828]">
                  {t.tipo === "devolucao" ? "Devolução" : "Troca"}
                  {t.venda_id ? ` · venda #${String(t.venda_id).slice(0, 6)}` : ""}
                  {t.motivo ? <span className="text-[#667085]"> — {t.motivo}</span> : null}
                </span>
                <span className="text-xs text-[#667085]">{dataHora(t.created_at)}</span>
              </li>
            ))}
          </ul>
        </Cartao>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* CONTATOS e pesquisas                                                */
/* ------------------------------------------------------------------ */

export function ContatosTab({
  clienteId,
  tenantId,
}: {
  clienteId: string;
  tenantId: string | null | undefined;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ["cliente-contatos", clienteId, tenantId],
    enabled: !!tenantId && !!clienteId,
    queryFn: async () => {
      const [inter, nps, csat, func] = await Promise.all([
        supabase
          .from("interacoes_cliente")
          .select("id, tipo, detalhes, created_at, vendedor_id")
          .eq("tenant_id", tenantId!)
          .eq("cliente_id", clienteId)
          .order("created_at", { ascending: false }),
        supabase
          .from("nps_respostas")
          .select("id, nota, comentario, created_at")
          .eq("tenant_id", tenantId!)
          .eq("cliente_id", clienteId)
          .order("created_at", { ascending: false }),
        supabase
          .from("csat_respostas")
          .select("id, nota, comentario, created_at")
          .eq("tenant_id", tenantId!)
          .eq("cliente_id", clienteId)
          .order("created_at", { ascending: false }),
        supabase.from("funcionarios").select("id, nome").eq("tenant_id", tenantId!),
      ]);
      return {
        inter: (inter.data ?? []) as any[],
        nps: (nps.data ?? []) as any[],
        csat: (csat.data ?? []) as any[],
        func: (func.data ?? []) as { id: string; nome: string }[],
      };
    },
  });
  if (isLoading)
    return (
      <Cartao titulo="Contatos">
        <Vazio>Carregando…</Vazio>
      </Cartao>
    );
  const { inter = [], nps = [], csat = [], func = [] } = data ?? {};

  const detalhe = (d: any) => {
    if (!d) return "";
    if (typeof d === "string") return d;
    if (typeof d.mensagem === "string") return d.mensagem;
    if (typeof d.observacao === "string") return d.observacao;
    if (typeof d.descricao === "string") return d.descricao;
    return Object.entries(d)
      .filter(([, v]) => v !== null && v !== "" && typeof v !== "object")
      .map(([k, v]) => `${k}: ${v}`)
      .join(" · ");
  };

  return (
    <div className="space-y-4">
      <Cartao
        titulo="Contatos com a cliente"
        direita={inter.length ? `${inter.length}` : undefined}
      >
        {inter.length === 0 ? (
          <Vazio>Nenhum contato registrado ainda.</Vazio>
        ) : (
          <ul className="divide-y divide-[#EAECF0] text-sm" data-testid="lista-contatos">
            {inter.map((i) => (
              <li key={i.id} className="py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-[#101828]">
                    {String(i.tipo ?? "contato").replace(/_/g, " ")}
                  </span>
                  <span className="text-xs text-[#667085]">
                    {dataHora(i.created_at)}
                    {func.find((f) => f.id === i.vendedor_id)
                      ? ` · ${func.find((f) => f.id === i.vendedor_id)!.nome}`
                      : ""}
                  </span>
                </div>
                {detalhe(i.detalhes) && (
                  <div className="mt-0.5 text-[13px] text-[#475467]">{detalhe(i.detalhes)}</div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Cartao>

      <Cartao titulo="Pesquisas de satisfação (NPS e CSAT)">
        {nps.length + csat.length === 0 ? (
          <Vazio>Nenhuma resposta ainda.</Vazio>
        ) : (
          <ul className="divide-y divide-[#EAECF0] text-sm">
            {[
              ...nps.map((r) => ({ ...r, tipo: "NPS", max: 10 })),
              ...csat.map((r) => ({ ...r, tipo: "CSAT", max: 5 })),
            ]
              .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
              .map((r) => (
                <li key={`${r.tipo}-${r.id}`} className="py-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-[#101828]">
                      {r.tipo}: {r.nota}/{r.max}
                    </span>
                    <span className="text-xs text-[#667085]">{dataHora(r.created_at)}</span>
                  </div>
                  {r.comentario && (
                    <div className="mt-0.5 text-[13px] text-[#475467]">“{r.comentario}”</div>
                  )}
                </li>
              ))}
          </ul>
        )}
      </Cartao>
    </div>
  );
}

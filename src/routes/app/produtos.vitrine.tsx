import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useMultiLojaStore } from "@/hooks/use-multi-loja";
import { PageHeader, V2Card, Pill } from "@/components/layout/v2";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/app/produtos/vitrine")({ component: VitrineConfig });

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function VitrineConfig() {
  const { tenantId } = useTenant();
  const qc = useQueryClient();
  const { selectedLojaId } = useMultiLojaStore();
  const { data: cfg } = useQuery({
    queryKey: ["catalogo_config", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("catalogo_config")
        .select("*")
        .eq("tenant_id", tenantId as string)
        .limit(1)
        .maybeSingle();
      return data as any;
    },
  });
  const [f, setF] = useState({
    slug: "",
    titulo: "",
    descricao: "",
    whatsapp_pedido: "",
    instagram: "",
    cor_primaria: "#1A56DB",
    mostrar_preco: true,
    ativo: false,
  });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (cfg)
      setF({
        slug: cfg.slug || "",
        titulo: cfg.titulo || "",
        descricao: cfg.descricao || "",
        whatsapp_pedido: cfg.whatsapp_pedido || "",
        instagram: cfg.instagram || "",
        cor_primaria: cfg.cor_primaria || "#1A56DB",
        mostrar_preco: cfg.mostrar_preco ?? true,
        ativo: !!cfg.ativo,
      });
  }, [cfg]);

  const salvar = async () => {
    if (!tenantId) return;
    const slug = slugify(f.slug);
    if (slug.length < 3) return toast.error("Escolha um endereço com pelo menos 3 letras.");
    setSaving(true);
    let lojaId = cfg?.loja_id ?? selectedLojaId ?? null;
    if (!lojaId) {
      const { data: l } = await supabase
        .from("lojas")
        .select("id")
        .eq("tenant_id", tenantId)
        .limit(1)
        .maybeSingle();
      lojaId = (l as any)?.id ?? null;
    }
    if (!lojaId) {
      setSaving(false);
      return toast.error("Nenhuma loja encontrada para vincular a vitrine.");
    }
    const payload = { ...f, slug, tenant_id: tenantId, loja_id: lojaId };
    const { error } = cfg?.id
      ? await supabase
          .from("catalogo_config")
          .update(payload as any)
          .eq("id", cfg.id)
      : await supabase.from("catalogo_config").insert(payload as any);
    setSaving(false);
    if (error)
      return toast.error(error.code === "23505" ? "Esse endereço já está em uso." : error.message);
    toast.success("Vitrine salva.");
    qc.invalidateQueries({ queryKey: ["catalogo_config"] });
  };

  const link = f.slug ? `${window.location.origin}/v/${slugify(f.slug)}` : "";
  const set = (k: string, v: any) => setF((p) => ({ ...p, [k]: v }));

  const { data: prods = [] } = useQuery({
    queryKey: ["vitrine_produtos", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const { data } = await supabase
        .from("produtos")
        .select("id, nome, preco_venda, vitrine_ativa, fotos_produto(url_imagem, ordem)")
        .eq("tenant_id", tenantId as string)
        .eq("vitrine_ativa" as any, true)
        .limit(12);
      return (data ?? []) as any[];
    },
  });
  const { data: pedidosHoje = [] } = useQuery({
    queryKey: ["vitrine_pedidos_hoje", tenantId],
    enabled: !!tenantId,
    queryFn: async () => {
      const ini = new Date();
      ini.setHours(0, 0, 0, 0);
      const { data } = await supabase
        .from("reservas_pecas")
        .select("id, cliente_nome, quantidade, status, created_at")
        .eq("tenant_id", tenantId as string)
        .gte("created_at", ini.toISOString())
        .order("created_at", { ascending: false })
        .limit(6);
      return (data ?? []) as any[];
    },
  });
  const brl = (c: number) =>
    ((c ?? 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const copiar = () => {
    if (!link) return toast.error("Defina o endereço da vitrine primeiro.");
    navigator.clipboard?.writeText(link).then(() => toast.success("Link copiado."));
  };
  const zap = () => {
    if (!link) return toast.error("Defina o endereço da vitrine primeiro.");
    window.open(
      `https://wa.me/?text=${encodeURIComponent("Nossa vitrine online: " + link)}`,
      "_blank",
      "noopener",
    );
  };
  const inp =
    "h-10 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm outline-none focus:border-[#1A56DB]";

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vitrine online"
        sub="Um link para a cliente ver o que tem na loja e reservar pelo celular."
        actions={
          <>
            <Button
              variant="outline"
              disabled={!link}
              onClick={() => link && window.open(link, "_blank", "noopener")}
            >
              Pré-visualizar
            </Button>
            <Button onClick={salvar} disabled={saving} className="bg-[#1A56DB] hover:bg-[#1A44B4]">
              Publicar alterações
            </Button>
          </>
        }
      />

      <V2Card title="Link da vitrine">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-10 min-w-[240px] flex-1 items-center rounded-lg border border-[#E4E7EC] bg-[#F6F7F9] px-3 text-sm text-[#101828]">
            {link ? link.replace(/^https?:\/\//, "") : "Defina o endereço abaixo"}
          </div>
          <Button variant="outline" onClick={copiar}>
            Copiar link
          </Button>
          <Button variant="outline" onClick={zap}>
            Compartilhar no WhatsApp
          </Button>
          <Pill tone={f.ativo ? "green" : "gray"}>{f.ativo ? "Publicada" : "Não publicada"}</Pill>
        </div>
      </V2Card>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4">
          <V2Card
            title="Produtos na vitrine"
            right={
              <Link to="/app/produtos" className="text-sm font-medium text-[#1A56DB]">
                Escolher produtos
              </Link>
            }
          >
            {prods.length === 0 ? (
              <p className="py-3 text-sm text-[#667085]">
                Nenhum produto na vitrine. Marque "Mostrar na vitrine" no cadastro do produto.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {prods.map((p: any) => {
                  const foto = [...(p.fotos_produto ?? [])].sort(
                    (a: any, b: any) => (a.ordem ?? 0) - (b.ordem ?? 0),
                  )[0]?.url_imagem;
                  return (
                    <div key={p.id} className="overflow-hidden rounded-xl border border-[#E4E7EC]">
                      <div className="aspect-[4/3] bg-[#F2F4F7]">
                        {foto && (
                          <img src={foto} alt={p.nome} className="h-full w-full object-cover" />
                        )}
                      </div>
                      <div className="p-2.5">
                        <div className="truncate text-sm font-medium text-[#101828]">{p.nome}</div>
                        <div className="mt-0.5 flex items-center justify-between text-xs text-[#667085]">
                          <span>{f.mostrar_preco ? brl(p.preco_venda) : "—"}</span>
                          <Pill tone="green">Na vitrine</Pill>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </V2Card>

          <V2Card title="Configuração">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Endereço da vitrine</Label>
                <Input
                  value={f.slug}
                  onChange={(e) => set("slug", e.target.value)}
                  placeholder="minha-loja"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Nome exibido</Label>
                <Input value={f.titulo} onChange={(e) => set("titulo", e.target.value)} />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label>Descrição curta</Label>
                <Input value={f.descricao} onChange={(e) => set("descricao", e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>WhatsApp para pedidos (com DDD)</Label>
                <Input
                  value={f.whatsapp_pedido}
                  onChange={(e) => set("whatsapp_pedido", e.target.value)}
                  placeholder="5511999999999"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Instagram</Label>
                <Input
                  value={f.instagram}
                  onChange={(e) => set("instagram", e.target.value)}
                  placeholder="@sualoja"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Cor principal</Label>
                <Input
                  type="color"
                  value={f.cor_primaria}
                  onChange={(e) => set("cor_primaria", e.target.value)}
                  className="h-10 w-20 p-1"
                />
              </div>
              <div className="space-y-2 pt-6">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={f.mostrar_preco}
                    onChange={(e) => set("mostrar_preco", e.target.checked)}
                  />{" "}
                  Mostrar preços
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={f.ativo}
                    onChange={(e) => set("ativo", e.target.checked)}
                  />{" "}
                  Vitrine publicada
                </label>
              </div>
            </div>
          </V2Card>
        </div>

        <div className="space-y-4">
          <V2Card title="Pedidos de hoje">
            {pedidosHoje.length === 0 ? (
              <p className="py-3 text-sm text-[#667085]">Nenhum pedido ou reserva hoje.</p>
            ) : (
              pedidosHoje.map((r: any) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 border-b border-[#EAECF0] py-2.5 text-sm last:border-0"
                >
                  <span className="truncate text-[#101828]">
                    {r.cliente_nome || "Cliente"} · {r.quantidade} peça(s)
                  </span>
                  <Pill tone={r.status === "ativa" ? "blue" : "gray"}>
                    {r.status === "ativa" ? "Reservada" : r.status}
                  </Pill>
                </div>
              ))
            )}
          </V2Card>
          <V2Card title="Como funciona">
            <ol className="list-decimal space-y-1.5 pl-4 text-sm text-[#475467]">
              <li>Só aparecem peças com estoque.</li>
              <li>Quando a cliente reserva, a peça sai do estoque disponível por 48 horas.</li>
              <li>Você confirma o pagamento no PDV ou o prazo vence e a peça volta.</li>
            </ol>
          </V2Card>
        </div>
      </div>
    </div>
  );
}

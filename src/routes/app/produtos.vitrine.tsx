import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useMultiLojaStore } from "@/hooks/use-multi-loja";
import { PageHeader, V2Card } from "@/components/layout/v2";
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

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vitrine online"
        sub="Uma página pública com as peças que você marcar no cadastro do produto."
      />
      <V2Card title="Configuração">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Endereço da vitrine</Label>
            <Input
              value={f.slug}
              onChange={(e) => set("slug", e.target.value)}
              placeholder="minha-loja"
            />
            {link && <p className="break-all text-xs text-[#667085]">{link}</p>}
          </div>
          <div className="space-y-2">
            <Label>Nome exibido</Label>
            <Input value={f.titulo} onChange={(e) => set("titulo", e.target.value)} />
          </div>
          <div className="space-y-2 md:col-span-2">
            <Label>Descrição curta</Label>
            <Input value={f.descricao} onChange={(e) => set("descricao", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>WhatsApp para pedidos (com DDD)</Label>
            <Input
              value={f.whatsapp_pedido}
              onChange={(e) => set("whatsapp_pedido", e.target.value)}
              placeholder="5511999999999"
            />
          </div>
          <div className="space-y-2">
            <Label>Instagram</Label>
            <Input
              value={f.instagram}
              onChange={(e) => set("instagram", e.target.value)}
              placeholder="@sualoja"
            />
          </div>
          <div className="space-y-2">
            <Label>Cor principal</Label>
            <Input
              type="color"
              value={f.cor_primaria}
              onChange={(e) => set("cor_primaria", e.target.value)}
              className="h-10 w-20 p-1"
            />
          </div>
          <div className="space-y-3 pt-6">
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
              Vitrine publicada (visível para quem tem o link)
            </label>
          </div>
        </div>
        <div className="mt-5 flex gap-2">
          <Button onClick={salvar} disabled={saving} className="bg-[#1A56DB] hover:bg-[#1A44B4]">
            Salvar
          </Button>
          {f.ativo && link && (
            <Button variant="outline" asChild>
              <a href={link} target="_blank" rel="noopener noreferrer">
                Abrir vitrine
              </a>
            </Button>
          )}
        </div>
      </V2Card>
    </div>
  );
}

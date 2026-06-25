/**
 * VENDY360-DOC — Configurações do Catálogo Público
 * Arquivo: src/routes/app/catalogo.tsx
 *
 * Personalização da vitrine /c/:slug (cores, logo, ordenação).
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Globe, Copy, ExternalLink, Store } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/catalogo")({ component: CatalogoAdmin });

function CatalogoAdmin() {
  const { tenantId } = useTenant();
  const [lojas, setLojas] = useState<any[]>([]);
  const [lojaId, setLojaId] = useState<string>("");
  const [cfg, setCfg] = useState<any>({
    slug: "", ativo: false, titulo: "", descricao: "", cor_primaria: "#0D1B3E",
    banner_url: "", logo_url: "", whatsapp_pedido: "", mostrar_preco: true,
    mostrar_estoque: false, instagram: "", endereco: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!tenantId) return;
    supabase.from("lojas").select("id,nome,slug").eq("tenant_id", tenantId).eq("ativa", true)
      .then(({ data }) => { setLojas(data || []); if (data?.[0]) setLojaId(data[0].id); });
  }, [tenantId]);

  useEffect(() => {
    if (!lojaId) return;
    supabase.from("catalogo_config").select("*").eq("loja_id", lojaId).maybeSingle()
      .then(({ data }) => {
        if (data) setCfg(data);
        else {
          const l = lojas.find(x => x.id === lojaId);
          setCfg((c: any) => ({ ...c, slug: l?.slug || "", titulo: l?.nome || "" }));
        }
      });
  }, [lojaId, lojas]);

  const salvar = async () => {
    if (!tenantId || !lojaId || !cfg.slug) { toast.error("Loja e slug obrigatórios"); return; }
    setSaving(true);
    const payload = { ...cfg, tenant_id: tenantId, loja_id: lojaId };
    const { error } = await supabase.from("catalogo_config").upsert(payload, { onConflict: "loja_id" });
    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success("Catálogo salvo!");
  };

  const url = typeof window !== "undefined" && cfg.slug ? `${window.location.origin}/c/${cfg.slug}` : "";

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600"><Globe className="w-6 h-6" /></div>
        <div>
          <h1 className="text-3xl font-black">Catálogo Público</h1>
          <p className="text-slate-500 font-bold text-sm">Mini e-commerce com pedido via WhatsApp</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Loja</CardTitle>
          <CardDescription>Cada loja tem seu próprio catálogo público</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Select value={lojaId} onValueChange={setLojaId}>
            <SelectTrigger><SelectValue placeholder="Selecione a loja" /></SelectTrigger>
            <SelectContent>{lojas.map(l => <SelectItem key={l.id} value={l.id}>{l.nome}</SelectItem>)}</SelectContent>
          </Select>
          {url && (
            <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl">
              <Globe className="w-4 h-4 text-slate-400" />
              <code className="flex-1 text-xs">{url}</code>
              <Button size="sm" variant="ghost" onClick={() => { navigator.clipboard.writeText(url); toast.success("Copiado!"); }}><Copy className="w-3.5 h-3.5" /></Button>
              <Button size="sm" variant="ghost" asChild><a href={url} target="_blank" rel="noreferrer"><ExternalLink className="w-3.5 h-3.5" /></a></Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Configuração</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
            <div><p className="font-bold">Catálogo ativo</p><p className="text-xs text-slate-500">Quando ativo, qualquer pessoa com o link pode ver os produtos</p></div>
            <Switch checked={cfg.ativo} onCheckedChange={v => setCfg({ ...cfg, ativo: v })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div><Label>Slug (URL)</Label><Input value={cfg.slug} onChange={e => setCfg({ ...cfg, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") })} /></div>
            <div><Label>Cor primária</Label><Input type="color" value={cfg.cor_primaria} onChange={e => setCfg({ ...cfg, cor_primaria: e.target.value })} className="h-10" /></div>
          </div>
          <div><Label>Título da loja</Label><Input value={cfg.titulo || ""} onChange={e => setCfg({ ...cfg, titulo: e.target.value })} /></div>
          <div><Label>Descrição curta</Label><Textarea value={cfg.descricao || ""} onChange={e => setCfg({ ...cfg, descricao: e.target.value })} rows={2} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Logo URL</Label><Input value={cfg.logo_url || ""} onChange={e => setCfg({ ...cfg, logo_url: e.target.value })} placeholder="https://…" /></div>
            <div><Label>Banner URL</Label><Input value={cfg.banner_url || ""} onChange={e => setCfg({ ...cfg, banner_url: e.target.value })} placeholder="https://…" /></div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>WhatsApp para pedidos</Label><Input value={cfg.whatsapp_pedido || ""} onChange={e => setCfg({ ...cfg, whatsapp_pedido: e.target.value })} placeholder="5511999999999" /></div>
            <div><Label>Instagram</Label><Input value={cfg.instagram || ""} onChange={e => setCfg({ ...cfg, instagram: e.target.value })} placeholder="minhaloja" /></div>
          </div>
          <div><Label>Endereço</Label><Input value={cfg.endereco || ""} onChange={e => setCfg({ ...cfg, endereco: e.target.value })} /></div>

          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
            <Label>Mostrar preços</Label>
            <Switch checked={cfg.mostrar_preco} onCheckedChange={v => setCfg({ ...cfg, mostrar_preco: v })} />
          </div>
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
            <Label>Mostrar estoque disponível</Label>
            <Switch checked={cfg.mostrar_estoque} onCheckedChange={v => setCfg({ ...cfg, mostrar_estoque: v })} />
          </div>

          <Button onClick={salvar} disabled={saving} className="w-full" size="lg">{saving ? "Salvando…" : "Salvar configuração"}</Button>
        </CardContent>
      </Card>
    </div>
  );
}

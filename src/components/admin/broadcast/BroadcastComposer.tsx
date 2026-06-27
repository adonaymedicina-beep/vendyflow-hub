/**
 * VENDY360-DOC — Composer de Broadcast
 * 3 colunas: segmentação | mensagem | preview/envio.
 * Conta destinatários via edge function (mode='count') com debounce 500ms.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { insertAuditLog } from "@/lib/audit";
import { useSearch, useNavigate } from "@tanstack/react-router";
import { Send, Users } from "lucide-react";

type Segmento = {
  ativos: boolean; trials: boolean;
  plano_starter: boolean; plano_profissional: boolean; plano_empresarial: boolean;
  trial_expirando_3d: boolean; inadimplentes: boolean;
  tag: string | null;
};

const DEFAULT_SEG: Segmento = {
  ativos: false, trials: false,
  plano_starter: false, plano_profissional: false, plano_empresarial: false,
  trial_expirando_3d: false, inadimplentes: false, tag: null,
};

const VARS = ["{{nome_loja}}", "{{nome_responsavel}}", "{{plano}}", "{{vencimento}}"];

async function callBroadcast(payload: any) {
  const { data, error } = await supabase.functions.invoke("admin_broadcast", { body: payload });
  if (error) throw error;
  return data;
}

export function BroadcastComposer() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false }) as { from?: string };
  const [seg, setSeg] = useState<Segmento>(DEFAULT_SEG);
  const [canal, setCanal] = useState<"whatsapp" | "email" | "ambos">("whatsapp");
  const [mensagem, setMensagem] = useState("");
  const [assunto, setAssunto] = useState("");
  const [agendar, setAgendar] = useState<"agora" | "agendar">("agora");
  const [agendado, setAgendado] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [total, setTotal] = useState<number | null>(null);
  const [previewSample, setPreviewSample] = useState<any>(null);
  const msgRef = useRef<HTMLTextAreaElement>(null);

  // Tags distintas
  const { data: tags = [] } = useQuery({
    queryKey: ["admin-tenant-tags-distinct"],
    queryFn: async () => {
      const { data } = await supabase.from("admin_tenant_tags").select("tag");
      return Array.from(new Set((data ?? []).map((r: any) => r.tag))).sort();
    },
  });

  // Carrega prefill via ?from=<log_id>
  useEffect(() => {
    if (!search.from) return;
    (async () => {
      const { data } = await supabase.from("admin_broadcast_log").select("*").eq("id", search.from!).maybeSingle();
      if (!data) return;
      setSeg({ ...DEFAULT_SEG, ...(data.segmento as any) });
      setCanal(data.canal as any);
      setMensagem(data.mensagem);
      setAssunto(data.assunto_email ?? "");
    })();
  }, [search.from]);

  // Conta destinatários debounce
  useEffect(() => {
    const id = setTimeout(async () => {
      try {
        const res = await callBroadcast({ mode: "preview", segmento: seg });
        setTotal(res.total);
        setPreviewSample(res.sample);
      } catch {
        setTotal(null);
      }
    }, 500);
    return () => clearTimeout(id);
  }, [seg]);

  const insertVar = (v: string) => {
    const el = msgRef.current; if (!el) { setMensagem((m) => m + v); return; }
    const start = el.selectionStart, end = el.selectionEnd;
    const next = mensagem.slice(0, start) + v + mensagem.slice(end);
    setMensagem(next);
    setTimeout(() => { el.focus(); el.selectionStart = el.selectionEnd = start + v.length; }, 0);
  };

  const renderPreview = (template: string) => {
    if (!previewSample) return template;
    return template
      .replaceAll("{{nome_loja}}", previewSample.store_name ?? "")
      .replaceAll("{{nome_responsavel}}", "")
      .replaceAll("{{plano}}", previewSample.plan ?? "")
      .replaceAll("{{vencimento}}", previewSample.trial_ends_at ? new Date(previewSample.trial_ends_at).toLocaleDateString("pt-BR") : "");
  };

  const send = useMutation({
    mutationFn: () => callBroadcast({
      mode: "send", segmento: seg, canal, mensagem, assunto_email: assunto || null,
      agendado_para: agendar === "agendar" && agendado ? new Date(agendado).toISOString() : null,
    }),
    onSuccess: (r: any) => {
      toast.success(r.scheduled ? "Broadcast agendado" : `Enviado: ${r.enviados} ok, ${r.falhas} falhas`);
      insertAuditLog({
        tipo_acao: "broadcast_enviado",
        descricao: `Broadcast ${canal} para ${r.enviados ?? total ?? 0} destinatários`,
        payload: { canal, total: r.enviados ?? total ?? 0, falhas: r.falhas ?? 0, agendado: !!r.scheduled, segmento: seg },
      });
      setConfirmOpen(false);
      navigate({ to: "/admin/historico-envios" });
    },
    onError: (e: any) => toast.error(e.message ?? "Erro"),
  });

  const canSend = mensagem.trim().length > 0 && (total ?? 0) > 0 &&
    (canal === "whatsapp" || assunto.trim().length > 0) &&
    (agendar === "agora" || !!agendado);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[3fr_4.5fr_2.5fr] gap-4">
      {/* COLUNA ESQUERDA */}
      <Card className="p-4 space-y-3">
        <h3 className="font-medium text-sm">Quem vai receber</h3>
        {([
          ["ativos", "Todos os tenants ativos"],
          ["trials", "Somente trials"],
          ["plano_starter", "Somente Starter"],
          ["plano_profissional", "Somente Profissional"],
          ["plano_empresarial", "Somente Empresarial"],
          ["trial_expirando_3d", "Trial expirando em 3 dias"],
          ["inadimplentes", "Inadimplentes"],
        ] as const).map(([k, label]) => (
          <label key={k} className="flex items-center gap-2 text-sm">
            <Checkbox checked={seg[k]} onCheckedChange={(v) => setSeg((s) => ({ ...s, [k]: !!v }))} />
            {label}
          </label>
        ))}
        <div className="pt-2">
          <Label className="text-xs">Com tag específica</Label>
          <Select value={seg.tag ?? "_none"} onValueChange={(v) => setSeg((s) => ({ ...s, tag: v === "_none" ? null : v }))}>
            <SelectTrigger><SelectValue placeholder="Nenhuma" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="_none">Nenhuma</SelectItem>
              {tags.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="pt-3 border-t flex items-center gap-2 text-sm">
          <Users className="h-4 w-4 text-primary" />
          <span className="font-medium">{total ?? "…"}</span>
          <span className="text-muted-foreground">lojistas serão impactados</span>
        </div>
      </Card>

      {/* COLUNA CENTRAL */}
      <Card className="p-4 space-y-4">
        <h3 className="font-medium text-sm">Mensagem</h3>
        <Tabs value={canal} onValueChange={(v) => setCanal(v as any)}>
          <TabsList>
            <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
            <TabsTrigger value="email">E-mail</TabsTrigger>
            <TabsTrigger value="ambos">Ambos</TabsTrigger>
          </TabsList>
        </Tabs>

        {(canal === "email" || canal === "ambos") && (
          <div>
            <Label className="text-xs">Assunto do e-mail</Label>
            <Input value={assunto} onChange={(e) => setAssunto(e.target.value)} />
          </div>
        )}

        <div>
          <Label className="text-xs">Mensagem</Label>
          <Textarea ref={msgRef} rows={8} maxLength={1024} value={mensagem} onChange={(e) => setMensagem(e.target.value)} />
          <div className="flex justify-between mt-1">
            <div className="flex flex-wrap gap-1">
              {VARS.map((v) => (
                <Badge key={v} variant="secondary" className="cursor-pointer" onClick={() => insertVar(v)}>{v}</Badge>
              ))}
            </div>
            <span className="text-xs text-muted-foreground">{mensagem.length}/1024</span>
          </div>
        </div>

        <div>
          <Label className="text-xs">Agendamento</Label>
          <RadioGroup value={agendar} onValueChange={(v) => setAgendar(v as any)} className="flex gap-4 mt-1">
            <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="agora" /> Enviar agora</label>
            <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="agendar" /> Agendar</label>
          </RadioGroup>
          {agendar === "agendar" && (
            <Input type="datetime-local" className="mt-2" value={agendado} onChange={(e) => setAgendado(e.target.value)} />
          )}
        </div>
      </Card>

      {/* COLUNA DIREITA */}
      <Card className="p-4 space-y-3">
        <h3 className="font-medium text-sm">Preview</h3>
        {previewSample ? (
          <div className="text-xs text-muted-foreground">
            Preview com dados de <span className="font-medium text-foreground">{previewSample.store_name}</span>
          </div>
        ) : (
          <div className="text-xs text-muted-foreground">Selecione um segmento para preview</div>
        )}
        {(canal === "email" || canal === "ambos") && assunto && (
          <div className="text-xs"><span className="font-medium">Assunto:</span> {renderPreview(assunto)}</div>
        )}
        <div className="rounded-md border bg-muted/40 p-3 text-sm whitespace-pre-wrap min-h-[160px]">
          {mensagem ? renderPreview(mensagem) : <span className="text-muted-foreground italic">Sua mensagem aparecerá aqui</span>}
        </div>
        <Button className="w-full" disabled={!canSend || send.isPending} onClick={() => setConfirmOpen(true)}>
          <Send className="h-4 w-4 mr-2" />Enviar broadcast
        </Button>
      </Card>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Confirmar envio</DialogTitle></DialogHeader>
          <div className="space-y-2 text-sm">
            <div><span className="text-muted-foreground">Canal:</span> <b>{canal}</b></div>
            <div><span className="text-muted-foreground">Destinatários:</span> <b>{total}</b></div>
            <div><span className="text-muted-foreground">Quando:</span> <b>{agendar === "agora" ? "Agora" : new Date(agendado).toLocaleString("pt-BR")}</b></div>
            <div className="pt-2 border-t">
              <div className="text-muted-foreground text-xs mb-1">Mensagem final (preview):</div>
              <div className="rounded bg-muted/50 p-2 whitespace-pre-wrap">{renderPreview(mensagem)}</div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancelar</Button>
            <Button onClick={() => send.mutate()} disabled={send.isPending}>Confirmar envio</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

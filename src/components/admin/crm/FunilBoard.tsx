/**
 * VENDY360-DOC — Kanban /admin/crm/funil
 * 6 colunas com drag-and-drop via @dnd-kit/core. O estágio é gravado
 * em admin_tenant_tags com prefixo "funnel:". A coluna "Lista de espera"
 * não aceita drop (origem somente).
 */
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DndContext, useDraggable, useDroppable, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { supabase } from "@/integrations/supabase/client";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";
import { StickyNote, CalendarPlus, ExternalLink } from "lucide-react";
import { NotaModal } from "./NotaModal";
import { FollowupModal } from "./FollowupModal";

type Stage = "espera" | "trial_ativo" | "trial_expirando" | "ativo" | "risco" | "churned";

const COLUMNS: { id: Stage; title: string; color: string; droppable: boolean }[] = [
  { id: "espera", title: "Lista de espera", color: "#64748B", droppable: false },
  { id: "trial_ativo", title: "Trial ativo", color: "#4F3EF5", droppable: true },
  { id: "trial_expirando", title: "Trial expirando", color: "#F97316", droppable: true },
  { id: "ativo", title: "Cliente ativo", color: "#0F6E56", droppable: true },
  { id: "risco", title: "Risco de churn", color: "#DC2626", droppable: true },
  { id: "churned", title: "Churned", color: "#334155", droppable: true },
];

type CardItem = {
  key: string;
  tenantId: string | null; // null para waitlist
  waitlistId?: string;
  nome: string;
  email: string;
  diasNoEstagio: number;
  ultimaNota?: string;
  stage: Stage;
};

async function fetchFunil(): Promise<Record<Stage, CardItem[]>> {
  const now = new Date();
  const in3d = new Date(now.getTime() + 3 * 86400000).toISOString();
  const nowIso = now.toISOString();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const [waitRes, tenantsRes, subsRes, tagsRes, notasRes] = await Promise.all([
    supabase.from("waitlist").select("id,nome,email,created_at").is("convertido_em", null).order("created_at", { ascending: false }),
    supabase.from("tenants").select("id,store_name,status,trial_ends_at,created_at"),
    supabase.from("subscriptions").select("tenant_id,status,canceled_at,updated_at"),
    supabase.from("admin_tenant_tags").select("tenant_id,tag,created_at"),
    supabase.from("admin_notas").select("tenant_id,texto,criado_em").order("criado_em", { ascending: false }),
  ]);

  // get owner emails
  const tenantIds = (tenantsRes.data ?? []).map((t: any) => t.id);
  let emailsByTenant: Record<string, string> = {};
  if (tenantIds.length) {
    const { data: owners } = await supabase.rpc("admin_get_tenant_owners", { p_tenant_ids: tenantIds });
    (owners ?? []).forEach((o: any) => { emailsByTenant[o.tenant_id] = o.email ?? ""; });
  }

  const tagsByTenant: Record<string, Set<string>> = {};
  const stageOverride: Record<string, { stage: Stage; since: string }> = {};
  (tagsRes.data ?? []).forEach((r: any) => {
    if (!tagsByTenant[r.tenant_id]) tagsByTenant[r.tenant_id] = new Set();
    tagsByTenant[r.tenant_id].add(r.tag);
    if (r.tag.startsWith("funnel:")) {
      stageOverride[r.tenant_id] = { stage: r.tag.replace("funnel:", "") as Stage, since: r.created_at };
    }
  });

  const latestNota: Record<string, { texto: string; criado_em: string }> = {};
  (notasRes.data ?? []).forEach((n: any) => {
    if (!latestNota[n.tenant_id]) latestNota[n.tenant_id] = { texto: n.texto, criado_em: n.criado_em };
  });

  const subsByTenant: Record<string, any> = {};
  (subsRes.data ?? []).forEach((s: any) => { subsByTenant[s.tenant_id] = s; });

  const buckets: Record<Stage, CardItem[]> = {
    espera: [], trial_ativo: [], trial_expirando: [], ativo: [], risco: [], churned: [],
  };

  // waitlist
  (waitRes.data ?? []).forEach((w: any) => {
    buckets.espera.push({
      key: `w:${w.id}`,
      tenantId: null,
      waitlistId: w.id,
      nome: w.nome ?? "Sem nome",
      email: w.email ?? "",
      diasNoEstagio: daysSince(w.created_at),
      stage: "espera",
    });
  });

  const daysUntil = (d: string | null) =>
    d ? Math.floor((new Date(d).getTime() - now.getTime()) / 86400000) : Infinity;

  (tenantsRes.data ?? []).forEach((t: any) => {
    const sub = subsByTenant[t.id];
    const tags = tagsByTenant[t.id] ?? new Set<string>();
    const override = stageOverride[t.id];
    let stage: Stage;
    let sinceISO = override?.since ?? t.created_at;

    if (override) {
      stage = override.stage;
    } else if (sub?.status === "cancelled" || sub?.status === "canceled" || t.status === "cancelled") {
      const cAt = sub?.canceled_at;
      if (cAt && cAt >= monthStart) { stage = "churned"; sinceISO = cAt; }
      else return; // churn antigo: não exibe
    } else if (sub?.status === "inadimplente" || tags.has("risco_churn")) {
      stage = "risco";
    } else if (sub?.status === "active" || t.status === "active") {
      stage = "ativo"; sinceISO = sub?.updated_at ?? t.created_at;
    } else if ((sub?.status === "trial" || t.status === "trial") && t.trial_ends_at && t.trial_ends_at > nowIso) {
      const d = daysUntil(t.trial_ends_at);
      stage = d <= 3 ? "trial_expirando" : "trial_ativo";
      sinceISO = t.created_at;
    } else {
      return;
    }

    const nota = latestNota[t.id]?.texto;
    buckets[stage].push({
      key: `t:${t.id}`,
      tenantId: t.id,
      nome: t.store_name ?? "Sem nome",
      email: emailsByTenant[t.id] ?? "",
      diasNoEstagio: daysSince(sinceISO),
      ultimaNota: nota ? (nota.length > 60 ? nota.slice(0, 60) + "…" : nota) : undefined,
      stage,
    });
  });

  return buckets;
}

function daysSince(iso: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
}

export function FunilBoard() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin-crm-funil"], queryFn: fetchFunil });
  const [notaFor, setNotaFor] = useState<{ id: string; nome: string } | null>(null);
  const [followupFor, setFollowupFor] = useState<{ id: string; nome: string } | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const moveStage = useMutation({
    mutationFn: async ({ tenantId, newStage }: { tenantId: string; newStage: Stage }) => {
      // remove tags funnel:* existentes e insere a nova
      await supabase.from("admin_tenant_tags").delete().eq("tenant_id", tenantId).like("tag", "funnel:%");
      const { error } = await supabase.from("admin_tenant_tags").insert({ tenant_id: tenantId, tag: `funnel:${newStage}` });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Estágio atualizado"); qc.invalidateQueries({ queryKey: ["admin-crm-funil"] }); },
    onError: (e: any) => toast.error(e.message ?? "Erro ao mover"),
  });

  const onDragEnd = (e: DragEndEvent) => {
    const overId = e.over?.id as Stage | undefined;
    const activeData = e.active.data.current as { tenantId: string | null; stage: Stage } | undefined;
    if (!overId || !activeData?.tenantId) return;
    if (overId === "espera") { toast.error("Não é possível mover para Lista de espera"); return; }
    if (overId === activeData.stage) return;
    moveStage.mutate({ tenantId: activeData.tenantId, newStage: overId });
  };

  return (
    <DndContext sensors={sensors} onDragEnd={onDragEnd}>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {COLUMNS.map((col) => (
          <Column key={col.id} col={col} items={data?.[col.id] ?? []} loading={isLoading}
            onNotar={(c) => setNotaFor({ id: c.tenantId!, nome: c.nome })}
            onAgendar={(c) => setFollowupFor({ id: c.tenantId!, nome: c.nome })}
          />
        ))}
      </div>
      {notaFor && <NotaModal tenantId={notaFor.id} tenantName={notaFor.nome} open onOpenChange={(o) => !o && setNotaFor(null)} />}
      {followupFor && <FollowupModal tenantId={followupFor.id} tenantName={followupFor.nome} open onOpenChange={(o) => !o && setFollowupFor(null)} />}
    </DndContext>
  );
}

function Column({ col, items, loading, onNotar, onAgendar }: {
  col: typeof COLUMNS[number]; items: CardItem[]; loading: boolean;
  onNotar: (c: CardItem) => void; onAgendar: (c: CardItem) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id, disabled: !col.droppable });
  return (
    <div ref={setNodeRef} className={`w-[300px] shrink-0 rounded-lg bg-muted/40 ${isOver && col.droppable ? "ring-2 ring-primary" : ""}`}>
      <div className="px-3 py-2 rounded-t-lg flex items-center justify-between text-white text-sm font-medium" style={{ background: col.color }}>
        <span>{col.title}</span>
        <span className="text-xs bg-white/20 px-2 py-0.5 rounded">{items.length}</span>
      </div>
      <div className="p-2 space-y-2 max-h-[calc(100vh-260px)] overflow-y-auto">
        {loading && <div className="text-xs text-muted-foreground p-4 text-center">Carregando…</div>}
        {!loading && items.length === 0 && <div className="text-xs text-muted-foreground p-4 text-center">Vazio</div>}
        {items.map((item) => (
          <KanbanCard key={item.key} item={item} onNotar={onNotar} onAgendar={onAgendar} />
        ))}
      </div>
    </div>
  );
}

function KanbanCard({ item, onNotar, onAgendar }: { item: CardItem; onNotar: (c: CardItem) => void; onAgendar: (c: CardItem) => void }) {
  const draggable = !!item.tenantId;
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: item.key,
    data: { tenantId: item.tenantId, stage: item.stage },
    disabled: !draggable,
  });
  const style = transform ? { transform: `translate(${transform.x}px, ${transform.y}px)`, zIndex: 50 } : undefined;
  return (
    <Card ref={setNodeRef} style={style}
      className={`p-3 bg-background ${isDragging ? "opacity-60" : ""} ${draggable ? "cursor-grab" : ""}`}>
      <div {...listeners} {...attributes}>
        <div className="font-medium text-sm truncate">{item.nome}</div>
        <div className="text-xs text-muted-foreground truncate">{item.email || "—"}</div>
        <div className="text-[11px] text-muted-foreground mt-1">{item.diasNoEstagio}d no estágio</div>
        {item.ultimaNota && <div className="text-xs mt-2 italic text-muted-foreground">"{item.ultimaNota}"</div>}
      </div>
      {item.tenantId && (
        <div className="flex gap-1 mt-3 pt-2 border-t">
          <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => onNotar(item)}>
            <StickyNote className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => onAgendar(item)}>
            <CalendarPlus className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" className="h-7 px-2 ml-auto" asChild>
            <Link to="/admin/tenants/$id" params={{ id: item.tenantId }}>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      )}
    </Card>
  );
}

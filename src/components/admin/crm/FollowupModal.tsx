import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

const TIPOS = [
  { value: "ligacao", label: "Ligação" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "email", label: "E-mail" },
  { value: "reuniao", label: "Reunião" },
];

export function FollowupModal({
  tenantId, tenantName, open, onOpenChange, followupId, initial,
}: {
  tenantId: string; tenantName: string; open: boolean; onOpenChange: (o: boolean) => void;
  followupId?: string;
  initial?: { tipo?: string; agendado_para?: string; descricao?: string };
}) {
  const [tipo, setTipo] = useState(initial?.tipo ?? "ligacao");
  const [agendado, setAgendado] = useState(
    initial?.agendado_para ? new Date(initial.agendado_para).toISOString().slice(0, 16) : ""
  );
  const [descricao, setDescricao] = useState(initial?.descricao ?? "");
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Não autenticado");
      if (!agendado) throw new Error("Informe data/hora");
      const payload = {
        tenant_id: tenantId,
        admin_user_id: u.user.id,
        tipo,
        descricao: descricao.trim() || null,
        agendado_para: new Date(agendado).toISOString(),
      };
      if (followupId) {
        const { error } = await supabase.from("admin_followups").update({
          tipo, descricao: payload.descricao, agendado_para: payload.agendado_para, feito_em: null,
        }).eq("id", followupId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("admin_followups").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(followupId ? "Follow-up reagendado" : "Follow-up agendado");
      qc.invalidateQueries({ queryKey: ["admin-followups"] });
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message ?? "Erro"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{followupId ? "Reagendar" : "Agendar"} follow-up — {tenantName}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4">
          <div>
            <Label>Tipo</Label>
            <Select value={tipo} onValueChange={setTipo}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {TIPOS.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Data e hora</Label>
            <Input type="datetime-local" value={agendado} onChange={(e) => setAgendado(e.target.value)} />
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

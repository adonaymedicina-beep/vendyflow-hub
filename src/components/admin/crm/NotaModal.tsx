import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export function NotaModal({
  tenantId, tenantName, open, onOpenChange,
}: { tenantId: string; tenantName: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [texto, setTexto] = useState("");
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) throw new Error("Não autenticado");
      const { error } = await supabase.from("admin_notas").insert({
        tenant_id: tenantId, admin_user_id: u.user.id, texto: texto.trim(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Anotação salva");
      setTexto("");
      qc.invalidateQueries({ queryKey: ["admin-crm-funil"] });
      qc.invalidateQueries({ queryKey: ["admin-notas-latest"] });
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message ?? "Erro ao salvar"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Anotar — {tenantName}</DialogTitle></DialogHeader>
        <Textarea rows={5} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escreva uma anotação interna…" />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={() => mutation.mutate()} disabled={!texto.trim() || mutation.isPending}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

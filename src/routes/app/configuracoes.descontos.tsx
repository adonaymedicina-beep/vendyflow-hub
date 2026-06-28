/**
 * VENDY360-DOC — Configurações — Descontos
 * Arquivo: src/routes/app/configuracoes.descontos.tsx
 *
 * Política de descontos máximos por papel.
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconPercentage, IconDeviceFloppy } from "@tabler/icons-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/configuracoes/descontos")({ component: DescontosPage });

const ROLES = ["owner", "manager", "cashier", "seller"];

function DescontosPage() {
  const { tenantId } = useTenant();
  const [limites, setLimites] = useState<Record<string, { max: number; aprovacao: boolean }>>({});

  async function load() {
    if (!tenantId) return;
    const { data } = await supabase.from("role_discount_limits").select("*").eq("tenant_id", tenantId);
    const map: any = {};
    ROLES.forEach(r => { map[r] = { max: 0, aprovacao: false }; });
    (data || []).forEach((d: any) => { map[d.role] = { max: Number(d.desconto_max_percentual), aprovacao: d.exige_aprovacao }; });
    setLimites(map);
  }
  useEffect(() => { load(); }, [tenantId]);

  async function salvar(role: string) {
    if (!tenantId) return;
    const v = limites[role];
    const { error } = await supabase.from("role_discount_limits").upsert({ tenant_id: tenantId, role, desconto_max_percentual: v.max, exige_aprovacao: v.aprovacao }, { onConflict: "tenant_id,role" });
    if (error) return toast.error(error.message);
    toast.success(`Limite de ${role} salvo`);
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-semibold flex items-center gap-3"><IconPercentage className="text-blue-600" size={32} /> Limites de Desconto</h1>
        <p className="text-slate-500 text-sm">Defina o desconto máximo que cada cargo pode aplicar no PDV</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Por cargo</CardTitle></CardHeader>
        <CardContent>
          <IconTable>
            <TableHeader><TableRow><TableHead>Cargo</TableHead><TableHead>Desconto máx (%)</TableHead><TableHead>Exige aprovação</TableHead><TableHead></TableHead></TableRow></TableHeader>
            <TableBody>
              {ROLES.map(role => (
                <TableRow key={role}>
                  <TableCell className="font-semibold capitalize">{role}</TableCell>
                  <TableCell><Input type="number" className="w-24" value={limites[role]?.max ?? 0} onChange={e => setLimites(l => ({ ...l, [role]: { ...l[role], max: +e.target.value } }))} /></TableCell>
                  <TableCell><Switch checked={limites[role]?.aprovacao ?? false} onCheckedChange={v => setLimites(l => ({ ...l, [role]: { ...l[role], aprovacao: v } }))} /></TableCell>
                  <TableCell><Button size="sm" onClick={() => salvar(role)} className="gap-2"><IconDeviceFloppy size={12} /> Salvar</Button></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </IconTable>
        </CardContent>
      </Card>
    </div>
  );
}

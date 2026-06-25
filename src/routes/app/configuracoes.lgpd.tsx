/**
 * VENDY360-DOC — Configurações — LGPD
 * Arquivo: src/routes/app/configuracoes.lgpd.tsx
 *
 * Central LGPD do tenant: exportar dados (portabilidade) e solicitar exclusão.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Shield, Download, Trash2, FileText, Users, Mail, ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/app/configuracoes/lgpd")({
  component: LgpdCenter,
});

const SUBPROCESSADORES = [
  { nome: "Lovable Cloud / Supabase", finalidade: "Infraestrutura (banco, auth, storage)", pais: "Brasil/EUA" },
  { nome: "Asaas", finalidade: "Processamento de pagamentos (boleto, Pix, cartão)", pais: "Brasil" },
  { nome: "Stripe", finalidade: "Processamento de cartão internacional", pais: "EUA" },
  { nome: "Z-API", finalidade: "Envio de mensagens WhatsApp", pais: "Brasil" },
  { nome: "Lovable AI Gateway", finalidade: "Assistente Lu (modelos de IA)", pais: "EUA" },
  { nome: "Google OAuth", finalidade: "Autenticação opcional", pais: "EUA" },
  { nome: "Resend", finalidade: "Envio de e-mails transacionais", pais: "EUA" },
];

function LgpdCenter() {
  const [exporting, setExporting] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const exportData = async () => {
    setExporting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Não autenticado");

      const { data: member } = await supabase
        .from("tenant_members")
        .select("tenant_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!member?.tenant_id) throw new Error("Tenant não encontrado");

      const tables = ["tenants", "clientes", "produtos", "vendas", "lancamentos_financeiros", "funcionarios"];
      const result: Record<string, any> = { exported_at: new Date().toISOString(), user_id: user.id };

      for (const t of tables) {
        const { data } = await supabase.from(t as any).select("*").eq(t === "tenants" ? "id" : "tenant_id", member.tenant_id);
        result[t] = data || [];
      }

      const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vendy360-meus-dados-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Exportação concluída!");
    } catch (e: any) {
      toast.error("Erro: " + e.message);
    } finally {
      setExporting(false);
    }
  };

  const requestDelete = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Não autenticado");
      await supabase.from("cancellation_requests").insert({
        user_id: user.id,
        reason: "Exclusão LGPD (Art. 18, VI)",
        status: "pendente",
      } as any);
      toast.success("Solicitação registrada. Nossa equipe processará em até 15 dias úteis.");
      setShowDelete(false);
    } catch (e: any) {
      toast.error("Erro: " + e.message);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600">
          <Shield className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900">Central LGPD</h1>
          <p className="text-slate-500 font-bold text-sm">Seus direitos sobre dados pessoais (Lei 13.709/2018)</p>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-none shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <Download className="w-5 h-5 text-blue-600" />
              <CardTitle className="text-lg font-black">Exportar meus dados</CardTitle>
            </div>
            <CardDescription className="font-bold text-xs">Art. 18, V — Portabilidade</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 mb-4">Baixe um arquivo JSON com todos os seus dados: clientes, produtos, vendas, financeiro e funcionários.</p>
            <Button onClick={exportData} disabled={exporting} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black">
              {exporting ? "Exportando..." : "Exportar agora"}
            </Button>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <Trash2 className="w-5 h-5 text-red-600" />
              <CardTitle className="text-lg font-black">Excluir minha conta</CardTitle>
            </div>
            <CardDescription className="font-bold text-xs">Art. 18, VI — Eliminação</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 mb-4">Solicite a exclusão definitiva da sua conta e dados. Processamos em até 15 dias úteis (exceto dados fiscais retidos por lei).</p>
            <Button onClick={() => setShowDelete(true)} variant="outline" className="w-full font-black border-red-200 text-red-600 hover:bg-red-50">
              Solicitar exclusão
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader>
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-slate-600" />
            <CardTitle className="text-lg font-black">Operadores e subprocessadores</CardTitle>
          </div>
          <CardDescription className="font-bold text-xs">Terceiros que processam dados para prestação do serviço</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="divide-y divide-slate-100">
            {SUBPROCESSADORES.map((s) => (
              <div key={s.nome} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="font-black text-sm text-slate-900">{s.nome}</p>
                  <p className="text-xs text-slate-500 font-bold">{s.finalidade}</p>
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{s.pais}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <Mail className="w-5 h-5 text-blue-600 mt-1" />
            <div className="flex-1">
              <h3 className="font-black text-slate-900">Encarregado de Dados (DPO)</h3>
              <p className="text-sm text-slate-600 mt-1">Para qualquer dúvida sobre tratamento de dados pessoais:</p>
              <a href="mailto:dpo@vendy360.com.br" className="text-blue-600 font-black text-sm mt-2 inline-block">dpo@vendy360.com.br</a>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-4">
        <a href="/privacidade" target="_blank" className="flex items-center gap-2 text-sm font-black text-blue-600 hover:underline">
          <FileText className="w-4 h-4" /> Política de Privacidade <ExternalLink className="w-3 h-3" />
        </a>
        <a href="/termos" target="_blank" className="flex items-center gap-2 text-sm font-black text-blue-600 hover:underline">
          <FileText className="w-4 h-4" /> Termos de Uso <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar solicitação de exclusão?</AlertDialogTitle>
            <AlertDialogDescription>
              Sua conta e todos os dados associados serão excluídos definitivamente em até 15 dias úteis. Dados fiscais serão retidos pelo prazo legal (5 anos). Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={requestDelete}>
              Confirmar exclusão
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

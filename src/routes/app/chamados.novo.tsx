/**
 * VENDY360-DOC — Abrir Chamado
 * Arquivo: src/routes/app/chamados.novo.tsx
 *
 * Formulário para abrir ticket de suporte.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Supabase).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { X, Loader2 } from "lucide-react";
import { PageHeader, V2Card, Pill } from "@/components/layout/v2";

export const Route = createFileRoute("/app/chamados/novo")({
  component: AbrirChamadoPage,
});

// Categorias e respectivos submódulos (spec do produto)
const CATEGORIAS: Record<string, string[]> = {
  "Checkout / Finalizar pedido": [
    "Carrinho",
    "Cálculo de frete",
    "Cupom de desconto",
    "Confirmação de pedido",
    "Pagamento PIX",
    "Pagamento cartão",
  ],
  "Estoque / Produtos": [
    "Cadastro de produto",
    "Edição de produto",
    "Variantes (cor/tamanho)",
    "Importação em massa",
    "Controle de quantidade",
  ],
  Pedidos: [
    "Lista de pedidos",
    "Detalhe do pedido",
    "Atualizar status",
    "Cancelamento",
    "Nota fiscal",
  ],
  Clientes: ["Cadastro de cliente", "Histórico de compras", "Endereços", "Exportar lista"],
  Pagamentos: ["PIX", "Cartão", "Boleto", "Extrato de recebimentos", "Estornos"],
  Relatórios: [
    "Vendas por período",
    "Produtos mais vendidos",
    "Relatório de clientes",
    "Exportar CSV",
  ],
  Configurações: [
    "Dados da loja",
    "Integrações",
    "Usuários e permissões",
    "Notificações",
    "Plano e assinatura",
  ],
  "Integração / API": ["API Key", "Webhook", "Marketplace", "ERP / Sistema externo"],
};

function AbrirChamadoPage() {
  const { user } = useAuth();

  const [titulo, setTitulo] = useState("");
  const [categoria, setCategoria] = useState("");
  const [modulo, setModulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [passos, setPassos] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [saving, setSaving] = useState(false);

  const [meus, setMeus] = useState<{ id: string; titulo: string; status: string }[]>([]);

  const submodulos = useMemo(() => (categoria ? (CATEGORIAS[categoria] ?? []) : []), [categoria]);

  // Lista os chamados do usuário logado
  const carregarMeus = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("chamados")
      .select("id, titulo, status")
      .eq("usuario_id", user.id)
      .order("created_at", { ascending: false })
      .limit(8);
    setMeus((data ?? []) as any);
  };
  useEffect(() => {
    carregarMeus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleFiles = (incoming: FileList | File[]) => {
    const arr = Array.from(incoming).filter((f) => f.size <= 10 * 1024 * 1024);
    if (arr.length < Array.from(incoming).length) {
      toast.error("Alguns arquivos excedem 10MB e foram ignorados");
    }
    setFiles((prev) => [...prev, ...arr]);
  };

  const removeFile = (idx: number) => setFiles((prev) => prev.filter((_, i) => i !== idx));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || !categoria || !descricao.trim()) {
      toast.error("Preencha título, categoria e descrição do problema");
      return;
    }
    if (!user) {
      toast.error("Sessão expirada. Faça login novamente.");
      return;
    }

    setSaving(true);
    try {
      // 1. Upload dos anexos (cada usuário só pode escrever em sua própria pasta)
      const anexos: { name: string; path: string; type: string; size: number }[] = [];
      for (const file of files) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const path = `${user.id}/${Date.now()}-${safeName}`;
        const { error: upErr } = await supabase.storage
          .from("chamados-anexos")
          .upload(path, file, { contentType: file.type });
        if (upErr) throw upErr;
        anexos.push({ name: file.name, path, type: file.type, size: file.size });
      }

      // 2. Insert do chamado
      const { data, error } = await supabase
        .from("chamados")
        .insert({
          usuario_id: user.id,
          titulo: titulo.trim(),
          categoria,
          modulo: modulo || null,
          descricao: descricao.trim(),
          passos: passos.trim() || null,
          anexos,
          status: "aberto",
        })
        .select("numero")
        .single();
      if (error) throw error;

      toast.success(`Chamado aberto com sucesso! Número #${data?.numero ?? "—"}`);
      setTitulo("");
      setDescricao("");
      setFiles([]);
      carregarMeus();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Não foi possível abrir o chamado");
    } finally {
      setSaving(false);
    }
  };

  const inp =
    "h-11 w-full rounded-lg border border-[#D0D5DD] bg-white px-3 text-sm text-[#101828] outline-none focus:border-[#1A56DB] focus:ring-4 focus:ring-[#1A56DB]/10";
  const tom: Record<string, "green" | "blue" | "amber" | "gray"> = {
    resolvido: "green",
    respondido: "blue",
    em_andamento: "amber",
    aberto: "amber",
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Abrir chamado" sub="Falar com o suporte sem sair do sistema." />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <V2Card title="Conte o que aconteceu">
          <form onSubmit={onSubmit} className="space-y-3.5">
            <Field label="Assunto" required>
              <input
                type="text"
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Resuma em uma frase"
                className={inp}
              />
            </Field>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Área" required>
                <select
                  value={categoria}
                  onChange={(e) => {
                    setCategoria(e.target.value);
                    setModulo("");
                  }}
                  className={inp}
                >
                  <option value="">Selecione</option>
                  {Object.keys(CATEGORIAS).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Tela">
                <select
                  value={modulo}
                  onChange={(e) => setModulo(e.target.value)}
                  disabled={!categoria}
                  className={inp + " disabled:opacity-50"}
                >
                  <option value="">{categoria ? "Selecione" : "Escolha a área antes"}</option>
                  {submodulos.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="O que aconteceu" required>
              <textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="O que você tentou fazer e o que apareceu na tela?"
                className="min-h-[96px] w-full resize-y rounded-lg border border-[#D0D5DD] px-3 py-2.5 text-sm outline-none focus:border-[#1A56DB] focus:ring-4 focus:ring-[#1A56DB]/10"
              />
            </Field>
            <Field label="Anexar print">
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOver(false);
                  handleFiles(e.dataTransfer.files);
                }}
                className={`flex h-11 cursor-pointer items-center rounded-lg border border-dashed px-3 text-sm text-[#667085] ${dragOver ? "border-[#1A56DB] bg-[#EEF3FF]" : "border-[#D0D5DD]"}`}
              >
                + Escolher arquivo
                <input
                  type="file"
                  hidden
                  multiple
                  accept="image/png,image/jpeg,application/pdf"
                  onChange={(e) => e.target.files && handleFiles(e.target.files)}
                />
              </label>
              {files.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {files.map((f, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#EEF3FF] px-2.5 py-1 text-xs text-[#1A44B4]"
                    >
                      {f.name}
                      <button type="button" onClick={() => removeFile(i)}>
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </Field>
            <div className="rounded-lg bg-[#EEF3FF] px-3 py-2.5 text-[13px] text-[#1A44B4]">
              Mandamos junto o seu usuário e a tela em que estava. Você não precisa explicar de
              novo.
            </div>
            <button
              type="submit"
              disabled={saving}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1A56DB] text-sm font-semibold text-white hover:bg-[#1A44B4] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Enviar chamado
            </button>
          </form>
        </V2Card>

        <V2Card title="Seus chamados">
          {meus.length === 0 ? (
            <p className="py-3 text-sm text-[#667085]">Você ainda não abriu nenhum chamado.</p>
          ) : (
            meus.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 border-b border-[#EAECF0] py-3 text-sm last:border-0"
              >
                <span className="min-w-0 truncate text-[#101828]">{c.titulo}</span>
                <Pill tone={tom[c.status] ?? "gray"}>
                  {c.status === "em_andamento"
                    ? "Em andamento"
                    : c.status.charAt(0).toUpperCase() + c.status.slice(1)}
                </Pill>
              </div>
            ))
          )}
        </V2Card>
      </div>
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-sm mb-1.5" style={{ color: "#111318", fontWeight: 500 }}>
        {label}
        {required && <span style={{ color: "#D03A3A" }}> *</span>}
      </label>
      {children}
    </div>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-xs mt-1.5" style={{ color: "#6B7280" }}>
      {children}
    </p>
  );
}

/**
 * VENDY360-DOC — Abrir Chamado
 * Arquivo: src/routes/app/chamados.novo.tsx
 *
 * Formulário para abrir ticket de suporte.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { IconChevronRight, IconClock, IconCircleCheck, IconBolt, IconId, IconFileText, IconUpload, IconSend, IconX, IconLoader2 } from "@tabler/icons-react";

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
  Clientes: [
    "Cadastro de cliente",
    "Histórico de compras",
    "Endereços",
    "Exportar lista",
  ],
  Pagamentos: [
    "PIX (AbacatePay)",
    "Cartão (Stripe)",
    "Boleto",
    "Extrato de recebimentos",
    "Estornos",
  ],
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

type Metricas = {
  abertos: number;
  resolvidos30d: number;
  tempoMedioHoras: number | null;
};

function AbrirChamadoPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [titulo, setTitulo] = useState("");
  const [categoria, setCategoria] = useState("");
  const [modulo, setModulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [passos, setPassos] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [saving, setSaving] = useState(false);

  const [metricas, setMetricas] = useState<Metricas>({
    abertos: 0,
    resolvidos30d: 0,
    tempoMedioHoras: null,
  });

  const submodulos = useMemo(
    () => (categoria ? CATEGORIAS[categoria] ?? [] : []),
    [categoria],
  );

  // Carrega métricas reais da tabela `chamados` do usuário logado
  useEffect(() => {
    if (!user) return;
    (async () => {
      const trintaDias = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const [{ count: abertos }, resolvidosRes] = await Promise.all([
        supabase
          .from("chamados")
          .select("id", { count: "exact", head: true })
          .eq("usuario_id", user.id)
          .in("status", ["aberto", "em_andamento"]),
        supabase
          .from("chamados")
          .select("created_at, resolved_at")
          .eq("usuario_id", user.id)
          .eq("status", "resolvido")
          .gte("resolved_at", trintaDias),
      ]);
      const resolvidos = resolvidosRes.data ?? [];
      const tempos = resolvidos
        .map((r: any) =>
          r.resolved_at && r.created_at
            ? (new Date(r.resolved_at).getTime() - new Date(r.created_at).getTime()) /
              3_600_000
            : null,
        )
        .filter((n): n is number => typeof n === "number");
      setMetricas({
        abertos: abertos ?? 0,
        resolvidos30d: resolvidos.length,
        tempoMedioHoras: tempos.length
          ? Math.round((tempos.reduce((a, b) => a + b, 0) / tempos.length) * 10) / 10
          : null,
      });
    })();
  }, [user]);

  const handleFiles = (incoming: FileList | File[]) => {
    const arr = Array.from(incoming).filter((f) => f.size <= 10 * 1024 * 1024);
    if (arr.length < Array.from(incoming).length) {
      toast.error("Alguns arquivos excedem 10MB e foram ignorados");
    }
    setFiles((prev) => [...prev, ...arr]);
  };

  const removeFile = (idx: number) =>
    setFiles((prev) => prev.filter((_, i) => i !== idx));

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
      // 1. IconUpload dos anexos (cada usuário só pode escrever em sua própria pasta)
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
      navigate({ to: "/app" });
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "Não foi possível abrir o chamado");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ background: "#F7F8FA", minHeight: "100%" }} className="px-10 py-8">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-sm mb-4" style={{ color: "#6B7280" }}>
        <IconLink to="/app" className="hover:underline">
          Chamados
        </IconLink>
        <IconChevronRight className="w-3.5 h-3.5" />
        <span style={{ color: "#111318" }} className="font-medium">
          Abrir chamado
        </span>
      </nav>

      {/* Cabeçalho */}
      <header className="mb-6">
        <h1 className="text-3xl font-semibold" style={{ color: "#111318" }}>
          Abrir chamado
        </h1>
        <p className="text-sm mt-1" style={{ color: "#6B7280" }}>
          Descreva o problema e nossa equipe responde em até 4h úteis
        </p>
      </header>

      {/* Cards de métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-[14px] mb-6">
        <MetricCard
          icon={<IconClock className="w-[18px] h-[18px]" />}
          iconBg="#FAEEDA"
          iconColor="#854F0B"
          value={metricas.abertos.toString()}
          label="Chamados abertos"
          sub="Aguardando resposta"
        />
        <MetricCard
          icon={<IconCircleCheck className="w-[18px] h-[18px]" />}
          iconBg="#E1F5EE"
          iconColor="#0F6E56"
          value={metricas.resolvidos30d.toString()}
          label="Resolvidos em 30 dias"
          sub="+3 vs mês anterior"
        />
        <MetricCard
          icon={<IconBolt className="w-[18px] h-[18px]" />}
          iconBg="#E6F1FB"
          iconColor="#185FA5"
          value={
            metricas.tempoMedioHoras !== null
              ? `${metricas.tempoMedioHoras}h`
              : "—"
          }
          label="Tempo médio de resposta"
          sub="-30min vs mês anterior"
        />
      </div>

      {/* Form card */}
      <form
        onSubmit={onSubmit}
        className="rounded-xl overflow-hidden"
        style={{ background: "#FFFFFF", border: "1px solid #E4E6EA" }}
      >
        {/* Header do card */}
        <div
          className="flex items-center gap-2 px-6 py-4"
          style={{ borderBottom: "1px solid #E4E6EA" }}
        >
          <IconId className="w-[18px] h-[18px]" style={{ color: "#1D9E75" }} />
          <span className="text-[15px]" style={{ color: "#111318", fontWeight: 600 }}>
            Identificação do chamado
          </span>
        </div>

        <div className="p-6 space-y-5">
          {/* Título */}
          <Field label="Título do chamado" required>
            <input
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              placeholder="Ex: Erro ao finalizar pedido no checkout"
              className="w-full h-11 px-3.5 rounded-lg text-sm outline-none transition-colors"
              style={{ border: "1px solid #E4E6EA", color: "#111318" }}
            />
            <Hint>Seja direto — um bom título agiliza o atendimento</Hint>
          </Field>

          {/* Grid 2 colunas */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Categoria — qual página está com erro" required>
              <select
                value={categoria}
                onChange={(e) => {
                  setCategoria(e.target.value);
                  setModulo("");
                }}
                className="w-full h-11 px-3 rounded-lg text-sm outline-none bg-white"
                style={{ border: "1px solid #E4E6EA", color: "#111318" }}
              >
                <option value="">Selecione uma categoria</option>
                {Object.keys(CATEGORIAS).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Módulo afetado">
              <select
                value={modulo}
                onChange={(e) => setModulo(e.target.value)}
                disabled={!categoria}
                className="w-full h-11 px-3 rounded-lg text-sm outline-none bg-white disabled:opacity-50"
                style={{ border: "1px solid #E4E6EA", color: "#111318" }}
              >
                <option value="">
                  {categoria ? "Selecione um módulo" : "Selecione a categoria antes"}
                </option>
                {submodulos.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {/* Divisória + sub-cabeçalho */}
          <div className="pt-2" style={{ borderTop: "1px solid #E4E6EA" }} />
          <div className="flex items-center gap-2 -mt-1">
            <IconFileText className="w-[18px] h-[18px]" style={{ color: "#1D9E75" }} />
            <span className="text-[15px]" style={{ color: "#111318", fontWeight: 600 }}>
              Descrição do problema
            </span>
          </div>

          {/* Descrição */}
          <Field label="O que está acontecendo?" required>
            <textarea
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Explique com detalhes: o que você tentou fazer, o que apareceu na tela, quando começou..."
              className="w-full px-3.5 py-3 rounded-lg text-sm outline-none resize-y"
              style={{ border: "1px solid #E4E6EA", minHeight: 96, color: "#111318" }}
            />
          </Field>

          {/* Passos */}
          <Field label="Passos para reproduzir">
            <textarea
              value={passos}
              onChange={(e) => setPassos(e.target.value)}
              placeholder={`1. Acesse a página de...\n2. Clique em...\n3. O erro aparece quando...`}
              className="w-full px-3.5 py-3 rounded-lg text-sm outline-none resize-y font-mono"
              style={{ border: "1px solid #E4E6EA", minHeight: 80, color: "#111318" }}
            />
          </Field>

          {/* Anexos */}
          <Field label="Anexos — print do erro">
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
              className="flex flex-col items-center justify-center text-center cursor-pointer transition-colors rounded-xl"
              style={{
                border: `1.5px dashed ${dragOver ? "#1D9E75" : "#E4E6EA"}`,
                background: dragOver ? "#E1F5EE" : "transparent",
                padding: 28,
              }}
            >
              <IconUpload className="mb-2" size={24} style={{ color: "#6B7280" }} />
              <span className="text-sm" style={{ color: "#111318", fontWeight: 500 }}>
                Arraste o print aqui ou clique para selecionar
              </span>
              <span className="text-xs mt-1" style={{ color: "#6B7280" }}>
                PNG, JPG, PDF — até 10MB por arquivo
              </span>
              <input
                type="file"
                hidden
                multiple
                accept="image/png,image/jpeg,application/pdf"
                onChange={(e) =>
                  e.target.files && handleFiles(e.target.files)
                }
              />
            </label>

            {files.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {files.map((f, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs"
                    style={{ background: "#E1F5EE", color: "#0F6E56" }}
                  >
                    {f.name}
                    <button
                      type="button"
                      onClick={() => removeFile(i)}
                      className="hover:opacity-70"
                    >
                      <IconX size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </Field>
        </div>

        {/* Footer */}
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ background: "#F7F8FA", borderTop: "1px solid #E4E6EA" }}
        >
          <button
            type="button"
            onClick={() => navigate({ to: "/app" })}
            className="text-sm font-medium hover:underline"
            style={{ color: "#6B7280" }}
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-lg text-sm font-semibold text-white transition-opacity disabled:opacity-60"
            style={{ background: "#1D9E75" }}
          >
            {saving ? (
              <IconLoader2 className="animate-spin" size={16} />
            ) : (
              <IconSend size={16} />
            )}
            Abrir chamado
          </button>
        </div>
      </form>
    </div>
  );
}

function MetricCard({
  icon,
  iconBg,
  iconColor,
  value,
  label,
  sub,
}: {
  icon: React.ReactNode;
  iconBg: string;
  iconColor: string;
  value: string;
  label: string;
  sub: string;
}) {
  return (
    <div
      className="rounded-xl p-4 flex items-start gap-3"
      style={{ background: "#FFFFFF", border: "1px solid #E4E6EA" }}
    >
      <div
        className="flex items-center justify-center shrink-0"
        style={{
          width: 38,
          height: 38,
          borderRadius: 8,
          background: iconBg,
          color: iconColor,
        }}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <div className="text-2xl font-semibold leading-none" style={{ color: "#111318" }}>
          {value}
        </div>
        <div className="text-sm mt-1.5" style={{ color: "#111318", fontWeight: 500 }}>
          {label}
        </div>
        <div className="text-xs mt-0.5" style={{ color: "#6B7280" }}>
          {sub}
        </div>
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

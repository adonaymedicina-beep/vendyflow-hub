/**
 * VENDY360-DOC — Configuração da Lu
 * Arquivo: src/routes/app/lubot.tsx
 *
 * Página de configuração da assistente Lu Bot: personalidade, respostas,
 * inteligência comercial, handoff, recuperação, FAQ, horário e mensagens.
 * Lê/grava em lubot_config (loja_id NULL = padrão do tenant) e lubot_faq.
 */

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { listarInstancias } from "@/lib/lubot/instances.functions";
import { useTenant } from "@/hooks/use-tenant";
import { PlanGate } from "@/components/PlanGate";
import {
  useLuConfig,
  useSaveLuConfig,
  LU_CONFIG_DEFAULTS,
  type LuConfig,
  type CampoClienteNovo,
} from "@/hooks/useLuConfig";
import {
  useLuFaq,
  useCreateLuFaq,
  useUpdateLuFaq,
  useDeleteLuFaq,
  type LuFaqRow,
} from "@/hooks/useLuFaq";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  IconIdBadge2,
  IconMoodSmile,
  IconUserHeart,
  IconTargetArrow,
  IconTrendingUp,
  IconDiamond,
  IconSearchOff,
  IconUserShare,
  IconRefreshDot,
  IconBook,
  IconClock,
  IconBrandWhatsapp,
  IconLock,
  IconPlus,
  IconDotsVertical,
  IconTrash,
  IconPencil,
  IconCheck,
  IconX,
} from "@tabler/icons-react";

export const Route = createFileRoute("/app/lubot")({
  component: () => (
    <PlanGate feature="lubot_vendas_wpp" featureName="LuBot (Assistente WhatsApp)">
      <ConfigLuPage />
    </PlanGate>
  ),
});

// ============================================================
// Cores do design system
// ============================================================
const C = {
  primary: "#4F3EF5",
  primaryBg: "#EEEDFE",
  accent: "#3C3489",
  muted: "#7A76A6",
  success: "#0F6E56",
  successBg: "#DCF5EC",
  border: "#E7E5F5",
  warn: "#9A5B00",
  warnBg: "#FBEFD9",
};

// ============================================================
// Página
// ============================================================
function ConfigLuPage() {
  const { tenant } = useTenant();
  const navigate = useNavigate();
  const { data: saved } = useLuConfig();
  const salvar = useSaveLuConfig();

  const [form, setForm] = useState<LuConfig>(LU_CONFIG_DEFAULTS);

  useEffect(() => {
    if (saved) setForm({ ...saved, handoff_compra: true });
  }, [saved]);

  const patch = <K extends keyof LuConfig>(k: K, v: LuConfig[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const reload = () => {
    if (saved) setForm({ ...saved, handoff_compra: true });
    else setForm(LU_CONFIG_DEFAULTS);
  };

  return (
    <div
      className="app-typography space-y-5"
      style={{ fontFamily: "Inter, sans-serif", color: C.accent }}
    >
      {/* Cabeçalho */}
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold" style={{ color: C.accent }}>
            Configuração da Lu
          </h1>
          <p className="text-[13px] mt-1" style={{ color: C.muted }}>
            Personalize como sua assistente atende no WhatsApp.
          </p>
        </div>
        <div
          className="flex items-center gap-3 px-4 py-2 rounded-[14px] border shrink-0"
          style={{ borderColor: C.border, background: "#fff" }}
        >
          <div className="text-right">
            <div className="text-[13px] font-semibold" style={{ color: C.accent }}>
              Lu ativa
            </div>
            {form.ativa && (
              <div
                className="text-[12px] font-semibold"
                style={{ color: C.success }}
              >
                Atendendo agora
              </div>
            )}
          </div>
          <Switch
            checked={form.ativa}
            onCheckedChange={(v) => patch("ativa", v)}
          />
        </div>
      </header>

      {/* Status Z-API */}
      <ZapiStatusBanner onManage={() => navigate({ to: "/app/lubot/numeros" })} />

      {/* Grid 2 colunas */}
      <div className="grid gap-5 min-[960px]:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-5 min-w-0">
          {/* Identidade */}
          <SectionCard
            icon={<IconIdBadge2 size={18} stroke={1.75} />}
            title="Identidade"
            description="Como a Lu se apresenta ao cliente."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Nome da assistente">
                <Input
                  value={form.nome_bot ?? ""}
                  onChange={(e) => patch("nome_bot", e.target.value)}
                  placeholder="Lu"
                  className="h-10 text-[13px]"
                />
              </Field>
              <Field label="Nome da loja">
                <Input
                  readOnly
                  value={tenant?.store_name ?? ""}
                  className="h-10 text-[13px] bg-slate-50"
                />
              </Field>
            </div>
          </SectionCard>

          {/* Personalidade */}
          <SectionCard
            icon={<IconMoodSmile size={18} stroke={1.75} />}
            title="Personalidade e voz"
            description="Como ela fala com sua cliente."
          >
            <Field label="Formalidade">
              <Segmented
                value={form.formalidade}
                onChange={(v) => patch("formalidade", v as LuConfig["formalidade"])}
                options={[
                  { value: "formal", label: "Formal (você)" },
                  { value: "equilibrada", label: "Equilibrada" },
                  { value: "descontraida", label: "Descontraída" },
                ]}
              />
            </Field>
            <Field label="Uso de emojis">
              <Segmented
                value={form.nivel_emoji}
                onChange={(v) => patch("nivel_emoji", v as LuConfig["nivel_emoji"])}
                options={[
                  { value: "nenhum", label: "Nenhum" },
                  { value: "moderado", label: "Moderado" },
                  { value: "bastante", label: "Bastante" },
                ]}
              />
            </Field>
            <Field label="Instruções extras (opcional)">
              <Textarea
                value={form.instrucoes_extras ?? ""}
                onChange={(e) => patch("instrucoes_extras", e.target.value)}
                placeholder="Ex.: sempre confirmar tamanho antes de finalizar"
                rows={3}
                className="text-[13px]"
              />
            </Field>
          </SectionCard>

          {/* Conhecer o cliente */}
          <SectionCard
            icon={<IconUserHeart size={18} stroke={1.75} />}
            title="Conhecer o cliente"
            description="O que a Lu observa e memoriza sobre cada cliente."
          >
            <ToggleRow
              label="Analisar histórico de compras"
              checked={form.analisar_historico}
              onChange={(v) => patch("analisar_historico", v)}
            />
            <ToggleRow
              label="Considerar avaliações (NPS e CSAT)"
              checked={form.considerar_avaliacoes}
              onChange={(v) => patch("considerar_avaliacoes", v)}
            />
            <ToggleRow
              label="Construir memória da cliente"
              checked={form.construir_memoria}
              onChange={(v) => patch("construir_memoria", v)}
            />
            <ToggleRow
              label="Cliente nova: perguntar e salvar no CRM"
              checked={form.cadastrar_cliente_novo}
              onChange={(v) => patch("cadastrar_cliente_novo", v)}
            />
            <div
              className={`mt-2 p-3 rounded-[14px] border ${
                form.cadastrar_cliente_novo ? "" : "opacity-40 pointer-events-none"
              }`}
              style={{ borderColor: C.border, background: "#FAFAFF" }}
            >
              <div
                className="text-[12px] font-semibold mb-2"
                style={{ color: C.accent }}
              >
                Dados a pedir de uma cliente nova
              </div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { v: "nome", l: "Nome" },
                    { v: "aniversario", l: "Aniversário" },
                    { v: "email", l: "E-mail" },
                    { v: "como_conheceu", l: "Como conheceu a loja" },
                  ] as { v: CampoClienteNovo; l: string }[]
                ).map((opt) => {
                  const checked = form.campos_cliente_novo.includes(opt.v);
                  return (
                    <label
                      key={opt.v}
                      className="flex items-center gap-2 text-[13px] cursor-pointer"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(v) => {
                          const next = v
                            ? [...form.campos_cliente_novo, opt.v]
                            : form.campos_cliente_novo.filter((x) => x !== opt.v);
                          patch("campos_cliente_novo", next);
                        }}
                      />
                      <span>{opt.l}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </SectionCard>

          {/* O que a Lu responde */}
          <SectionCard
            icon={<IconTargetArrow size={18} stroke={1.75} />}
            title="O que a Lu responde"
            description="Marque os temas que a Lu pode responder sozinha."
          >
            <ToggleRow
              label="Preços dos produtos"
              checked={form.responde_precos}
              onChange={(v) => patch("responde_precos", v)}
            />
            <ToggleRow
              label="Produtos e estoque"
              checked={form.responde_estoque}
              onChange={(v) => patch("responde_estoque", v)}
            />
            <ToggleRow
              label="Promoções e cupons"
              checked={form.responde_promocoes}
              onChange={(v) => patch("responde_promocoes", v)}
            />
            <ToggleRow
              label="Horário e endereço"
              checked={form.responde_horario_endereco}
              onChange={(v) => patch("responde_horario_endereco", v)}
            />
            <ToggleRow
              label="Formas de pagamento"
              checked={form.responde_pagamento}
              onChange={(v) => patch("responde_pagamento", v)}
            />
          </SectionCard>

          {/* Inteligência comercial */}
          <SectionCard
            icon={<IconTrendingUp size={18} stroke={1.75} />}
            title="Inteligência comercial"
            description="A Lu usa essas jogadas para vender mais."
            headerRight={
              <div
                className="flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold"
                style={{ background: C.warnBg, color: C.warn }}
              >
                <IconDiamond size={12} stroke={1.75} />
                onde mora o ouro
              </div>
            }
          >
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["ic_upsell", "Fazer upsell"],
                  ["ic_crosssell", "Fazer cross-sell"],
                  ["ic_novidades", "Mostrar novidades"],
                  ["ic_lancamentos", "Mostrar lançamentos"],
                  ["ic_mais_vendidos", "Mostrar mais vendidos"],
                  ["ic_relacionados", "Mostrar relacionados"],
                  ["ic_premium", "Mostrar produtos premium"],
                  ["ic_mais_baratos", "Mostrar mais baratos"],
                ] as [keyof LuConfig, string][]
              ).map(([k, l]) => (
                <label
                  key={k as string}
                  className="flex items-center gap-2 text-[13px] cursor-pointer"
                >
                  <Checkbox
                    checked={form[k] as boolean}
                    onCheckedChange={(v) => patch(k, !!v as any)}
                  />
                  <span>{l}</span>
                </label>
              ))}
            </div>
          </SectionCard>

          {/* Produto não encontrado */}
          <SectionCard
            icon={<IconSearchOff size={18} stroke={1.75} />}
            title="Quando o produto não existir"
            description="O que a Lu faz se o cliente pedir algo fora do catálogo."
          >
            <div className="space-y-2">
              {(
                [
                  ["nao_responder", "Não responder sobre isso"],
                  ["similares", "Oferecer produtos similares"],
                  ["categoria", "Oferecer categoria semelhante"],
                  ["avisar", "Perguntar se deseja ser avisada quando chegar"],
                ] as [LuConfig["produto_nao_encontrado"], string][]
              ).map(([v, l]) => (
                <label
                  key={v}
                  className={`flex items-center gap-3 p-3 rounded-[14px] border cursor-pointer text-[13px] ${
                    form.produto_nao_encontrado === v ? "" : "hover:bg-slate-50"
                  }`}
                  style={{
                    borderColor:
                      form.produto_nao_encontrado === v ? C.primary : C.border,
                    background:
                      form.produto_nao_encontrado === v ? C.primaryBg : "#fff",
                    color: C.accent,
                  }}
                >
                  <input
                    type="radio"
                    className="accent-[var(--tw-accent)]"
                    style={{ accentColor: C.primary }}
                    checked={form.produto_nao_encontrado === v}
                    onChange={() => patch("produto_nao_encontrado", v)}
                  />
                  <span>{l}</span>
                </label>
              ))}
            </div>
          </SectionCard>

          {/* Handoff */}
          <SectionCard
            icon={<IconUserShare size={18} stroke={1.75} />}
            title="Quando passar para um humano"
            description="Situações em que a Lu chama uma pessoa da equipe."
          >
            <div
              className="flex items-center justify-between p-3 rounded-[14px] border"
              style={{ borderColor: C.border, background: "#FAFAFF" }}
            >
              <div className="flex items-center gap-2 text-[13px]">
                <span style={{ color: C.accent }}>Cliente quer comprar</span>
                <span
                  className="flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
                  style={{ background: C.successBg, color: C.success }}
                >
                  <IconLock size={12} stroke={1.75} /> sempre ativo
                </span>
              </div>
              <Switch checked disabled />
            </div>
            <ToggleRow
              label="Reclamação ou problema"
              checked={form.handoff_reclamacao}
              onChange={(v) => patch("handoff_reclamacao", v)}
            />
            <ToggleRow
              label="Cliente pede um atendente"
              checked={form.handoff_pede_atendente}
              onChange={(v) => patch("handoff_pede_atendente", v)}
            />
            <ToggleRow
              label="Dúvida que a Lu não sabe"
              checked={form.handoff_duvida_desconhecida}
              onChange={(v) => patch("handoff_duvida_desconhecida", v)}
            />
            <Field label="Mensagem ao transferir">
              <Input
                value={form.mensagem_transferencia ?? ""}
                onChange={(e) => patch("mensagem_transferencia", e.target.value)}
                placeholder="Só um instante, vou chamar alguém da equipe 😊"
                className="h-10 text-[13px]"
              />
            </Field>
          </SectionCard>

          {/* Recuperação */}
          <SectionCard
            icon={<IconRefreshDot size={18} stroke={1.75} />}
            title="Recuperação de cliente"
            description="Se a cliente sumir no meio da conversa, a Lu volta a falar."
          >
            <ToggleRow
              label="Enviar mensagem se a cliente sumir"
              checked={form.recuperacao_ativa}
              onChange={(v) => patch("recuperacao_ativa", v)}
            />
            <div
              className={
                form.recuperacao_ativa ? "" : "opacity-40 pointer-events-none"
              }
            >
              <div className="flex flex-wrap items-center gap-2 text-[13px] mt-2">
                <span>Se ficar sem responder por</span>
                <Select
                  value={String(form.recuperacao_minutos)}
                  onValueChange={(v) =>
                    patch("recuperacao_minutos", Number(v))
                  }
                >
                  <SelectTrigger className="w-[150px] h-9 text-[13px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 minutos</SelectItem>
                    <SelectItem value="30">30 minutos</SelectItem>
                    <SelectItem value="60">1 hora</SelectItem>
                    <SelectItem value="180">3 horas</SelectItem>
                  </SelectContent>
                </Select>
                <span>enviar:</span>
              </div>
              <Textarea
                value={form.recuperacao_mensagem ?? ""}
                onChange={(e) => patch("recuperacao_mensagem", e.target.value)}
                placeholder="Oi! Ainda posso te ajudar por aqui? 💜"
                rows={2}
                className="mt-2 text-[13px]"
              />
            </div>
          </SectionCard>

          {/* Base de conhecimento */}
          <FaqSection />

          {/* Horário e mensagens */}
          <SectionCard
            icon={<IconClock size={18} stroke={1.75} />}
            title="Horário e mensagens"
            description="Quando a loja atende e o que a Lu diz nos extremos."
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Abre às">
                <Input
                  type="time"
                  value={form.horario_inicio ?? ""}
                  onChange={(e) => patch("horario_inicio", e.target.value || null)}
                  className="h-10 text-[13px]"
                />
              </Field>
              <Field label="Fecha às">
                <Input
                  type="time"
                  value={form.horario_fim ?? ""}
                  onChange={(e) => patch("horario_fim", e.target.value || null)}
                  className="h-10 text-[13px]"
                />
              </Field>
            </div>
            <Field label="Saudação de abertura">
              <Input
                value={form.saudacao ?? ""}
                onChange={(e) => patch("saudacao", e.target.value)}
                placeholder="Oi! Sou a Lu 💜 Como posso te ajudar hoje?"
                className="h-10 text-[13px]"
              />
            </Field>
            <Field label="Mensagem fora do horário">
              <Textarea
                value={form.mensagem_ausencia ?? ""}
                onChange={(e) => patch("mensagem_ausencia", e.target.value)}
                placeholder="A loja está fechada agora. Voltamos amanhã às 9h!"
                rows={2}
                className="text-[13px]"
              />
            </Field>
          </SectionCard>

          {/* Barra de ações */}
          <div
            className="sticky bottom-0 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-end gap-2 border-t"
            style={{ background: "#fff", borderColor: C.border }}
          >
            <Button
              variant="ghost"
              onClick={reload}
              className="text-[13px] font-semibold"
              style={{ color: C.muted }}
            >
              Cancelar
            </Button>
            <Button
              onClick={() => salvar.mutate(form)}
              disabled={salvar.isPending}
              className="text-[13px] font-semibold text-white"
              style={{ background: C.primary }}
            >
              {salvar.isPending ? "Salvando..." : "Salvar configuração"}
            </Button>
          </div>
        </div>

        {/* Prévia sticky */}
        <div className="min-w-0">
          <div className="min-[960px]:sticky min-[960px]:top-4">
            <WhatsPreview form={form} storeName={tenant?.store_name ?? "sua loja"} />
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// Faixa Z-API
// ============================================================
function ZapiStatusBanner({ onManage }: { onManage: () => void }) {
  const fetchInstancias = useServerFn(listarInstancias);
  const { data: instancias = [] } = useQuery({
    queryKey: ["lubot-instancias"],
    queryFn: () => fetchInstancias(),
  });

  const conectada = (instancias as any[]).find(
    (i) => i.is_active && i.numero_whatsapp,
  );

  return (
    <div
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-3 rounded-[14px] border"
      style={{ borderColor: C.border, background: "#fff" }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-9 h-9 rounded-[10px] grid place-items-center shrink-0"
          style={{ background: C.primaryBg, color: C.primary }}
        >
          <IconBrandWhatsapp size={18} stroke={1.75} />
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold truncate" style={{ color: C.accent }}>
            WhatsApp {conectada ? "conectado" : "não conectado"} via Z-API
          </div>
          <div className="text-[12px] truncate" style={{ color: C.muted }}>
            {conectada
              ? `${conectada.numero_whatsapp} · online`
              : "Conecte um número para a Lu começar a atender."}
          </div>
        </div>
      </div>
      <Button
        variant="outline"
        onClick={onManage}
        className="text-[12px] font-semibold h-9 shrink-0"
        style={{ borderColor: C.border, color: C.accent }}
      >
        Gerenciar números
      </Button>
    </div>
  );
}

// ============================================================
// FAQ
// ============================================================
function FaqSection() {
  const { data: faqs = [] } = useLuFaq();
  const criar = useCreateLuFaq();
  const atualizar = useUpdateLuFaq();
  const excluir = useDeleteLuFaq();

  const [adicionando, setAdicionando] = useState(false);
  const [novaP, setNovaP] = useState("");
  const [novaR, setNovaR] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editP, setEditP] = useState("");
  const [editR, setEditR] = useState("");

  const resetNova = () => {
    setNovaP("");
    setNovaR("");
    setAdicionando(false);
  };

  const salvarNova = async () => {
    if (!novaP.trim() || !novaR.trim()) return;
    await criar.mutateAsync({
      pergunta: novaP.trim(),
      resposta: novaR.trim(),
      ordem: faqs.length,
    });
    resetNova();
  };

  const iniciarEdicao = (f: LuFaqRow) => {
    setEditId(f.id);
    setEditP(f.pergunta);
    setEditR(f.resposta);
  };

  const salvarEdicao = async () => {
    if (!editId) return;
    await atualizar.mutateAsync({
      id: editId,
      pergunta: editP.trim(),
      resposta: editR.trim(),
    });
    setEditId(null);
  };

  return (
    <SectionCard
      icon={<IconBook size={18} stroke={1.75} />}
      title="Base de conhecimento"
      description="Perguntas e respostas prontas que a Lu usa como referência."
    >
      <div className="space-y-2">
        {faqs.map((f) =>
          editId === f.id ? (
            <div
              key={f.id}
              className="p-3 rounded-[14px] border space-y-2"
              style={{ borderColor: C.primary, background: C.primaryBg }}
            >
              <Input
                value={editP}
                onChange={(e) => setEditP(e.target.value)}
                placeholder="Pergunta"
                className="h-9 text-[13px]"
              />
              <Textarea
                value={editR}
                onChange={(e) => setEditR(e.target.value)}
                placeholder="Resposta"
                rows={2}
                className="text-[13px]"
              />
              <div className="flex justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setEditId(null)}
                  className="text-[12px]"
                >
                  <IconX size={14} stroke={1.75} /> Cancelar
                </Button>
                <Button
                  size="sm"
                  onClick={salvarEdicao}
                  className="text-[12px] text-white"
                  style={{ background: C.primary }}
                >
                  <IconCheck size={14} stroke={1.75} /> Salvar
                </Button>
              </div>
            </div>
          ) : (
            <div
              key={f.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 p-3 rounded-[14px] border"
              style={{ borderColor: C.border, background: "#fff" }}
            >
              <div className="min-w-0">
                <div
                  className="text-[13px] font-semibold truncate"
                  style={{ color: C.accent }}
                >
                  {f.pergunta}
                </div>
                <div className="text-[12px] mt-1" style={{ color: C.muted }}>
                  {f.resposta}
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
                    <IconDotsVertical size={16} stroke={1.75} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => iniciarEdicao(f)}>
                    <IconPencil size={14} stroke={1.75} className="mr-2" /> Editar
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => excluir.mutate(f.id)}
                    className="text-red-600"
                  >
                    <IconTrash size={14} stroke={1.75} className="mr-2" /> Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ),
        )}

        {adicionando ? (
          <div
            className="p-3 rounded-[14px] border space-y-2"
            style={{ borderColor: C.primary, background: C.primaryBg }}
          >
            <Input
              value={novaP}
              onChange={(e) => setNovaP(e.target.value)}
              placeholder="Pergunta (ex.: Vocês entregam em SP?)"
              className="h-9 text-[13px]"
            />
            <Textarea
              value={novaR}
              onChange={(e) => setNovaR(e.target.value)}
              placeholder="Resposta que a Lu deve dar"
              rows={2}
              className="text-[13px]"
            />
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={resetNova}
                className="text-[12px]"
              >
                Cancelar
              </Button>
              <Button
                size="sm"
                onClick={salvarNova}
                disabled={criar.isPending}
                className="text-[12px] text-white"
                style={{ background: C.primary }}
              >
                <IconCheck size={14} stroke={1.75} /> Adicionar
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdicionando(true)}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-[14px] text-[13px] font-semibold border border-dashed"
            style={{ borderColor: C.primary, color: C.primary, background: "#fff" }}
          >
            <IconPlus size={14} stroke={1.75} /> Adicionar pergunta
          </button>
        )}
      </div>
    </SectionCard>
  );
}

// ============================================================
// Prévia WhatsApp
// ============================================================
function WhatsPreview({ form, storeName }: { form: LuConfig; storeName: string }) {
  const nome = form.nome_bot || "Lu";
  const emoji =
    form.nivel_emoji === "bastante" ? "💜✨" : form.nivel_emoji === "moderado" ? "💜" : "";
  const saudacao =
    (form.saudacao?.trim() ||
      (form.formalidade === "formal"
        ? `Olá! Sou ${nome}, da ${storeName}. Como posso ajudá-la?`
        : form.formalidade === "descontraida"
        ? `Oiê! Aqui é a ${nome} da ${storeName} ${emoji}`
        : `Oi! Sou a ${nome} da ${storeName} ${emoji} Como posso te ajudar?`)) as string;

  const bolhas = useMemo(() => {
    const arr: { from: "bot" | "cli"; text: string }[] = [
      { from: "bot", text: saudacao },
      { from: "cli", text: "oi, vcs têm vestido preto tam M?" },
    ];
    if (form.responde_estoque) {
      arr.push({
        from: "bot",
        text: `Tenho sim ${emoji} temos 3 modelos em M disponíveis agora.`,
      });
    }
    if (form.ic_upsell) {
      arr.push({
        from: "bot",
        text: `Se levar 2 peças, sai com 10% off ${form.nivel_emoji !== "nenhum" ? "🛍️" : ""}`,
      });
    }
    return arr;
  }, [saudacao, emoji, form.responde_estoque, form.ic_upsell, form.nivel_emoji]);

  return (
    <div
      className="rounded-[14px] border overflow-hidden"
      style={{ borderColor: C.border, background: "#EDE4DD" }}
    >
      <div
        className="flex items-center gap-2 px-4 py-3"
        style={{ background: "#075E54", color: "#fff" }}
      >
        <div className="w-8 h-8 rounded-full bg-white/20 grid place-items-center text-[13px] font-semibold">
          {nome[0]?.toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold truncate">{nome}</div>
          <div className="text-[11px] opacity-80">online</div>
        </div>
      </div>
      <div className="p-3 space-y-2 max-h-[70vh] overflow-y-auto">
        {bolhas.map((b, i) => (
          <div
            key={i}
            className={`flex ${b.from === "bot" ? "justify-start" : "justify-end"}`}
          >
            <div
              className="max-w-[80%] px-3 py-2 rounded-2xl text-[13px] whitespace-pre-wrap"
              style={{
                background: b.from === "bot" ? "#fff" : "#DCF8C6",
                color: "#0B1F1A",
              }}
            >
              {b.text}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// Componentes utilitários
// ============================================================
function SectionCard({
  icon,
  title,
  description,
  headerRight,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card
      className="p-5 rounded-[14px] shadow-none space-y-3"
      style={{ borderColor: C.border, borderWidth: 1 }}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <div
            className="flex items-center gap-2 text-[14px] font-semibold"
            style={{ color: C.accent }}
          >
            <span style={{ color: C.primary }}>{icon}</span>
            {title}
          </div>
          {description && (
            <div className="text-[12px] mt-0.5" style={{ color: C.muted }}>
              {description}
            </div>
          )}
        </div>
        {headerRight}
      </div>
      <div className="space-y-3">{children}</div>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1">
      <div className="text-[12px] font-semibold" style={{ color: C.accent }}>
        {label}
      </div>
      {children}
    </label>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div
      className="flex items-center justify-between gap-3 p-3 rounded-[14px] border"
      style={{ borderColor: C.border, background: "#fff" }}
    >
      <span className="text-[13px]" style={{ color: C.accent }}>
        {label}
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: string }[];
}) {
  return (
    <div
      className="inline-flex p-1 rounded-[14px] border w-full"
      style={{ borderColor: C.border, background: "#fff" }}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className="flex-1 text-[12px] font-semibold px-3 py-1.5 rounded-[10px] transition-colors"
            style={{
              background: active ? C.primary : "transparent",
              color: active ? "#fff" : C.muted,
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

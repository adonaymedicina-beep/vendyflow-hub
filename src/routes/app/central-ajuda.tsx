/**
 * VENDY360 — Central de Ajuda (base de conhecimento)
 * src/routes/app/central-ajuda.tsx
 *
 * Biblioteca de autoatendimento: busca, primeiros passos, categorias por tema
 * e artigos passo a passo abertos em painel lateral. Suporte (chat + chamado)
 * fica como último recurso no rodapé, reaproveitando SupportChat.
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  IconSearch,
  IconClock,
  IconMapPin,
  IconThumbUp,
  IconThumbDown,
  IconMessageCircle,
  IconShoppingCart,
  IconBox,
  IconUsers,
  IconBrandWhatsapp,
  IconCash,
  IconFileInvoice,
  IconUserHeart,
  IconSettings,
} from "@tabler/icons-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { SupportChat } from "@/components/support/SupportChat";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useTenant } from "@/hooks/use-tenant";
import { useAuth } from "@/contexts/AuthContext";
import { PageHeader } from "@/components/layout/v2";

export const Route = createFileRoute("/app/central-ajuda")({
  component: CentralAjudaPage,
  head: () => ({
    meta: [
      { title: "Central de Ajuda — Vendy360" },
      {
        name: "description",
        content:
          "Aprenda a usar o Vendy360 e descubra onde fazer cada coisa. Base de conhecimento, tutoriais e suporte.",
      },
    ],
  }),
});

type Passo = { t: string; d: string };
type CatId = "pdv" | "prod" | "crm" | "whats" | "fin" | "fiscal" | "rh" | "config";
type Artigo = {
  id: string;
  cat: CatId;
  catLabel: string;
  titulo: string;
  resumo: string;
  min: number;
  onde: string;
  passos: Passo[];
};

const CATS: { id: CatId; nome: string; Icon: typeof IconShoppingCart }[] = [
  { id: "pdv", nome: "PDV & Caixa", Icon: IconShoppingCart },
  { id: "prod", nome: "Produtos & Estoque", Icon: IconBox },
  { id: "crm", nome: "CRM & Clientes", Icon: IconUsers },
  { id: "whats", nome: "WhatsApp & Lu Bot", Icon: IconBrandWhatsapp },
  { id: "fin", nome: "Financeiro", Icon: IconCash },
  { id: "fiscal", nome: "Fiscal (NFC-e)", Icon: IconFileInvoice },
  { id: "rh", nome: "RH & Equipe", Icon: IconUserHeart },
  { id: "config", nome: "Configurações", Icon: IconSettings },
];

const ARTIGOS: Artigo[] = [
  {
    id: "pp-loja",
    cat: "config",
    catLabel: "Primeiros passos",
    titulo: "Configure os dados da sua loja",
    resumo: "Nome, CNPJ, endereço e logo que aparecem nas vendas e etiquetas.",
    min: 3,
    onde: "Menu lateral › Configurações › Dados da empresa",
    passos: [
      {
        t: "Abra Configurações",
        d: 'No menu lateral, clique em Configurações e depois em "Dados da empresa".',
      },
      {
        t: "Preencha os dados",
        d: "Informe nome fantasia, CNPJ, telefone e endereço. Esses dados aparecem nos recibos e etiquetas.",
      },
      {
        t: "Envie sua logo",
        d: 'Clique em "Enviar logo" e escolha uma imagem PNG ou JPG. Ela é usada nas etiquetas e no catálogo público.',
      },
      { t: "Salve", d: "Clique em Salvar. As informações já valem para todo o sistema." },
    ],
  },
  {
    id: "pp-produto",
    cat: "prod",
    catLabel: "Primeiros passos",
    titulo: "Cadastre seu primeiro produto",
    resumo: "Adicione preço, custo, categoria e variações de cor/tamanho.",
    min: 4,
    onde: "Menu lateral › Produtos › Novo produto",
    passos: [
      { t: "Acesse Produtos", d: 'No menu, clique em Produtos e depois no botão "Novo produto".' },
      {
        t: "Informações básicas",
        d: "Preencha nome, categoria, preço de venda e custo. A margem é calculada sozinha.",
      },
      {
        t: "Adicione variações",
        d: "Se o produto tem grade (cor/tamanho), cadastre as variantes e o estoque de cada uma.",
      },
      {
        t: "Código de barras e foto",
        d: "Informe o EAN (para etiquetas) e envie uma foto para o catálogo.",
      },
      { t: "Salve", d: "Clique em Salvar. O produto já fica disponível no PDV e no estoque." },
    ],
  },
  {
    id: "pp-whats",
    cat: "whats",
    catLabel: "Primeiros passos",
    titulo: "Conecte seu WhatsApp e ative a Lu",
    resumo: "Leia o QR Code e deixe a assistente atender por você.",
    min: 3,
    onde: "Menu lateral › Lu Bot › Números",
    passos: [
      { t: "Abra Lu Bot › Números", d: 'No menu, entre em Lu Bot e depois em "Números".' },
      {
        t: "Leia o QR Code",
        d: 'Clique em "Conectar", abra o WhatsApp no celular e escaneie o QR Code que aparece na tela.',
      },
      {
        t: "Configure a persona",
        d: "Em Lu Bot › Configuração, defina o tom da Lu e o conhecimento sobre sua loja.",
      },
      {
        t: "Ative o atendimento",
        d: "Ligue a chave de ativação. A Lu passa a responder e você acompanha tudo em Atendimentos.",
      },
    ],
  },
  {
    id: "pdv-venda",
    cat: "pdv",
    catLabel: "PDV & Caixa",
    titulo: "Como registrar uma venda no PDV",
    resumo: "Fluxo guiado: cliente, produtos, pagamento e recibo.",
    min: 3,
    onde: "Menu lateral › PDV",
    passos: [
      {
        t: "Abra o PDV",
        d: "Clique em PDV no menu. O caixa precisa estar aberto (veja o artigo de abertura de caixa).",
      },
      {
        t: "Selecione o cliente",
        d: "Busque o cliente pelo nome ou telefone, ou siga sem identificar.",
      },
      {
        t: "Adicione os produtos",
        d: 'Busque por nome, SKU ou código de barras. Ajuste quantidades e veja as sugestões de "Compre Junto".',
      },
      {
        t: "Aplique descontos",
        d: "No carrinho, aplique cupom ou desconto dentro do limite permitido pela política da loja.",
      },
      {
        t: "Escolha o pagamento",
        d: "Selecione uma ou mais formas de pagamento (PIX, cartão, dinheiro, crediário).",
      },
      {
        t: "Finalize",
        d: "Confirme a venda. O recibo é gerado e o estoque baixa automaticamente.",
      },
    ],
  },
  {
    id: "pdv-caixa",
    cat: "pdv",
    catLabel: "PDV & Caixa",
    titulo: "Como abrir e fechar o caixa",
    resumo: "Comece e encerre o dia com o valor inicial e a conferência.",
    min: 2,
    onde: "Menu lateral › Caixa",
    passos: [
      {
        t: "Abra o caixa",
        d: 'Entre em Caixa e clique em "Abrir caixa". Informe o valor inicial (fundo de troco).',
      },
      {
        t: "Opere normalmente",
        d: "Durante o dia, todas as vendas do PDV entram automaticamente no caixa aberto.",
      },
      {
        t: "Feche o caixa",
        d: 'Ao final, clique em "Fechar caixa" e informe o valor contado em dinheiro.',
      },
      {
        t: "Confira divergências",
        d: "O sistema compara o valor esperado com o físico. Justifique diferenças, se houver.",
      },
    ],
  },
  {
    id: "pdv-sangria",
    cat: "pdv",
    catLabel: "PDV & Caixa",
    titulo: "Como fazer sangria e suprimento",
    resumo: "Retire ou adicione dinheiro ao caixa durante o expediente.",
    min: 2,
    onde: "Menu lateral › Caixa › Movimentações",
    passos: [
      { t: "Abra o caixa em uso", d: 'Em Caixa, com o caixa aberto, clique em "Movimentações".' },
      {
        t: "Escolha o tipo",
        d: "Selecione Sangria (retirada) ou Suprimento (entrada de dinheiro).",
      },
      {
        t: "Informe valor e motivo",
        d: "Digite o valor e descreva o motivo — fica registrado no histórico.",
      },
      { t: "Confirme", d: "A movimentação entra na conferência do fechamento." },
    ],
  },
  {
    id: "prod-etiqueta",
    cat: "prod",
    catLabel: "Produtos & Estoque",
    titulo: "Como imprimir etiquetas com código de barras",
    resumo: "Monte a fila, escolha tamanho e folha e imprima.",
    min: 2,
    onde: "Menu lateral › Etiquetas",
    passos: [
      {
        t: "Abra Etiquetas",
        d: "No menu, clique em Etiquetas. Só produtos com EAN cadastrado podem ser impressos.",
      },
      {
        t: "Defina as cópias",
        d: 'Na lista de produtos, digite quantas etiquetas quer de cada item na coluna "Cópias".',
      },
      {
        t: "Ajuste tamanho e folha",
        d: "Escolha o tamanho da etiqueta e o tipo de folha, e ligue Preço/Marca conforme quiser.",
      },
      { t: "Imprima", d: "Confira a fila de impressão e clique em Imprimir." },
    ],
  },
  {
    id: "prod-entrada",
    cat: "prod",
    catLabel: "Produtos & Estoque",
    titulo: "Como dar entrada de mercadoria",
    resumo: "Registre compras e some ao estoque automaticamente.",
    min: 3,
    onde: "Menu lateral › Compras / Entrada de mercadoria",
    passos: [
      {
        t: "Abra Compras",
        d: 'No menu, entre em Compras / Entrada de mercadoria e clique em "Nova entrada".',
      },
      { t: "Informe o fornecedor", d: "Selecione ou cadastre o fornecedor e a data da compra." },
      {
        t: "Adicione os itens",
        d: "Escolha os produtos, quantidades e custo unitário de cada um.",
      },
      { t: "Confirme a entrada", d: "Ao salvar, o estoque é somado e o custo é atualizado." },
    ],
  },
  {
    id: "prod-variantes",
    cat: "prod",
    catLabel: "Produtos & Estoque",
    titulo: "Como cadastrar produto com grade (cor/tamanho)",
    resumo: "Controle estoque por variação.",
    min: 2,
    onde: "Menu lateral › Produtos › Novo produto › Variações",
    passos: [
      { t: "Crie o produto", d: "Em Produtos › Novo produto, preencha as informações básicas." },
      {
        t: "Ative variações",
        d: "Na seção Variações, adicione os atributos (ex.: cor e tamanho).",
      },
      {
        t: "Defina estoque por variante",
        d: "Informe o estoque de cada combinação (ex.: Azul P, Azul M).",
      },
      { t: "Salve", d: "Cada variante passa a ter seu próprio saldo e código." },
    ],
  },
  {
    id: "crm-cliente",
    cat: "crm",
    catLabel: "CRM & Clientes",
    titulo: "Como cadastrar um cliente",
    resumo: "Monte sua base para campanhas e fidelidade.",
    min: 2,
    onde: "Menu lateral › CRM › Novo cliente",
    passos: [
      { t: "Abra o CRM", d: 'No menu, clique em CRM e depois em "Novo cliente".' },
      {
        t: "Preencha os dados",
        d: "Nome, telefone (WhatsApp), e-mail e aniversário — úteis para automações.",
      },
      { t: "Salve", d: "O cliente já pode ser selecionado no PDV e entra nas segmentações." },
    ],
  },
  {
    id: "crm-campanha",
    cat: "crm",
    catLabel: "CRM & Clientes",
    titulo: "Como criar uma campanha no WhatsApp",
    resumo: "Dispare mensagens para um segmento de clientes.",
    min: 3,
    onde: "Menu lateral › Campanhas › Nova campanha",
    passos: [
      { t: "Abra Campanhas", d: 'No menu, entre em Campanhas e clique em "Nova campanha".' },
      {
        t: "Escolha o segmento",
        d: "Selecione quem vai receber (ex.: clientes inativos, VIPs, aniversariantes).",
      },
      {
        t: "Escreva a mensagem",
        d: "Monte o texto e, se quiser, use variáveis como o nome do cliente.",
      },
      {
        t: "Envie ou agende",
        d: "Dispare na hora ou programe a data. O envio usa seu número conectado.",
      },
    ],
  },
  {
    id: "whats-lu",
    cat: "whats",
    catLabel: "WhatsApp & Lu Bot",
    titulo: "Como configurar a persona da Lu",
    resumo: "Defina tom, conhecimento e quando ela assume.",
    min: 3,
    onde: "Menu lateral › Lu Bot › Configuração",
    passos: [
      {
        t: "Abra a configuração",
        d: "Em Lu Bot › Configuração, você define como a assistente se comporta.",
      },
      {
        t: "Defina a persona",
        d: "Escolha o tom de voz e escreva instruções sobre sua loja e produtos.",
      },
      {
        t: "Ative",
        d: "Ligue o atendimento automático. Você supervisiona as conversas em Atendimentos e pode assumir a qualquer momento.",
      },
    ],
  },
  {
    id: "fin-pagar",
    cat: "fin",
    catLabel: "Financeiro",
    titulo: "Como lançar uma conta a pagar",
    resumo: "Controle despesas e vencimentos.",
    min: 2,
    onde: "Menu lateral › Financeiro › Carteira",
    passos: [
      { t: "Abra a Carteira", d: 'Em Financeiro › Carteira, clique em "Novo lançamento".' },
      { t: "Preencha", d: "Informe descrição, categoria, valor e data de vencimento." },
      { t: "Salve", d: "A conta entra no fluxo e alimenta o DRE e o dashboard financeiro." },
    ],
  },
  {
    id: "fiscal-ativar",
    cat: "fiscal",
    catLabel: "Fiscal (NFC-e)",
    titulo: "Como ativar a emissão de NFC-e",
    resumo: "Ligue a nota fiscal automática nas vendas.",
    min: 3,
    onde: "Menu lateral › Configurações › Fiscal",
    passos: [
      {
        t: "Abra Configurações › Fiscal",
        d: "No menu, entre em Configurações e depois em Fiscal.",
      },
      {
        t: "Preencha os dados fiscais",
        d: "Informe CNPJ, Inscrição Estadual e o regime tributário da loja.",
      },
      {
        t: "Envie o certificado A1",
        d: "Faça o upload do seu certificado digital (.pfx) e informe a senha.",
      },
      {
        t: "Ative o fiscal",
        d: 'Ligue a chave "Fiscal ativo". A partir daí, cada venda emite NFC-e automaticamente.',
      },
    ],
  },
  {
    id: "fiscal-cert",
    cat: "fiscal",
    catLabel: "Fiscal (NFC-e)",
    titulo: "Como cadastrar o certificado digital A1",
    resumo: "O .pfx é necessário para emitir notas.",
    min: 2,
    onde: "Menu lateral › Configurações › Fiscal › Certificado",
    passos: [
      {
        t: "Tenha o arquivo .pfx",
        d: "O certificado A1 é comprado uma vez por ano em uma certificadora (custo à parte).",
      },
      {
        t: "Faça o upload",
        d: 'Em Configurações › Fiscal, clique em "Enviar certificado" e selecione o arquivo .pfx.',
      },
      {
        t: "Informe a senha",
        d: "Digite a senha do certificado. Ela é guardada de forma segura e usada só na emissão.",
      },
    ],
  },
  {
    id: "rh-ponto",
    cat: "rh",
    catLabel: "RH & Equipe",
    titulo: "Como registrar o ponto dos funcionários",
    resumo: "Bata ponto pelo terminal com CPF e senha.",
    min: 2,
    onde: "Menu lateral › RH › Ponto",
    passos: [
      { t: "Abra o terminal de ponto", d: "Em RH › Ponto, abra o terminal na tela do balcão." },
      {
        t: "Funcionário se identifica",
        d: "Ele digita o CPF e a senha (o CPF é a senha inicial e pode ser trocada).",
      },
      {
        t: "Registre a batida",
        d: "O sistema marca entrada/saída e calcula horas e extras automaticamente.",
      },
    ],
  },
  {
    id: "rh-equipe",
    cat: "config",
    catLabel: "RH & Equipe",
    titulo: "Como convidar sua equipe",
    resumo: "Dê acesso a vendedoras e administradores.",
    min: 2,
    onde: "Menu lateral › Equipe",
    passos: [
      { t: "Abra Equipe", d: 'No menu, clique em Equipe e depois em "Convidar".' },
      {
        t: "Informe o e-mail e o papel",
        d: "Escolha se a pessoa será administradora ou vendedora.",
      },
      {
        t: "Envie o convite",
        d: "Ela recebe um link para criar a senha. Vendedoras aparecem na seleção do PDV.",
      },
    ],
  },
];

function CentralAjudaPage() {
  const [query, setQuery] = useState("");
  const [artigo, setArtigo] = useState<Artigo | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [feedbackSaving, setFeedbackSaving] = useState(false);
  const [feedbackDone, setFeedbackDone] = useState<Record<string, boolean>>({});
  const { tenantId } = useTenant();
  const { user } = useAuth();

  async function registrarFeedback(util: boolean) {
    if (!artigo) return;
    if (!tenantId || !user) {
      toast.error("Faça login para votar.");
      return;
    }
    if (feedbackSaving) return;
    setFeedbackSaving(true);
    const { error } = await supabase.from("artigos_feedback" as any).upsert(
      {
        tenant_id: tenantId,
        artigo_id: artigo.id,
        user_id: user.id,
        util,
      },
      { onConflict: "tenant_id,artigo_id,user_id" },
    );
    setFeedbackSaving(false);
    if (error) {
      toast.error("Não foi possível registrar seu voto.");
      return;
    }
    setFeedbackDone((s) => ({ ...s, [artigo.id]: true }));
    toast.success(util ? "Obrigado pelo feedback!" : "Vamos melhorar este artigo.");
  }

  const CHIPS: { id: string; nome: string; cats: CatId[] | "pp" }[] = [
    { id: "comecar", nome: "Começar", cats: "pp" },
    { id: "vender", nome: "Vender", cats: ["pdv"] },
    { id: "estoque", nome: "Estoque", cats: ["prod"] },
    { id: "clientes", nome: "Clientes", cats: ["crm", "whats"] },
    { id: "dinheiro", nome: "Dinheiro", cats: ["fin", "fiscal"] },
    { id: "equipe", nome: "Equipe", cats: ["rh", "config"] },
  ];
  const [chip, setChip] = useState("comecar");

  const resultados = useMemo(() => {
    if (query.trim()) {
      const q = query.toLowerCase();
      return ARTIGOS.filter(
        (a) =>
          a.titulo.toLowerCase().includes(q) ||
          a.resumo.toLowerCase().includes(q) ||
          a.catLabel.toLowerCase().includes(q),
      );
    }
    const c = CHIPS.find((x) => x.id === chip)!;
    return ARTIGOS.filter((a) =>
      c.cats === "pp" ? a.catLabel === "Primeiros passos" : c.cats.includes(a.cat),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, chip]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Central de ajuda"
        sub="Respostas curtas, com passo a passo e vídeo."
        actions={
          <Link
            to="/app/chamados/novo"
            className="inline-flex h-10 items-center rounded-lg bg-[#1A56DB] px-4 text-sm font-semibold text-white hover:bg-[#1A44B4]"
          >
            Abrir chamado
          </Link>
        }
      />

      <div className="relative">
        <IconSearch
          className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]"
          stroke={2}
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Qual é a sua dúvida?"
          className="h-11 w-full rounded-lg border border-[#D0D5DD] bg-white pl-10 pr-4 text-sm outline-none focus:border-[#1A56DB]"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {CHIPS.map((c) => {
          const on = !query.trim() && chip === c.id;
          return (
            <button
              key={c.id}
              onClick={() => {
                setChip(c.id);
                setQuery("");
              }}
              className={
                "rounded-full border px-4 py-1.5 text-sm font-medium " +
                (on
                  ? "border-[#101828] bg-[#101828] text-white"
                  : "border-[#D0D5DD] bg-white text-[#344054] hover:bg-[#F6F7F9]")
              }
            >
              {c.nome}
            </button>
          );
        })}
      </div>

      <section className="rounded-xl border border-[#E4E7EC] bg-white p-5">
        <h3 className="mb-2 text-[15px] font-semibold text-[#101828]">
          {query.trim() ? `Resultados para "${query.trim()}"` : "Mais lidos"}
        </h3>
        {resultados.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#667085]">
            Nada encontrado. Tente outra palavra ou abra um chamado abaixo.
          </p>
        ) : (
          resultados.map((a) => (
            <button
              key={a.id}
              onClick={() => setArtigo(a)}
              className="flex w-full items-center justify-between gap-3 border-t border-[#EAECF0] py-3.5 text-left first:border-0 hover:bg-[#FAFAFB]"
            >
              <span className="min-w-0 truncate text-sm font-medium text-[#101828]">
                {a.titulo}
              </span>
              <span className="shrink-0 text-xs text-[#667085]">{a.min} min</span>
            </button>
          ))
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#EEF3FF] px-4 py-3 text-[13px] text-[#1A44B4]">
        <span>
          Não achou?{" "}
          <Link to="/app/chamados/novo" className="font-semibold underline">
            Abra um chamado
          </Link>{" "}
          e respondemos pelo WhatsApp.
        </span>
        <button
          onClick={() => setChatOpen(true)}
          className="inline-flex items-center gap-1.5 font-semibold hover:underline"
        >
          <IconMessageCircle className="h-4 w-4" stroke={1.8} /> Falar no chat
        </button>
      </div>

      {/* Painel do artigo */}
      <Sheet open={!!artigo} onOpenChange={(o) => !o && setArtigo(null)}>
        <SheetContent side="right" className="w-full sm:max-w-[560px] p-0 flex flex-col gap-0">
          {artigo && (
            <>
              <div className="px-6 pt-6 pb-4 border-b border-[#E7E7EC]">
                <div className="text-xs text-[#7B7B8A] mb-2">{artigo.catLabel}</div>
                <h2 className="text-xl font-semibold leading-tight text-[#1A1A2E]">
                  {artigo.titulo}
                </h2>
                <div className="flex items-center gap-1.5 text-[13px] text-[#7B7B8A] mt-2">
                  <IconClock className="w-3.5 h-3.5" stroke={2} /> {artigo.min} min de leitura
                </div>
              </div>

              <div className="px-6 py-5 overflow-y-auto flex-1">
                <div className="flex items-start gap-2 rounded-[10px] bg-[#EEF3FF] text-[#1A44B4] text-[13px] px-3.5 py-3">
                  <IconMapPin className="w-4 h-4 shrink-0 mt-0.5" stroke={1.8} />
                  <div>
                    <span className="font-semibold">Onde encontrar:</span> {artigo.onde}
                  </div>
                </div>

                <div className="mt-5">
                  {artigo.passos.map((p, i) => (
                    <div key={i} className="flex gap-3.5 pb-5 relative">
                      {i < artigo.passos.length - 1 && (
                        <span className="absolute left-[13px] top-7 bottom-0 w-[1.5px] bg-[#E7E7EC]" />
                      )}
                      <span className="w-7 h-7 rounded-full bg-[#1A56DB] text-white text-[13px] font-semibold flex items-center justify-center shrink-0 z-[1]">
                        {i + 1}
                      </span>
                      <div>
                        <h5 className="text-sm font-semibold text-[#1A1A2E] mb-1">{p.t}</h5>
                        <p className="text-[13px] leading-relaxed text-[#55555F]">{p.d}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-[#E7E7EC] px-6 py-4 flex items-center justify-between gap-3 bg-[#FBFBFD]">
                <span className="text-[13px] text-[#7B7B8A]">
                  {feedbackDone[artigo.id]
                    ? "Obrigado! Seu voto foi registrado."
                    : "Este artigo foi útil?"}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => registrarFeedback(true)}
                    disabled={feedbackSaving || feedbackDone[artigo.id]}
                    className="h-[34px] px-3.5 rounded-[9px] border border-[#E7E7EC] bg-white text-[13px] font-medium inline-flex items-center gap-1.5 hover:border-[#1A56DB] hover:text-[#1A56DB] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <IconThumbUp className="w-[15px] h-[15px]" stroke={1.8} /> Sim
                  </button>
                  <button
                    onClick={() => registrarFeedback(false)}
                    disabled={feedbackSaving || feedbackDone[artigo.id]}
                    className="h-[34px] px-3.5 rounded-[9px] border border-[#E7E7EC] bg-white text-[13px] font-medium inline-flex items-center gap-1.5 hover:border-[#1A56DB] hover:text-[#1A56DB] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <IconThumbDown className="w-[15px] h-[15px]" stroke={1.8} /> Não
                  </button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Painel do chat de suporte */}
      <Sheet open={chatOpen} onOpenChange={setChatOpen}>
        <SheetContent side="right" className="w-full sm:max-w-[520px] p-0">
          <div className="h-full p-4">
            <SupportChat role="user" />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

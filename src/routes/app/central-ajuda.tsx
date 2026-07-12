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
  IconArrowLeft,
  IconChevronRight,
  IconClock,
  IconMapPin,
  IconThumbUp,
  IconThumbDown,
  IconMessageCircle,
  IconTicket,
  IconRocket,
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
const catIcon = (id: CatId) => CATS.find((c) => c.id === id)?.Icon ?? IconBox;
const catNome = (id: CatId) => CATS.find((c) => c.id === id)?.nome ?? "";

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

const POPULARES = ["pdv-venda", "fiscal-ativar", "prod-etiqueta", "crm-campanha"];
const PRIMEIROS = ["pp-loja", "pp-produto", "pdv-venda", "pp-whats"];

function CentralAjudaPage() {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<CatId | null>(null);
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

  const emLista = query.trim().length > 0 || cat !== null;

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
    if (cat) return ARTIGOS.filter((a) => a.cat === cat);
    return [];
  }, [query, cat]);

  const abrir = (id: string) => {
    const a = ARTIGOS.find((x) => x.id === id);
    if (a) setArtigo(a);
  };
  const voltar = () => {
    setQuery("");
    setCat(null);
  };

  return (
    <div className="max-w-[1080px] mx-auto space-y-5 animate-in fade-in duration-300">
      {/* Cabeçalho */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#1A1A2E]">Central de Ajuda</h1>
        <p className="text-sm text-[#7B7B8A] mt-1">
          Aprenda a usar o Vendy360 e descubra onde fazer cada coisa — sem precisar abrir chamado.
        </p>
      </div>

      {/* Hero de busca */}
      <div
        className="rounded-[14px] border border-[#E3E0FB] p-7"
        style={{ background: "linear-gradient(135deg,#F3F1FF 0%,#EEEDFE 100%)" }}
      >
        <div className="text-[17px] font-semibold text-[#3C3489] mb-3.5">
          Como podemos ajudar você hoje?
        </div>
        <div className="relative max-w-[560px]">
          <IconSearch
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#7B7B8A]"
            stroke={2}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar: emitir nota, abrir caixa, criar campanha..."
            className="w-full h-[50px] rounded-xl border border-[#E7E7EC] bg-white pl-[46px] pr-4 text-[15px] outline-none focus:border-[#4F3EF5]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap mt-3.5">
          <span className="text-xs text-[#7B7B8A] mr-0.5">Populares:</span>
          {POPULARES.map((id) => {
            const a = ARTIGOS.find((x) => x.id === id)!;
            return (
              <button
                key={id}
                onClick={() => abrir(id)}
                className="rounded-full border border-[#E3E0FB] bg-white text-[#3C3489] text-xs font-medium px-3 py-1.5 hover:bg-[#EEEDFE] transition-colors"
              >
                {a.titulo.replace(/^Como /, "").replace(/^Configure /, "Configurar ")}
              </button>
            );
          })}
        </div>
      </div>

      {!emLista ? (
        <>
          {/* Primeiros passos */}
          <section>
            <SecTitle
              icon={<IconRocket className="w-[15px] h-[15px]" stroke={2} />}
              texto="Primeiros passos"
            />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
              {PRIMEIROS.map((id, i) => {
                const a = ARTIGOS.find((x) => x.id === id)!;
                return (
                  <button
                    key={id}
                    onClick={() => abrir(id)}
                    className="text-left bg-white border border-[#E7E7EC] rounded-[14px] p-[18px] hover:border-[#CFC9FA] hover:bg-[#FCFBFF] transition-colors flex flex-col gap-2.5"
                  >
                    <span className="w-[26px] h-[26px] rounded-lg bg-[#EEEDFE] text-[#4F3EF5] font-semibold text-[13px] flex items-center justify-center">
                      {i + 1}
                    </span>
                    <span className="text-sm font-semibold leading-tight text-[#1A1A2E]">
                      {
                        [
                          "Configure sua loja",
                          "Cadastre um produto",
                          "Faça sua 1ª venda",
                          "Conecte o WhatsApp",
                        ][i]
                      }
                    </span>
                    <span className="text-xs text-[#7B7B8A] leading-snug">{a.resumo}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Categorias */}
          <section>
            <SecTitle
              icon={<IconBox className="w-[15px] h-[15px]" stroke={2} />}
              texto="Navegue por tema"
            />
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
              {CATS.map((c) => {
                const n = ARTIGOS.filter((a) => a.cat === c.id).length;
                const Icon = c.Icon;
                return (
                  <button
                    key={c.id}
                    onClick={() => {
                      setCat(c.id);
                      setQuery("");
                    }}
                    className="text-left bg-white border border-[#E7E7EC] rounded-[14px] p-[18px] hover:border-[#CFC9FA] hover:bg-[#FCFBFF] transition-colors flex items-center gap-3.5"
                  >
                    <span className="w-[42px] h-[42px] rounded-[11px] bg-[#EEEDFE] text-[#4F3EF5] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" stroke={1.8} />
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-[#1A1A2E]">{c.nome}</span>
                      <span className="block text-xs text-[#7B7B8A] mt-0.5">
                        {n} artigo{n !== 1 ? "s" : ""}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        /* Lista (busca ou categoria) */
        <section>
          <div className="flex items-center gap-3 mb-3.5 px-0.5">
            <button
              onClick={voltar}
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#3C3489] px-2.5 py-1.5 rounded-lg hover:bg-[#EEEDFE]"
            >
              <IconArrowLeft className="w-[15px] h-[15px]" stroke={2} /> Voltar
            </button>
            <h3 className="text-base font-semibold text-[#1A1A2E]">
              {query.trim() ? `Resultados para "${query.trim()}"` : catNome(cat!)}
            </h3>
            <span className="text-[13px] text-[#7B7B8A]">
              {resultados.length} artigo{resultados.length !== 1 ? "s" : ""}
            </span>
          </div>

          <div className="bg-white border border-[#E7E7EC] rounded-[14px] overflow-hidden">
            {resultados.length === 0 ? (
              <div className="py-11 text-center text-sm text-[#7B7B8A]">
                Nada encontrado. Tente outra palavra ou fale com o suporte abaixo.
              </div>
            ) : (
              resultados.map((a) => {
                const Icon = catIcon(a.cat);
                return (
                  <button
                    key={a.id}
                    onClick={() => setArtigo(a)}
                    className="w-full text-left flex items-center gap-3.5 px-5 py-4 border-b border-[#E7E7EC] last:border-0 hover:bg-[#FAFAFD] transition-colors"
                  >
                    <span className="w-[34px] h-[34px] rounded-[9px] bg-[#EEEDFE] text-[#4F3EF5] flex items-center justify-center shrink-0">
                      <Icon className="w-[18px] h-[18px]" stroke={1.8} />
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-medium text-[#1A1A2E] truncate">
                        {a.titulo}
                      </span>
                      <span className="block text-xs text-[#7B7B8A] truncate mt-0.5">
                        {a.resumo}
                      </span>
                    </span>
                    <span className="text-[11px] text-[#7B7B8A] flex items-center gap-1 shrink-0">
                      <IconClock className="w-3.5 h-3.5" stroke={2} /> {a.min} min
                    </span>
                    <IconChevronRight className="w-4 h-4 text-[#C4C4CE] shrink-0" stroke={2} />
                  </button>
                );
              })
            )}
          </div>
        </section>
      )}

      {/* Rodapé de suporte */}
      <div
        className="rounded-[14px] border border-[#E7E5FB] p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        style={{ background: "linear-gradient(135deg,#FBFBFF,#F5F4FF)" }}
      >
        <div>
          <h4 className="text-[15px] font-semibold text-[#1A1A2E]">
            Não encontrou o que precisava?
          </h4>
          <p className="text-[13px] text-[#7B7B8A] mt-0.5">
            Converse com nosso time no chat ou abra um chamado formal com anexos.
          </p>
        </div>
        <div className="flex gap-2.5 shrink-0">
          <button
            onClick={() => setChatOpen(true)}
            className="inline-flex items-center gap-2 h-[42px] px-4 rounded-[10px] border border-[#E7E7EC] bg-white text-sm font-semibold text-[#1A1A2E] hover:bg-[#F6F6F9]"
          >
            <IconMessageCircle className="w-4 h-4" stroke={1.8} /> Falar no chat
          </button>
          <Link
            to="/app/chamados/novo"
            className="inline-flex items-center gap-2 h-[42px] px-4 rounded-[10px] bg-[#4F3EF5] hover:bg-[#4335d6] text-sm font-semibold text-white"
          >
            <IconTicket className="w-4 h-4" stroke={1.8} /> Abrir chamado
          </Link>
        </div>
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
                <div className="flex items-start gap-2 rounded-[10px] bg-[#EEEDFE] text-[#3C3489] text-[13px] px-3.5 py-3">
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
                      <span className="w-7 h-7 rounded-full bg-[#4F3EF5] text-white text-[13px] font-semibold flex items-center justify-center shrink-0 z-[1]">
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
                    className="h-[34px] px-3.5 rounded-[9px] border border-[#E7E7EC] bg-white text-[13px] font-medium inline-flex items-center gap-1.5 hover:border-[#4F3EF5] hover:text-[#4F3EF5] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <IconThumbUp className="w-[15px] h-[15px]" stroke={1.8} /> Sim
                  </button>
                  <button
                    onClick={() => registrarFeedback(false)}
                    disabled={feedbackSaving || feedbackDone[artigo.id]}
                    className="h-[34px] px-3.5 rounded-[9px] border border-[#E7E7EC] bg-white text-[13px] font-medium inline-flex items-center gap-1.5 hover:border-[#4F3EF5] hover:text-[#4F3EF5] disabled:opacity-50 disabled:cursor-not-allowed"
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

function SecTitle({ icon, texto }: { icon: React.ReactNode; texto: string }) {
  return (
    <div className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-[#7B7B8A] mb-3 px-0.5">
      {icon}
      {texto}
    </div>
  );
}

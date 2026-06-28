/**
 * VENDY360-DOC — Termos de Uso
 * Arquivo: src/routes/termos.tsx
 *
 * Página pública com termos de uso do Vendy360.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/termos")({
  component: Termos,
  head: () => ({
    meta: [
      { title: "Termos de Uso — Vendy360" },
      {
        name: "description",
        content: "Termos de Uso do Vendy360. Condições para uso da plataforma de gestão para lojas.",
      },
      { name: "robots", content: "index,follow" },
    ],
    links: [{ rel: "canonical", href: "https://vendy360.com.br/termos" }],
  }),
});

function Termos() {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-slate-100 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <IconLink to="/"><Logo /></IconLink>
          <IconLink to="/" className="text-sm font-semibold text-slate-600 hover:text-slate-900">← Voltar</IconLink>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-12 prose prose-slate">
        <h1 className="text-4xl font-semibold text-slate-900 mb-2">Termos de Uso</h1>
        <p className="text-sm text-slate-500 mb-8">Última atualização: 21 de junho de 2026</p>

        <h2>1. Aceitação</h2>
        <p>Ao criar conta no Vendy360 você aceita estes Termos e nossa <IconLink to="/privacidade">Política de Privacidade</IconLink>.</p>

        <h2>2. Serviço</h2>
        <p>O Vendy360 é uma plataforma SaaS de gestão para lojas (PDV, estoque, CRM, financeiro, RH, fiscal, IA).</p>

        <h2>3. Período de teste</h2>
        <p>Oferecemos <strong>7 dias grátis</strong> sem cartão de crédito. Ao final do período, é necessário assinar um plano para manter o acesso. Avisaremos por WhatsApp e e-mail com 3 e 1 dia(s) de antecedência, conforme exigência do Código de Defesa do Consumidor (boa-fé objetiva, Art. 4º).</p>

        <h2>4. Planos e pagamento</h2>
        <ul>
          <li>Cobrança mensal ou anual recorrente</li>
          <li>Cancelamento a qualquer momento, sem multa</li>
          <li>Acesso mantido até o fim do período pago</li>
        </ul>

        <h2>5. Suas responsabilidades</h2>
        <ul>
          <li>Manter seus dados de acesso seguros</li>
          <li>Inserir dados verdadeiros e lícitos</li>
          <li>Cumprir obrigações fiscais da sua loja</li>
          <li>Obter consentimento dos seus clientes para tratamento de dados pessoais</li>
        </ul>

        <h2>6. Nossa responsabilidade</h2>
        <ul>
          <li>Disponibilidade do serviço (SLA 99,5%)</li>
          <li>Backup diário automático</li>
          <li>Suporte por chat e WhatsApp em horário comercial</li>
          <li>Proteção dos dados conforme LGPD</li>
        </ul>

        <h2>7. Limitações</h2>
        <p>O Vendy360 não se responsabiliza por: (a) uso indevido pelo lojista, (b) decisões baseadas em sugestões da IA Lu sem revisão humana, (c) falhas de internet do usuário, (d) ações de terceiros (gateways de pagamento, WhatsApp).</p>

        <h2>8. Propriedade intelectual</h2>
        <p>O código, marca e design do Vendy360 são de nossa propriedade. Os dados inseridos por você permanecem seus.</p>

        <h2>9. Cancelamento</h2>
        <p>Você pode cancelar em <strong>Configurações → Cancelamento</strong>. Seus dados ficam disponíveis para exportação por 30 dias após o cancelamento.</p>

        <h2>10. Alterações</h2>
        <p>Podemos atualizar estes Termos. Mudanças significativas serão comunicadas com 30 dias de antecedência.</p>

        <h2>11. Lei aplicável e foro</h2>
        <p>Aplica-se a legislação brasileira. Foro: comarca de domicílio do consumidor (CDC).</p>

        <h2>12. Contato</h2>
        <p>E-mail: <a href="mailto:contato@vendy360.com.br">contato@vendy360.com.br</a></p>
      </main>
    </div>
  );
}

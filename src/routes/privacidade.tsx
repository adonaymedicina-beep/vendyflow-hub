/**
 * VENDY360-DOC — Política de Privacidade (LGPD)
 * Arquivo: src/routes/privacidade.tsx
 *
 * Página pública com política de privacidade conforme LGPD.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/privacidade")({
  component: Privacidade,
  head: () => ({
    meta: [
      { title: "Política de Privacidade — Vendy360" },
      {
        name: "description",
        content:
          "Política de Privacidade do Vendy360. Saiba como tratamos seus dados pessoais conforme a LGPD (Lei 13.709/2018).",
      },
      { name: "robots", content: "index,follow" },
    ],
    links: [{ rel: "canonical", href: "https://vendy360.com.br/privacidade" }],
  }),
});

function Privacidade() {
  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-slate-100 px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <IconLink to="/"><Logo /></IconLink>
          <IconLink to="/" className="text-sm font-semibold text-slate-600 hover:text-slate-900">← Voltar</IconLink>
        </div>
      </header>
      <main className="max-w-3xl mx-auto px-6 py-12 prose prose-slate">
        <h1 className="text-4xl font-semibold text-slate-900 mb-2">Política de Privacidade</h1>
        <p className="text-sm text-slate-500 mb-8">Última atualização: 21 de junho de 2026</p>

        <p>O Vendy360 ("nós", "Vendy360" ou "Plataforma") respeita sua privacidade e está comprometido com a proteção dos seus dados pessoais, em conformidade com a <strong>Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD)</strong>.</p>

        <h2>1. Controlador de Dados</h2>
        <p>O Vendy360 atua como <strong>operador</strong> dos dados que os lojistas (controladores) inserem na plataforma, e como <strong>controlador</strong> dos dados de cadastro e uso do próprio lojista.</p>

        <h2>2. Dados que coletamos</h2>
        <ul>
          <li><strong>Cadastro:</strong> nome, e-mail, telefone, CNPJ, dados da loja.</li>
          <li><strong>Operacionais:</strong> vendas, clientes, produtos, financeiro inseridos por você.</li>
          <li><strong>Técnicos:</strong> IP, navegador, logs de acesso, cookies essenciais.</li>
        </ul>

        <h2>3. Finalidades do tratamento</h2>
        <ul>
          <li>Prestação dos serviços contratados (PDV, estoque, CRM, etc.)</li>
          <li>Cobrança e gestão da assinatura</li>
          <li>Suporte e comunicação</li>
          <li>Cumprimento de obrigações legais e fiscais</li>
          <li>Melhoria contínua da plataforma (dados anonimizados)</li>
        </ul>

        <h2>4. Base legal (Art. 7º LGPD)</h2>
        <ul>
          <li>Execução de contrato (assinatura)</li>
          <li>Cumprimento de obrigação legal</li>
          <li>Legítimo interesse (segurança e prevenção a fraudes)</li>
          <li>Consentimento (marketing e cookies não essenciais)</li>
        </ul>

        <h2>5. Compartilhamento</h2>
        <p>Compartilhamos dados apenas com operadores essenciais à prestação do serviço:</p>
        <ul>
          <li><strong>Lovable Cloud / Supabase</strong> — infraestrutura de banco de dados</li>
          <li><strong>Asaas / Stripe</strong> — processamento de pagamentos</li>
          <li><strong>Z-API</strong> — envio de mensagens WhatsApp</li>
          <li><strong>Google (OAuth)</strong> — autenticação opcional</li>
          <li><strong>Lovable AI Gateway</strong> — assistente Lu (mensagens podem ser processadas por modelos de IA)</li>
        </ul>

        <h2>6. Seus direitos (Art. 18 LGPD)</h2>
        <p>Você pode, a qualquer momento:</p>
        <ul>
          <li>Confirmar a existência de tratamento</li>
          <li>Acessar e exportar seus dados</li>
          <li>Corrigir dados incompletos ou desatualizados</li>
          <li>Solicitar anonimização ou exclusão</li>
          <li>Revogar consentimento</li>
          <li>Solicitar portabilidade</li>
        </ul>
        <p>Exerça seus direitos em <strong>Configurações → LGPD</strong> dentro do app, ou pelo e-mail <a href="mailto:dpo@vendy360.com.br">dpo@vendy360.com.br</a>.</p>

        <h2>7. Retenção e exclusão</h2>
        <p>Dados ativos são mantidos enquanto sua conta estiver ativa. Após cancelamento, mantemos por <strong>30 dias</strong> para eventual reativação e <strong>5 anos</strong> os dados fiscais (obrigação legal). Após esse prazo, todos os dados são excluídos definitivamente.</p>

        <h2>8. Segurança</h2>
        <p>Adotamos medidas técnicas e organizacionais: criptografia TLS, RLS (Row Level Security), backups diários, MFA para administradores, logs de auditoria.</p>

        <h2>9. Cookies</h2>
        <p>Usamos apenas cookies essenciais (sessão e autenticação). Não usamos cookies de rastreamento publicitário sem consentimento.</p>

        <h2>10. Encarregado (DPO)</h2>
        <p>E-mail: <a href="mailto:dpo@vendy360.com.br">dpo@vendy360.com.br</a></p>

        <h2>11. Alterações</h2>
        <p>Esta política pode ser atualizada. Avisaremos por e-mail quando houver mudanças significativas.</p>

        <p className="mt-10 text-sm text-slate-500">Ao usar o Vendy360, você concorda com esta Política de Privacidade.</p>
      </main>
    </div>
  );
}

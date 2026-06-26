/**
 * VENDY360-DOC — Banner Modo Teste de Pagamento
 * Arquivo: src/components/PaymentTestModeBanner.tsx
 *
 * Indica visualmente quando a gateway está em modo sandbox.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

const clientToken = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN as string | undefined;

export function PaymentTestModeBanner() {
  if (!clientToken) {
    return (
      <div className="w-full bg-red-100 border-b border-red-300 px-4 py-2 text-center text-sm text-red-800">
        Checkout em produção ainda não está configurado.
      </div>
    );
  }
  if (clientToken.startsWith('pk_test_')) {
    return (
      <div className="w-full bg-orange-100 border-b border-orange-300 px-4 py-2 text-center text-xs font-semibold text-orange-800">
        🧪 Ambiente de teste — use o cartão 4242 4242 4242 4242 para simular um pagamento.
      </div>
    );
  }
  return null;
}

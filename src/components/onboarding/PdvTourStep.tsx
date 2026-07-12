/**
 * VENDY360-DOC — Etapa do Onboarding — PdvTourStep
 * Arquivo: src/components/onboarding/PdvTourStep.tsx
 *
 * Passo do wizard de onboarding pós-cadastro.
 *
 * Convenções:
 *  - Funções/handlers principais têm comentário acima descrevendo seu papel.
 *  - Chamadas supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Itens "SEM FUNÇÃO" indicam UI sem comportamento implementado ainda.
 */

import {
  Search,
  Plus,
  Minus,
  QrCode,
  CreditCard,
  Check,
  Printer,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useOnboardingDraft } from "@/lib/onboarding-progress";

interface Props {
  tenantId: string;
  onComplete: () => void;
}

const STEPS = [
  {
    n: 1,
    title: "Busque e adicione produtos",
    desc: "Digite o nome ou código do produto e ele entra no carrinho.",
  },
  {
    n: 2,
    title: "Ajuste o carrinho",
    desc: "Aumente quantidades, aplique descontos e confira o total.",
  },
  {
    n: 3,
    title: "Escolha o pagamento",
    desc: "Selecione PIX, cartão ou outras formas e informe o valor.",
  },
  {
    n: 4,
    title: "Finalize e envie o comprovante",
    desc: "Imprima ou envie pelo WhatsApp direto para o cliente.",
  },
];

export function PdvTourStep({ tenantId, onComplete }: Props) {
  const [tour, setTour, clearDraft] = useOnboardingDraft(tenantId, "pdv_tour", { sub: 1 });
  const sub = Math.min(4, Math.max(1, Number(tour.sub) || 1));
  const setSub = (next: number | ((current: number) => number)) => {
    setTour((current) => {
      const currentSub = Math.min(4, Math.max(1, Number(current.sub) || 1));
      const value = typeof next === "function" ? next(currentSub) : next;
      return { sub: Math.min(4, Math.max(1, value)) };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-center gap-2">
        {STEPS.map((s) => (
          <div
            key={s.n}
            className={cn(
              "h-2 rounded-full transition-all",
              sub === s.n ? "w-8 bg-blue-600" : sub > s.n ? "w-2 bg-green-500" : "w-2 bg-slate-200",
            )}
          />
        ))}
      </div>
      <div className="text-center text-xs font-bold text-slate-500">Passo {sub} de 4</div>

      <div className="bg-slate-50 rounded-2xl p-6 min-h-[260px] pointer-events-none select-none">
        {sub === 1 && (
          <div className="space-y-3">
            <div className="bg-white rounded-xl px-4 h-11 flex items-center gap-2 border">
              <Search className="w-4 h-4 text-slate-400" />
              <span className="text-sm text-slate-400">Buscar produto...</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {["Vestido Floral", "Blusa Linho", "Calça Jeans", "Saia Midi"].map((p, i) => (
                <div
                  key={p}
                  className={cn(
                    "bg-white rounded-xl p-3 border",
                    i === 0 && "border-blue-600 animate-pulse",
                  )}
                >
                  <div className="font-bold text-xs">{p}</div>
                  <div className="text-xs text-blue-600 font-bold">R$ 1{i + 2}9,90</div>
                </div>
              ))}
            </div>
          </div>
        )}
        {sub === 2 && (
          <div className="space-y-2">
            {["Vestido Floral", "Blusa Linho"].map((p, i) => (
              <div
                key={p}
                className="bg-white rounded-xl p-3 border flex items-center justify-between"
              >
                <div className="font-bold text-sm">{p}</div>
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
                    <Minus className="w-3 h-3" />
                  </div>
                  <span className="text-sm font-bold">{i + 1}</span>
                  <div className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
                    <Plus className="w-3 h-3" />
                  </div>
                </div>
              </div>
            ))}
            <div className="bg-white rounded-xl p-3 border space-y-1 text-sm">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>R$ 269,80</span>
              </div>
              <div className="flex justify-between text-green-600">
                <span>Desconto</span>
                <span>-R$ 20,00</span>
              </div>
              <div className="flex justify-between font-black text-blue-600 text-base">
                <span>Total</span>
                <span>R$ 249,80</span>
              </div>
            </div>
          </div>
        )}
        {sub === 3 && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {[
                { i: QrCode, l: "PIX", active: true },
                { i: CreditCard, l: "Crédito", active: false },
                { i: CreditCard, l: "Débito", active: false },
                { i: QrCode, l: "Dinheiro", active: false },
              ].map(({ i: Ic, l, active }) => (
                <div
                  key={l}
                  className={cn(
                    "bg-white rounded-xl p-4 border flex flex-col items-center gap-1",
                    active && "border-blue-600 bg-blue-50",
                  )}
                >
                  <Ic className={cn("w-5 h-5", active ? "text-blue-600" : "text-slate-400")} />
                  <span className="text-xs font-bold">{l}</span>
                </div>
              ))}
            </div>
            <div className="bg-white rounded-xl p-3 border">
              <div className="text-xs text-slate-500">Valor</div>
              <div className="text-lg font-black text-blue-600">R$ 249,80</div>
            </div>
          </div>
        )}
        {sub === 4 && (
          <div className="space-y-3">
            <div className="bg-green-500 text-white rounded-xl p-6 text-center animate-pulse">
              <Check className="w-10 h-10 mx-auto mb-2" />
              <div className="font-black">Venda finalizada!</div>
              <div className="text-sm opacity-80">Venda #00123</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-white rounded-xl p-3 border flex items-center justify-center gap-2 text-sm font-bold">
                <Printer className="w-4 h-4" /> Imprimir
              </div>
              <div className="bg-white rounded-xl p-3 border flex items-center justify-center gap-2 text-sm font-bold text-green-600">
                <MessageCircle className="w-4 h-4" /> WhatsApp
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="text-center">
        <div className="font-black text-lg">{STEPS[sub - 1].title}</div>
        <div className="text-sm text-slate-500 mt-1">{STEPS[sub - 1].desc}</div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <Button variant="outline" disabled={sub === 1} onClick={() => setSub((s) => s - 1)}>
          ← Anterior
        </Button>
        {sub < 4 ? (
          <Button onClick={() => setSub((s) => s + 1)} className="bg-blue-600 text-white">
            Próximo →
          </Button>
        ) : (
          <Button
            onClick={() => {
              clearDraft();
              onComplete();
            }}
            className="bg-green-600 text-white"
          >
            Concluir tour ✓
          </Button>
        )}
      </div>
    </div>
  );
}

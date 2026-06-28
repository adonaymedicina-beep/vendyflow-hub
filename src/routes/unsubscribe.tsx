/**
 * VENDY360-DOC — Cancelar inscrição em emails
 * Arquivo: src/routes/unsubscribe.tsx
 *
 * Permite ao destinatário descadastrar-se de comunicações por email.
 *
 * Convenções deste arquivo:
 *  - Cada função handler/hook abaixo possui comentário explicando seu papel.
 *  - Chamadas a supabase.* representam acesso ao backend (Lovable Cloud).
 *  - Botões/ícones sem ação implementada são marcados com "SEM FUNÇÃO".
 */

import * as React from 'react'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/unsubscribe')({
  component: UnsubscribePage,
})

type State =
  | { kind: 'loading' }
  | { kind: 'ready' }
  | { kind: 'already' }
  | { kind: 'invalid' }
  | { kind: 'submitting' }
  | { kind: 'success' }
  | { kind: 'error'; message: string }

function UnsubscribePage() {
  const [state, setState] = React.useState<State>({ kind: 'loading' })
  const [token, setToken] = React.useState<string | null>(null)

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const t = params.get('token')
    if (!t) {
      setState({ kind: 'invalid' })
      return
    }
    setToken(t)
    fetch(`/email/unsubscribe?token=${encodeURIComponent(t)}`)
      .then(async (r) => {
        const data = await r.json().catch(() => ({}))
        if (!r.ok) return setState({ kind: 'invalid' })
        if (data.valid === true) return setState({ kind: 'ready' })
        if (data.reason === 'already_unsubscribed') return setState({ kind: 'already' })
        setState({ kind: 'invalid' })
      })
      .catch(() => setState({ kind: 'invalid' }))
  }, [])

  const confirm = async () => {
    if (!token) return
    setState({ kind: 'submitting' })
    try {
      const r = await fetch('/email/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      const data = await r.json().catch(() => ({}))
      if (!r.ok) return setState({ kind: 'error', message: data.error || 'Erro ao processar.' })
      if (data.success) return setState({ kind: 'success' })
      if (data.reason === 'already_unsubscribed') return setState({ kind: 'already' })
      setState({ kind: 'error', message: 'Não foi possível processar.' })
    } catch {
      setState({ kind: 'error', message: 'Erro de conexão. Tente novamente.' })
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-blue-50 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 text-center">
        <div className="text-2xl font-extrabold text-slate-900 mb-1">
          Vendy<span className="text-blue-600">360</span>
        </div>
        <div className="h-1 w-12 bg-blue-600 mx-auto rounded-full mb-6" />

        {state.kind === 'loading' && (
          <p className="text-slate-600">Validando seu link…</p>
        )}

        {state.kind === 'ready' && (
          <>
            <h1 className="text-xl font-semibold text-slate-900 mb-3">Cancelar inscrição</h1>
            <p className="text-slate-600 text-sm mb-6">
              Tem certeza que deseja parar de receber e-mails do Vendy360 neste endereço?
            </p>
            <button
              onClick={confirm}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition"
            >
              Confirmar cancelamento
            </button>
          </>
        )}

        {state.kind === 'submitting' && (
          <p className="text-slate-600">Processando…</p>
        )}

        {state.kind === 'success' && (
          <>
            <div className="text-4xl mb-3">✅</div>
            <h1 className="text-xl font-semibold text-slate-900 mb-2">Inscrição cancelada</h1>
            <p className="text-slate-600 text-sm">
              Você não receberá mais e-mails de marketing do Vendy360 neste endereço.
            </p>
          </>
        )}

        {state.kind === 'already' && (
          <>
            <div className="text-4xl mb-3">ℹ️</div>
            <h1 className="text-xl font-semibold text-slate-900 mb-2">Já cancelado</h1>
            <p className="text-slate-600 text-sm">
              Este e-mail já tinha cancelado a inscrição anteriormente.
            </p>
          </>
        )}

        {state.kind === 'invalid' && (
          <>
            <div className="text-4xl mb-3">⚠️</div>
            <h1 className="text-xl font-semibold text-slate-900 mb-2">Link inválido</h1>
            <p className="text-slate-600 text-sm">
              Este link de cancelamento é inválido ou expirou.
            </p>
          </>
        )}

        {state.kind === 'error' && (
          <>
            <div className="text-4xl mb-3">❌</div>
            <h1 className="text-xl font-semibold text-slate-900 mb-2">Algo deu errado</h1>
            <p className="text-slate-600 text-sm">{state.message}</p>
          </>
        )}

        <div className="mt-8 text-xs text-slate-400">
          © 2026 Vendy360 · São Luís, Maranhão — Brasil
        </div>
      </div>
    </div>
  )
}

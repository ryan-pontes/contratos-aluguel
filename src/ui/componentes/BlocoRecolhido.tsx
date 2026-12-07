/**
 * Bloco recolhido (UX §4 passo 3 "Outras condições deste contrato", §6 "Testemunhas") — fechado
 * por padrão, mostra um resumo de uma linha; abre revelando os campos. UX §13 Acessibilidade:
 * "blocos recolhidos mostram ícone + palavra ('Mostrar outras condições' / 'Ocultar'), nunca só
 * uma seta mudando de cor" — por isso o botão sempre traz o texto inteiro, nunca só o ícone.
 */
import type { ReactNode } from 'react'
import { IconeSeta } from './icones'

export interface BlocoRecolhidoProps {
  aberto: boolean
  aoAlternar: () => void
  /** Texto do botão quando fechado, ex.: "Mostrar outras condições". */
  rotuloMostrar: string
  /** Resumo de uma linha mostrado junto ao botão, só quando fechado (UX §4: "12 meses, multa de
   * 10% por atraso..."). */
  resumo?: string
  children: ReactNode
}

export default function BlocoRecolhido({
  aberto,
  aoAlternar,
  rotuloMostrar,
  resumo,
  children,
}: BlocoRecolhidoProps) {
  return (
    <div className="border-border bg-surface rounded-lg border px-[16px] py-4 sm:p-6">
      <button
        type="button"
        onClick={aoAlternar}
        aria-expanded={aberto}
        className="text-md focus-visible:ring-accent-hover focus-visible:ring-offset-bg flex min-h-12 items-center gap-2 rounded-sm text-left font-semibold focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        <IconeSeta className={`size-4 ${aberto ? 'rotate-90' : '-rotate-90'}`} />
        {aberto ? 'Ocultar' : rotuloMostrar}
      </button>
      {!aberto && resumo && <p className="text-text-muted mt-1 text-sm">{resumo}</p>}
      {aberto && <div className="mt-4 flex flex-col gap-4">{children}</div>}
    </div>
  )
}

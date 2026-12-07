/**
 * Botão base (DESIGN.md §Componentes base — "Botão primário"/"Botão secundário"; task da
 * story 05, ponto 4, junta as duas variantes + "perigo" num só componente com `variante`).
 * Altura mínima 56px (acima do alvo de toque mínimo de 48px, UX §13), foco nunca removido.
 */
import type { ButtonHTMLAttributes, Ref } from 'react'
import { IconeCarregando } from './icones'

export type BotaoVariante = 'primario' | 'secundario' | 'destaque' | 'perigo'

export interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: BotaoVariante
  /** Enquanto `true`, desabilita o botão e troca o texto — nunca mostra só o spinner (DESIGN.md). */
  carregando?: boolean
  textoCarregando?: string
  /** React 19: componente de função recebe `ref` como prop normal, sem precisar de `forwardRef`
   * (ver @types/react, comentário de `RefAttributes`). Usado por `DialogoConfirmacao` para focar
   * o botão "seguro" ao abrir. */
  ref?: Ref<HTMLButtonElement>
}

const CLASSES_BASE =
  'inline-flex min-h-14 items-center justify-center gap-2 rounded-md px-6 text-md font-semibold ' +
  'transition-colors duration-(--duration-micro) ease-primary disabled:cursor-not-allowed disabled:opacity-50 ' +
  'focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-accent-hover focus-visible:ring-offset-2 focus-visible:ring-offset-bg'

const CLASSES_VARIANTE: Record<BotaoVariante, string> = {
  primario: 'bg-accent text-on-accent hover:bg-accent-hover active:bg-accent-hover',
  secundario: 'border-border bg-transparent text-text border-[1.5px] hover:bg-surface-2',
  // Secundário destacado: primeira ação de cada item de uma lista (ex.: "Ver" no histórico).
  // Contorno e texto em acento, sem preenchimento — vários na mesma tela não disputam com o
  // botão principal, que continua único.
  destaque: 'border-accent bg-transparent text-accent border-2 hover:bg-accent/10',
  perigo: 'border-error bg-transparent text-error border-[1.5px] hover:bg-error/10',
}

export default function Botao({
  variante = 'primario',
  carregando = false,
  textoCarregando = 'Salvando...',
  disabled,
  children,
  className = '',
  type = 'button',
  ref,
  ...resto
}: BotaoProps) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={`${CLASSES_BASE} ${CLASSES_VARIANTE[variante]} ${className}`.trim()}
      {...resto}
    >
      {carregando ? (
        <>
          <IconeCarregando className="size-5" />
          {textoCarregando}
        </>
      ) : (
        children
      )}
    </button>
  )
}

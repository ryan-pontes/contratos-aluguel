/**
 * Mensagem de erro junto ao campo (DESIGN.md §Componentes base — "Campo com erro"): texto +
 * ícone, nunca só a cor. Corpo de 18px (`text-base`): `--text-sm` é só para legenda, "nunca corpo
 * nem erro" (DESIGN.md §Tipografia). O ícone fica alinhado à primeira linha quando a frase quebra.
 * Região `aria-live="assertive"`, ligada ao campo pelo `id` (`aria-describedby` de quem usa).
 */
import type { ReactNode } from 'react'
import { IconeErro } from './icones'

export interface MensagemErroProps {
  id?: string
  className?: string
  children: ReactNode
}

export default function MensagemErro({ id, className = '', children }: MensagemErroProps) {
  return (
    <p
      id={id}
      role="alert"
      aria-live="assertive"
      className={`text-error flex items-start gap-2 text-base ${className}`.trim()}
    >
      <IconeErro className="mt-1 size-5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

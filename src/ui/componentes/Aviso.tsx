/**
 * Aviso/alerta (DESIGN.md §Componentes base) — borda esquerda sólida de 4px na cor do tipo,
 * ícone + texto sempre juntos (nunca cor isolada como sinal, UX §13). `tipo="info"` não tem
 * token de cor próprio em DESIGN.md (só warning/error/success são nomeados); usa `--color-accent`
 * — é a única cor de destaque não neutra que a paleta define, e o acento já significa "chamar
 * atenção" no resto da interface.
 */
import type { ReactNode } from 'react'
import { IconeAtencao, IconeErro, IconeInfo, IconeSucesso } from './icones'

export type AvisoTipo = 'info' | 'atencao' | 'erro' | 'sucesso'

export interface AvisoProps {
  tipo: AvisoTipo
  titulo?: string
  children: ReactNode
}

const ICONE_POR_TIPO: Record<AvisoTipo, typeof IconeInfo> = {
  info: IconeInfo,
  atencao: IconeAtencao,
  erro: IconeErro,
  sucesso: IconeSucesso,
}

const CLASSES_POR_TIPO: Record<AvisoTipo, string> = {
  info: 'border-accent text-accent',
  atencao: 'border-warning text-warning',
  erro: 'border-error text-error',
  sucesso: 'border-success text-success',
}

export default function Aviso({ tipo, titulo, children }: AvisoProps) {
  const Icone = ICONE_POR_TIPO[tipo]
  const papel = tipo === 'erro' ? 'alert' : 'status'

  return (
    <div
      role={papel}
      className={`bg-surface-2 flex gap-3 rounded-lg border-l-4 p-4 ${CLASSES_POR_TIPO[tipo]}`}
    >
      <Icone className="mt-0.5 size-5 shrink-0" />
      <div className="text-text">
        {titulo && <p className="font-semibold">{titulo}</p>}
        <div className="text-base">{children}</div>
      </div>
    </div>
  )
}

/**
 * Cartão de escolha grande (DESIGN.md §Componentes base) — usado para casa/kitnet e tipo de
 * garantia. `radiogroup` acessível: setas do teclado movem e selecionam (UX §13), Tab entra/sai
 * do grupo como um controle só (`roving tabindex`: só o item selecionado é focável por Tab).
 *
 * `erro` (UX §13 — "Foco no primeiro campo com erro", mesmo quando o erro está num grupo de
 * cartões): o `radiogroup` recebe `aria-invalid` e `tabIndex={-1}` (focável por script, fora da
 * ordem de Tab normal) para o mesmo `querySelector('[aria-invalid="true"]')` que já foca campos
 * de texto/seleção (`Adicionar1.tsx`/`Adicionar2.tsx`) também encontrar este grupo.
 */
import { useId, useRef, type KeyboardEvent } from 'react'
import { IconeCheck } from './icones'
import MensagemErro from './MensagemErro'
import { proximoIndicePorTecla } from './navegacaoPorSetas'

export interface OpcaoCartao {
  valor: string
  rotulo: string
  descricao?: string
}

export interface EscolhaEmCartoesProps {
  rotulo: string
  opcoes: OpcaoCartao[]
  valorSelecionado: string | null
  aoSelecionar: (valor: string) => void
  /** Esconde o rótulo quando um título logo acima já faz a mesma pergunta. */
  rotuloOculto?: boolean
  erro?: string
}

export default function EscolhaEmCartoes({
  rotulo,
  opcoes,
  valorSelecionado,
  aoSelecionar,
  rotuloOculto = false,
  erro,
}: EscolhaEmCartoesProps) {
  const idRotulo = useId()
  const idErro = useId()
  const refsBotoes = useRef<Array<HTMLButtonElement | null>>([])

  function aoApertarTecla(evento: KeyboardEvent<HTMLButtonElement>, indice: number): void {
    const proximo = proximoIndicePorTecla(evento.key, indice, opcoes.length)
    if (proximo === null) return
    evento.preventDefault()
    aoSelecionar(opcoes[proximo].valor)
    refsBotoes.current[proximo]?.focus()
  }

  return (
    <div>
      {!rotuloOculto && (
        <p id={idRotulo} className="text-md mb-2 font-semibold">
          {rotulo}
        </p>
      )}
      <div
        role="radiogroup"
        tabIndex={-1}
        aria-label={rotuloOculto ? rotulo : undefined}
        aria-labelledby={rotuloOculto ? undefined : idRotulo}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? idErro : undefined}
        className="grid grid-cols-1 gap-3 outline-none md:grid-cols-2"
      >
        {opcoes.map((opcao, indice) => {
          const selecionado = opcao.valor === valorSelecionado
          return (
            <button
              key={opcao.valor}
              ref={(el) => {
                refsBotoes.current[indice] = el
              }}
              type="button"
              role="radio"
              aria-checked={selecionado}
              tabIndex={selecionado || (valorSelecionado === null && indice === 0) ? 0 : -1}
              onClick={() => aoSelecionar(opcao.valor)}
              onKeyDown={(evento) => aoApertarTecla(evento, indice)}
              className={`focus-visible:ring-accent-hover focus-visible:ring-offset-bg relative min-h-24 rounded-lg border-[1.5px] p-6 text-left focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none ${
                selecionado
                  ? 'border-accent bg-accent/10 border-2'
                  : 'border-border hover:border-text-faint'
              }`}
            >
              {selecionado && (
                <IconeCheck
                  className="text-accent absolute top-3 right-3 size-5"
                  aria-hidden="true"
                />
              )}
              <span className="text-md block font-semibold">{opcao.rotulo}</span>
              {opcao.descricao && (
                <span className="text-text-muted mt-1 block text-sm">{opcao.descricao}</span>
              )}
            </button>
          )
        })}
      </div>
      {erro && (
        <MensagemErro id={idErro} className="mt-2">
          {erro}
        </MensagemErro>
      )}
    </div>
  )
}

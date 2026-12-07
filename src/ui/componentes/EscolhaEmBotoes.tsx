/**
 * Escolha única em botões pequenos (UX §13 — grupos de escolha única navegam por setas):
 * `radiogroup` dentro de `fieldset` com `legend`, `roving tabindex` (só o item marcado entra no
 * Tab) e setas que movem e marcam. Não é o "cartão grande" do DESIGN.md, reservado para
 * casa/kitnet, garantia e localização do imóvel. `PerguntaSimNao` é o caso sim/não.
 *
 * `erro` (UX §13 — foco no primeiro campo com erro): `aria-invalid` + `tabIndex={-1}` no
 * `radiogroup`, o mesmo mecanismo de `EscolhaEmCartoes`.
 */
import { useId, useRef, type KeyboardEvent } from 'react'
import { IconeCheck } from './icones'
import MensagemErro from './MensagemErro'
import { proximoIndicePorTecla } from './navegacaoPorSetas'

export interface OpcaoBotao<T> {
  valor: T
  rotulo: string
}

export interface EscolhaEmBotoesProps<T> {
  rotulo: string
  opcoes: readonly OpcaoBotao<T>[]
  valor: T | null
  aoMudar: (valor: T) => void
  erro?: string
}

export default function EscolhaEmBotoes<T>({
  rotulo,
  opcoes,
  valor,
  aoMudar,
  erro,
}: EscolhaEmBotoesProps<T>) {
  const refsBotoes = useRef<Array<HTMLButtonElement | null>>([])
  const idErro = useId()

  function aoApertarTecla(evento: KeyboardEvent<HTMLButtonElement>, indice: number): void {
    const proximo = proximoIndicePorTecla(evento.key, indice, opcoes.length)
    if (proximo === null) return
    evento.preventDefault()
    aoMudar(opcoes[proximo].valor)
    refsBotoes.current[proximo]?.focus()
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-2">
      <legend className="text-md mb-1 font-semibold">{rotulo}</legend>
      <div
        role="radiogroup"
        aria-label={rotulo}
        tabIndex={-1}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? idErro : undefined}
        className="flex flex-wrap gap-2 outline-none"
      >
        {opcoes.map((opcao, indice) => {
          const selecionado = valor === opcao.valor
          return (
            <button
              key={opcao.rotulo}
              ref={(el) => {
                refsBotoes.current[indice] = el
              }}
              type="button"
              role="radio"
              aria-checked={selecionado}
              tabIndex={selecionado || (valor === null && indice === 0) ? 0 : -1}
              onClick={() => aoMudar(opcao.valor)}
              onKeyDown={(evento) => aoApertarTecla(evento, indice)}
              className={`text-md focus-visible:ring-accent-hover focus-visible:ring-offset-bg inline-flex min-h-14 min-w-24 items-center justify-center gap-2 rounded-md border-[1.5px] px-6 font-semibold focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none ${
                selecionado
                  ? 'border-accent bg-accent/10 border-2'
                  : 'border-border hover:border-text-faint'
              }`}
            >
              {/* Duplo sinal, como no cartão de escolha (DESIGN.md): só o fundo mudando quase não
                  aparecia, principalmente no tema escuro. */}
              {selecionado && (
                <IconeCheck className="text-accent size-5 shrink-0" aria-hidden="true" />
              )}
              {opcao.rotulo}
            </button>
          )
        })}
      </div>
      {erro && <MensagemErro id={idErro}>{erro}</MensagemErro>}
    </fieldset>
  )
}

/**
 * Campo de texto com rótulo sempre visível (DESIGN.md §Componentes base — "Campo com rótulo
 * sempre visível"/"Campo com erro"; UX §13 — nunca placeholder como único rótulo). `erro` e
 * `ajuda` ligados por `aria-describedby`; com erro, `aria-invalid="true"` e o texto de erro
 * entra em região `aria-live="assertive"` com o mesmo ícone repetido (nunca só a borda vermelha).
 */
import type { InputHTMLAttributes } from 'react'
import { useId, useLayoutEffect, useRef } from 'react'
import { focarProximoCampo } from './focarProximoCampo'
import { IconeErro } from './icones'
import MensagemErro from './MensagemErro'

/** Atributos de `<input>` que não existem em `<textarea>`: ficam de fora no modo multilinha. */
type SoDeInput =
  | 'accept'
  | 'alt'
  | 'capture'
  | 'checked'
  | 'height'
  | 'list'
  | 'max'
  | 'min'
  | 'multiple'
  | 'pattern'
  | 'size'
  | 'src'
  | 'step'
  | 'width'

const ATRIBUTOS_SO_DE_INPUT: readonly SoDeInput[] = [
  'accept',
  'alt',
  'capture',
  'checked',
  'height',
  'list',
  'max',
  'min',
  'multiple',
  'pattern',
  'size',
  'src',
  'step',
  'width',
]

function semAtributosDeInput<T extends Partial<Record<SoDeInput, unknown>>>(
  atributos: T,
): Omit<T, SoDeInput> {
  const copia = { ...atributos }
  for (const chave of ATRIBUTOS_SO_DE_INPUT) delete copia[chave]
  return copia
}

export interface CampoTextoProps extends Omit<
  // Os eventos servem para `<input>` e `<textarea>` (modo multilinha).
  InputHTMLAttributes<HTMLInputElement | HTMLTextAreaElement>,
  'id' | 'value' | 'onChange' | 'onBlur'
> {
  id?: string
  rotulo: string
  ajuda?: string
  erro?: string
  valor: string
  aoMudar: (valor: string) => void
  /** Texto livre que pode passar da largura (nome, rua, chave Pix): o campo quebra a linha e
   * cresce, em vez de esconder o fim do valor quando está sem foco. Continua sendo uma linha só
   * de dado: Enter leva ao próximo campo (tecla "Próximo" no Android) e quebras coladas viram
   * espaço. `type` não se aplica (área de texto não tem tipo); os demais atributos passam. */
  multilinha?: boolean
  /** "Salva ao sair do campo" (UX §2). */
  onBlur?: () => void
}

/** Navegador sem `field-sizing: content` (WebView antigo) cresce pela altura do conteúdo. */
function cresceSozinho(): boolean {
  return typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
    ? CSS.supports('field-sizing', 'content')
    : false
}

export default function CampoTexto({
  id,
  rotulo,
  ajuda,
  erro,
  valor,
  aoMudar,
  className = '',
  type,
  inputMode,
  autoComplete = 'off',
  multilinha = false,
  onBlur,
  ...resto
}: CampoTextoProps) {
  const idGerado = useId()
  const refAreaTexto = useRef<HTMLTextAreaElement>(null)

  useLayoutEffect(() => {
    const area = refAreaTexto.current
    if (!area || cresceSozinho()) return
    area.style.height = 'auto'
    area.style.height = `${area.scrollHeight}px`
  }, [valor])
  const idCampo = id ?? idGerado
  const idAjuda = ajuda ? `${idCampo}-ajuda` : undefined
  const idErro = erro ? `${idCampo}-erro` : undefined
  const describedBy = [idAjuda, idErro].filter(Boolean).join(' ') || undefined

  const classesCampo = `bg-surface focus:border-accent focus-visible:ring-accent-hover focus-visible:ring-offset-bg min-h-14 w-full rounded-sm border-[1.5px] px-[16px] text-base focus:border-2 focus:outline-none focus-visible:ring-3 focus-visible:ring-offset-2 ${
    erro ? 'border-error border-2 pr-[44px]' : 'border-border'
  }`

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-md font-semibold">
        {rotulo}
      </label>
      <div className="relative">
        {multilinha ? (
          <textarea
            {...semAtributosDeInput(resto)}
            ref={refAreaTexto}
            id={idCampo}
            rows={1}
            inputMode={inputMode}
            enterKeyHint="next"
            autoComplete={autoComplete}
            value={valor}
            onChange={(evento) => aoMudar(evento.target.value.replace(/\s*[\r\n]+\s*/g, ' '))}
            onKeyDown={(evento) => {
              resto.onKeyDown?.(evento)
              if (evento.key !== 'Enter' || evento.defaultPrevented) return
              evento.preventDefault()
              focarProximoCampo(evento.currentTarget)
            }}
            onBlur={onBlur}
            aria-describedby={describedBy}
            aria-invalid={erro ? true : undefined}
            className={`${classesCampo} block [field-sizing:content] resize-none overflow-hidden py-[calc(0.875rem-1.5px)] ${className}`.trim()}
          />
        ) : (
          <input
            id={idCampo}
            type={type}
            // Número inteiro abre o teclado só de algarismos no Android; quem aceita vírgula
            // (percentuais) passa `inputMode="decimal"`.
            inputMode={inputMode ?? (type === 'number' ? 'numeric' : undefined)}
            // Quase todo campo aqui é dado de outra pessoa (inquilino, fiador, imóvel): o
            // preenchimento automático do navegador sugeriria os dados do dono. "Meus dados" pede
            // os tokens próprios (name, postal-code...).
            autoComplete={autoComplete}
            value={valor}
            onChange={(evento) => aoMudar(evento.target.value)}
            aria-describedby={describedBy}
            aria-invalid={erro ? true : undefined}
            className={`${classesCampo} ${className}`.trim()}
            onBlur={onBlur}
            {...resto}
          />
        )}
        {erro && (
          <IconeErro
            className={`text-error absolute right-[16px] size-5 ${
              multilinha ? 'top-[calc(1.75rem-10px)]' : 'top-1/2 -translate-y-1/2'
            }`}
            aria-hidden="true"
          />
        )}
      </div>
      {ajuda && (
        <p id={idAjuda} className="text-text-muted text-sm">
          {ajuda}
        </p>
      )}
      {erro && <MensagemErro id={idErro}>{erro}</MensagemErro>}
    </div>
  )
}

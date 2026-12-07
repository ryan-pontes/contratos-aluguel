/**
 * Seleção (`<select>` nativo) com o mesmo molde visual/acessível de `CampoTexto` — rótulo
 * sempre visível, `aria-describedby`/`aria-invalid`. Usada para escolhas de lista curta que não
 * justificam um `EscolhaEmCartoes` (ex.: UF, índice de reajuste).
 */
import { useId } from 'react'
import MensagemErro from './MensagemErro'
import { IconeAbrirLista } from './icones'

export interface OpcaoSelecao {
  valor: string
  rotulo: string
}

export interface SelecaoProps {
  id?: string
  rotulo: string
  ajuda?: string
  erro?: string
  valor: string
  opcoes: OpcaoSelecao[]
  aoMudar: (valor: string) => void
  autoComplete?: string
}

export default function Selecao({
  id,
  rotulo,
  ajuda,
  erro,
  valor,
  opcoes,
  aoMudar,
  autoComplete = 'off',
}: SelecaoProps) {
  const idGerado = useId()
  const idCampo = id ?? idGerado
  const idAjuda = ajuda ? `${idCampo}-ajuda` : undefined
  const idErro = erro ? `${idCampo}-erro` : undefined
  const describedBy = [idAjuda, idErro].filter(Boolean).join(' ') || undefined
  const rotuloEscolhido = opcoes.find((opcao) => opcao.valor === valor)?.rotulo ?? ''

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-md font-semibold">
        {rotulo}
      </label>
      {/* O <select> nativo fica por cima, invisível: rótulo, teclado, leitor de tela e a lista
          do Android continuam os dele. A caixa embaixo só mostra a opção escolhida — e quebra a
          linha: com letra grande, "Dividida entre as unidades" não cabia no select fechado e o
          fim da frase sumia. */}
      <div className="relative">
        <select
          id={idCampo}
          value={valor}
          autoComplete={autoComplete}
          onChange={(evento) => aoMudar(evento.target.value)}
          aria-describedby={describedBy}
          aria-invalid={erro ? true : undefined}
          className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
        >
          {opcoes.map((opcao) => (
            <option key={opcao.valor} value={opcao.valor}>
              {opcao.rotulo}
            </option>
          ))}
        </select>
        <div
          aria-hidden="true"
          className={`bg-surface peer-focus:border-accent peer-focus-visible:ring-accent-hover peer-focus-visible:ring-offset-bg flex min-h-14 items-center gap-2 rounded-sm border-[1.5px] py-[calc(0.875rem-1.5px)] pr-[12px] pl-[16px] text-base peer-focus:border-2 peer-focus-visible:ring-3 peer-focus-visible:ring-offset-2 ${
            erro ? 'border-error' : 'border-border'
          }`}
        >
          <span className="min-w-0 flex-1">{rotuloEscolhido}</span>
          <IconeAbrirLista className="size-5 shrink-0" />
        </div>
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

/**
 * Campo com máscara de digitação — CPF, CEP, telefone, data (dd/mm/aaaa, convertendo para
 * `DataCivil`) e moeda (centavos inteiros, "estilo caixa": dígitos entram pela direita).
 * Mesma base visual de `CampoTexto` (rótulo sempre visível, `aria-describedby`/`aria-invalid`),
 * mas o tipo de `valor`/`aoMudar` muda por máscara — por isso é um único componente com
 * `props` discriminadas por `mascara`, não cinco campos soltos (story 05, ponto 4).
 */
import { useEffect, useId, useRef, useState, type ClipboardEvent, type ChangeEvent } from 'react'
import type { DataCivil } from '../../dominio/datas'
import { IconeErro } from './icones'
import MensagemErro from './MensagemErro'
import {
  analisarColagemMoeda,
  aplicarMascaraCEP,
  aplicarMascaraCPF,
  aplicarMascaraData,
  aplicarMascaraTelefone,
  dataCivilParaDigitos,
  dataDigitosParaCivil,
  digitosParaCentavos,
  formatarCentavos,
  somenteDigitos,
} from '../mascaras'

interface CamposComuns {
  id?: string
  rotulo: string
  ajuda?: string
  erro?: string
  /** Desligado por padrão: todo input de máscara aceita colar texto bruto, exceto quando o
   * chamador sabe que não faz sentido (nenhum caso hoje usa isto — mantido fechado). */
  autoFocus?: boolean
  /** "Salva ao sair do campo" (UX §2) — stories 06/07 disparam a validação/gravação daqui. */
  onBlur?: () => void
  /** Token de preenchimento automático. Padrão `off`: CPF, datas e valores são do contrato ou
   * de outra pessoa; só o CEP de "Meus dados" pede `postal-code`. */
  autoComplete?: string
}

export type CampoMascaradoProps = CamposComuns &
  (
    | { mascara: 'cpf'; valor: string; aoMudar: (valor: string) => void }
    | { mascara: 'cep'; valor: string; aoMudar: (valor: string) => void }
    | { mascara: 'telefone'; valor: string; aoMudar: (valor: string) => void }
    | { mascara: 'data'; valor: DataCivil | null; aoMudar: (valor: DataCivil | null) => void }
    | { mascara: 'moeda'; valor: number; aoMudar: (valorCentavos: number) => void }
  )

const RESTRICOES: Record<
  CampoMascaradoProps['mascara'],
  { inputMode: 'numeric' | 'decimal'; maxLength: number; dica?: string }
> = {
  cpf: { inputMode: 'numeric', maxLength: 14 },
  cep: { inputMode: 'numeric', maxLength: 9 },
  telefone: { inputMode: 'numeric', maxLength: 16 },
  // Dica de formato fora do campo (placeholder some ao digitar e não serve de rótulo).
  data: { inputMode: 'numeric', maxLength: 10, dica: 'Dia, mês e ano, como 01/03/2026.' },
  moeda: { inputMode: 'decimal', maxLength: 18 },
}

export default function CampoMascarado(props: CampoMascaradoProps) {
  const { id, rotulo, ajuda, erro, autoFocus, onBlur, autoComplete = 'off' } = props
  const idGerado = useId()
  const idCampo = id ?? idGerado
  const { dica } = RESTRICOES[props.mascara]
  const idDica = dica ? `${idCampo}-dica` : undefined
  const idAjuda = ajuda ? `${idCampo}-ajuda` : undefined
  const idErro = erro ? `${idCampo}-erro` : undefined
  const describedBy = [idDica, idAjuda, idErro].filter(Boolean).join(' ') || undefined
  const refInput = useRef<HTMLInputElement>(null)

  // Data: o valor que o chamador guarda é `DataCivil | null`, e ele só deixa de ser `null` com
  // os 8 dígitos. Sem guardar aqui o que já foi digitado, cada tecla devolvia `null`, o campo
  // voltava a ficar vazio e era impossível digitar uma data.
  const [digitosDaData, setDigitosDaData] = useState<string | null>(null)

  const texto = textoExibido(props, digitosDaData)
  const { inputMode, maxLength } = RESTRICOES[props.mascara]

  // Moeda é "estilo caixa": todo caractere novo entra pela direita, então o cursor sempre
  // precisa ficar no fim do texto — se ficasse onde o usuário clicou, editar no meio reordenaria
  // dígitos de um jeito que não corresponde a nenhuma tecla que a pessoa apertou.
  useEffect(() => {
    if (props.mascara !== 'moeda') return
    const campo = refInput.current
    if (!campo) return
    campo.setSelectionRange(texto.length, texto.length)
  }, [props.mascara, texto])

  function aoMudarTexto(evento: ChangeEvent<HTMLInputElement>): void {
    if (props.mascara === 'data') {
      setDigitosDaData(somenteDigitos(evento.target.value).slice(0, 8))
    }
    aplicarMudanca(props, evento.target.value)
  }

  function aoColar(evento: ClipboardEvent<HTMLInputElement>): void {
    if (props.mascara !== 'moeda') return
    const colado = evento.clipboardData.getData('text')
    const centavos = analisarColagemMoeda(colado)
    if (centavos === null) return
    evento.preventDefault()
    props.aoMudar(centavos)
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={idCampo} className="text-md font-semibold">
        {rotulo}
      </label>
      <div className="relative">
        {props.mascara === 'moeda' && (
          <span
            aria-hidden="true"
            className="text-text-muted pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base"
          >
            R$
          </span>
        )}
        <input
          ref={refInput}
          id={idCampo}
          type="text"
          inputMode={inputMode}
          maxLength={maxLength}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          value={texto}
          onChange={aoMudarTexto}
          onPaste={aoColar}
          onBlur={onBlur ? () => onBlur() : undefined}
          aria-describedby={describedBy}
          aria-invalid={erro ? true : undefined}
          className={`bg-surface focus:border-accent focus-visible:ring-accent-hover focus-visible:ring-offset-bg min-h-14 w-full rounded-sm border-[1.5px] pr-[16px] text-base focus:border-2 focus:outline-none focus-visible:ring-3 focus-visible:ring-offset-2 ${
            props.mascara === 'moeda' ? 'pl-12' : 'pl-[16px]'
          } ${erro ? 'border-error border-2 pr-[44px]' : 'border-border'}`}
        />
        {erro && (
          <IconeErro
            className="text-error absolute top-1/2 right-[16px] size-5 -translate-y-1/2"
            aria-hidden="true"
          />
        )}
      </div>
      {dica && (
        <p id={idDica} className="text-text-muted text-sm">
          {dica}
        </p>
      )}
      {ajuda && (
        <p id={idAjuda} className="text-text-muted text-sm">
          {ajuda}
        </p>
      )}
      {erro && <MensagemErro id={idErro}>{erro}</MensagemErro>}
    </div>
  )
}

/**
 * Para data, os dígitos em digitação valem enquanto contam a mesma história que o valor do
 * chamador: ainda incompletos com o valor `null`, ou completos e iguais ao valor. Se o chamador
 * trocar o valor por fora (carregar rascunho, limpar o formulário), vale o que ele mandou.
 */
function textoDaData(valor: DataCivil | null, digitosDaData: string | null): string {
  const digitosDoValor = valor === null ? null : dataCivilParaDigitos(valor)
  if (digitosDaData !== null) {
    const emDigitacao = digitosDoValor === null && digitosDaData.length < 8
    if (emDigitacao || digitosDaData === digitosDoValor) return aplicarMascaraData(digitosDaData)
  }
  return digitosDoValor === null ? '' : aplicarMascaraData(digitosDoValor)
}

function textoExibido(props: CampoMascaradoProps, digitosDaData: string | null): string {
  switch (props.mascara) {
    case 'cpf':
      return aplicarMascaraCPF(props.valor)
    case 'cep':
      return aplicarMascaraCEP(props.valor)
    case 'telefone':
      return aplicarMascaraTelefone(props.valor)
    case 'data':
      return textoDaData(props.valor, digitosDaData)
    case 'moeda':
      return formatarCentavos(props.valor)
  }
}

function aplicarMudanca(props: CampoMascaradoProps, textoDigitado: string): void {
  switch (props.mascara) {
    case 'cpf':
    case 'cep':
    case 'telefone':
      // Canônico: só dígitos (sem pontuação) — a formatação é sempre recalculada na exibição
      // a partir do valor guardado, nunca o contrário.
      props.aoMudar(somenteDigitos(textoDigitado))
      return
    case 'data':
      props.aoMudar(dataDigitosParaCivil(textoDigitado))
      return
    case 'moeda':
      props.aoMudar(digitosParaCentavos(textoDigitado))
      return
  }
}

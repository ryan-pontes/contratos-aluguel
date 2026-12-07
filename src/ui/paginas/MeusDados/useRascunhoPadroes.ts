/**
 * Estado + validação + gravação do card "Condições padrão" (`docs/UX.md` §2 e §14 — 2 sub-cards,
 * "Prazo e cobrança" e "Garantia e regras", mas um documento só no esquema: `padroesSchema`).
 * Mesmo molde de `useRascunhoMeusDados.ts`: salva só quando o documento inteiro valida; até lá,
 * o digitado sobrevive num rascunho local. `limiteMoradores` (único campo opcional do esquema)
 * não aparece aqui — `docs/UX.md` §2 não lista esse campo entre os do card, e sendo opcional,
 * deixar de fora não quebra `padroesSchema` (fica `undefined`).
 */
import { useEffect, useRef, useState } from 'react'
import {
  padroesSchema,
  type GarantiaHabitual,
  type IndiceReajuste,
  type Padroes,
  type RegraOpcional,
  type Store,
  type UF,
} from '../../../armazenamento/esquema'
import { erroDoCampo, MSG_CAMPO_OBRIGATORIO } from '../../validacaoCampos'
import { analisarPercentual, erroDoPercentual, formatarPercentual } from '../../percentual'
import { GravacaoIndisponivel, GravacaoInvalida } from '../../../armazenamento/store'
import { salvarPadroes } from '../../useStore'
import { useIndicadorSalvo } from './useIndicadorSalvo'
import { gravarRascunhoLocal, lerRascunhoLocal, limparRascunhoLocal } from './rascunhoLocal'

const CHAVE_RASCUNHO = 'padroes'

export interface CamposPadroes {
  prazoMeses: string
  diaVencimento: string
  multaAtrasoPercentual: string
  jurosMesPercentual: string
  indiceReajuste: IndiceReajuste | null
  garantiaHabitual: GarantiaHabitual | null
  /** Regras opcionais: um cadastro novo começa em "Não incluir" (`nao-mencionar`). */
  animais: RegraOpcional
  veiculoVisitante: RegraOpcional
  foroCidade: string
  foroUf: UF | ''
}

export type CampoNumericoPadroes =
  'prazoMeses' | 'diaVencimento' | 'multaAtrasoPercentual' | 'jurosMesPercentual'

export type ErrosPadroes = Partial<Record<keyof CamposPadroes, string>>

function camposVazios(): CamposPadroes {
  return {
    prazoMeses: '',
    diaVencimento: '',
    multaAtrasoPercentual: '',
    jurosMesPercentual: '',
    indiceReajuste: null,
    garantiaHabitual: null,
    animais: 'nao-mencionar',
    veiculoVisitante: 'nao-mencionar',
    foroCidade: '',
    foroUf: '',
  }
}

function padroesParaCampos(padroes: Padroes): CamposPadroes {
  return {
    prazoMeses: String(padroes.prazoMeses),
    diaVencimento: String(padroes.diaVencimento),
    multaAtrasoPercentual: formatarPercentual(padroes.multaAtrasoPercentual),
    jurosMesPercentual: formatarPercentual(padroes.jurosMesPercentual),
    indiceReajuste: padroes.indiceReajuste,
    garantiaHabitual: padroes.garantiaHabitual,
    animais: padroes.animais,
    veiculoVisitante: padroes.veiculoVisitante,
    foroCidade: padroes.foro.cidade,
    foroUf: padroes.foro.uf,
  }
}

/** String vazia vira `undefined` (nunca `NaN`) — é assim que `erroDoCampo` reconhece "obrigatório
 * vazio" sem chamar o Zod; `Number('abc')` não ocorre aqui porque prazo e dia usam
 * `<input type="number">`. Percentuais são texto e passam por `analisarPercentual`. */
function paraNumero(texto: string): number | undefined {
  return texto === '' ? undefined : Number(texto)
}

function padroesCandidato(campos: CamposPadroes): unknown {
  return {
    prazoMeses: paraNumero(campos.prazoMeses),
    diaVencimento: paraNumero(campos.diaVencimento),
    multaAtrasoPercentual: analisarPercentual(campos.multaAtrasoPercentual),
    jurosMesPercentual: analisarPercentual(campos.jurosMesPercentual),
    indiceReajuste: campos.indiceReajuste,
    garantiaHabitual: campos.garantiaHabitual,
    animais: campos.animais,
    veiculoVisitante: campos.veiculoVisitante,
    foro: { cidade: campos.foroCidade, uf: campos.foroUf },
  }
}

/** Erro de um campo das condições padrão, contra `padroesSchema`. Campos de escolha única
 * (índice, garantia, UF do foro) só checam presença; animais e veículo sempre têm valor. */
export function erroDoCampoPadroes(
  campos: CamposPadroes,
  campo: keyof CamposPadroes,
): string | null {
  switch (campo) {
    case 'indiceReajuste':
      return campos.indiceReajuste === null ? MSG_CAMPO_OBRIGATORIO : null
    case 'garantiaHabitual':
      return campos.garantiaHabitual === null ? MSG_CAMPO_OBRIGATORIO : null
    case 'animais':
    case 'veiculoVisitante':
      return null
    case 'foroUf':
      return campos.foroUf === '' ? MSG_CAMPO_OBRIGATORIO : null
    case 'foroCidade':
      return erroDoCampo(campos.foroCidade, padroesSchema, padroesCandidato(campos), [
        'foro',
        'cidade',
      ])
    case 'multaAtrasoPercentual':
    case 'jurosMesPercentual':
      return erroDoPercentual(campos[campo], () =>
        erroDoCampo(campos[campo], padroesSchema, padroesCandidato(campos), [campo]),
      )
    case 'prazoMeses':
    case 'diaVencimento':
      return erroDoCampo(campos[campo], padroesSchema, padroesCandidato(campos), [campo])
  }
}

/** Booleano da v1 (`animaisPermitidos`/`veiculoVisitantePermitido`) → regra de hoje, com o
 * mesmo significado da migração do Store; ausente ou nulo (nada escolhido) → não incluir. */
function regraDoRascunhoV1(permitido: unknown): RegraOpcional {
  if (permitido === true) return 'permitido'
  if (permitido === false) return 'proibido'
  return 'nao-mencionar'
}

type RascunhoLido = Partial<CamposPadroes> & {
  animaisPermitidos?: unknown
  veiculoVisitantePermitido?: unknown
}

/**
 * Rascunho de digitação salvo por uma versão anterior pode não ter algum campo de hoje: o que
 * falta vem do cadastro vazio. O da v1 guardava as regras como `animaisPermitidos` e
 * `veiculoVisitantePermitido` (booleanos): a escolha antiga é convertida, não perdida.
 */
function camposDoRascunhoLocal(): CamposPadroes | null {
  const lido = lerRascunhoLocal<RascunhoLido>(CHAVE_RASCUNHO)
  if (lido === null) return null
  const vazios = camposVazios()
  const campos = { ...vazios }
  for (const chave of Object.keys(vazios) as (keyof CamposPadroes)[]) {
    if (lido[chave] !== undefined) Object.assign(campos, { [chave]: lido[chave] })
  }
  if (lido.animais === undefined) campos.animais = regraDoRascunhoV1(lido.animaisPermitidos)
  if (lido.veiculoVisitante === undefined) {
    campos.veiculoVisitante = regraDoRascunhoV1(lido.veiculoVisitantePermitido)
  }
  return campos
}

export interface RascunhoPadroes {
  campos: CamposPadroes
  erros: ErrosPadroes
  mostrarSalvo: boolean
  completo: boolean
  aoMudarCampo: <K extends keyof CamposPadroes>(campo: K, valor: CamposPadroes[K]) => void
  aoSairCampo: (campo: keyof CamposPadroes) => void
}

export function useRascunhoPadroes(store: Store, padroesSalvo: Padroes | null): RascunhoPadroes {
  const [campos, setCampos] = useState<CamposPadroes>(
    () =>
      (padroesSalvo ? padroesParaCampos(padroesSalvo) : null) ??
      camposDoRascunhoLocal() ??
      camposVazios(),
  )
  const [erros, setErros] = useState<ErrosPadroes>({})
  const [mostrarSalvo, acionarSalvo] = useIndicadorSalvo()
  const completo = padroesSchema.safeParse(padroesCandidato(campos)).success

  /** Mesma razão de `useRascunhoMeusDados.ts`: leitura síncrona dentro de um mesmo handler
   * (cartão/seleção chama `aoMudarCampo` e `aoSairCampo` em sequência, no mesmo evento). */
  const camposRef = useRef(campos)

  useEffect(() => {
    if (completo) return
    gravarRascunhoLocal(CHAVE_RASCUNHO, campos)
  }, [campos, completo])

  function aoMudarCampo<K extends keyof CamposPadroes>(campo: K, valor: CamposPadroes[K]): void {
    const proximo = { ...camposRef.current, [campo]: valor }
    camposRef.current = proximo
    setCampos(proximo)
  }

  function aoSairCampo(campo: keyof CamposPadroes): void {
    const proximosCampos = camposRef.current
    const mensagem = erroDoCampoPadroes(proximosCampos, campo)
    setErros((e) => ({ ...e, [campo]: mensagem ?? undefined }))
    if (mensagem) return

    const resultado = padroesSchema.safeParse(padroesCandidato(proximosCampos))
    if (!resultado.success) return
    const gravacao = salvarPadroes(store, resultado.data)
    if (!(gravacao instanceof GravacaoInvalida) && !(gravacao instanceof GravacaoIndisponivel)) {
      limparRascunhoLocal(CHAVE_RASCUNHO)
      acionarSalvo()
    }
  }

  return { campos, erros, mostrarSalvo, completo, aoMudarCampo, aoSairCampo }
}

/**
 * Estado + validação + gravação dos cards "Dono(s) do imóvel" e "Como você recebe o aluguel"
 * (`docs/UX.md` §2) — as duas são o mesmo documento no esquema (`meusDadosSchema`: `locadores`,
 * `endereco`, `cidadeAssinatura`, `recebimento`), por isso vivem num hook só: salvar é sempre
 * "o documento inteiro valida?", nunca por campo isolado (decisão do coordenador, story 06
 * ponto 4). Enquanto não validar inteiro, o que já foi digitado sobrevive num rascunho local
 * (`rascunhoLocal.ts`), nunca no Store de verdade.
 */
import { useEffect, useRef, useState } from 'react'
import {
  meusDadosSchema,
  recebimentoSchema,
  type MeusDados,
  type Recebimento,
  type Store,
} from '../../../armazenamento/esquema'
import {
  enderecoCamposVazios,
  enderecoCandidato,
  enderecoParaCampos,
  erroDoCampoEndereco,
  type EnderecoCampos,
  type ErrosEndereco,
} from '../../componentes/enderecoCampos'
import {
  erroDoCampoPessoa,
  pessoaCamposVazios,
  pessoaCandidato,
  pessoaParaCampos,
  type ErrosPessoa,
  type PessoaCampos,
} from '../../componentes/pessoaCampos'
import { erroDoCampo, MSG_CAMPO_OBRIGATORIO } from '../../validacaoCampos'
import { GravacaoIndisponivel, GravacaoInvalida } from '../../../armazenamento/store'
import { salvarMeusDados } from '../../useStore'
import { useIndicadorSalvo } from './useIndicadorSalvo'
import { gravarRascunhoLocal, lerRascunhoLocal, limparRascunhoLocal } from './rascunhoLocal'

const CHAVE_RASCUNHO = 'meus-dados'

export type TipoRecebimento = Recebimento['tipo']

export interface CamposMeusDados {
  temSegundoDono: boolean
  locador1: PessoaCampos
  locador2: PessoaCampos
  endereco: EnderecoCampos
  cidadeAssinatura: string
  cidadeAssinaturaTocada: boolean
  recebimentoTipo: TipoRecebimento | null
  pixChave: string
  contaBanco: string
  contaAgencia: string
  contaConta: string
  contaTitular: string
}

export interface ErrosMeusDados {
  locador1: ErrosPessoa
  locador2: ErrosPessoa
  endereco: ErrosEndereco
  cidadeAssinatura?: string
  recebimentoTipo?: string
  pixChave?: string
  contaBanco?: string
  contaAgencia?: string
  contaConta?: string
  contaTitular?: string
}

function camposVazios(): CamposMeusDados {
  return {
    temSegundoDono: false,
    locador1: pessoaCamposVazios(),
    locador2: pessoaCamposVazios(),
    endereco: enderecoCamposVazios(),
    cidadeAssinatura: '',
    cidadeAssinaturaTocada: false,
    recebimentoTipo: null,
    pixChave: '',
    contaBanco: '',
    contaAgencia: '',
    contaConta: '',
    contaTitular: '',
  }
}

function meusDadosParaCampos(meusDados: MeusDados): CamposMeusDados {
  const [locador1Salvo, locador2Salvo] = meusDados.locadores
  return {
    temSegundoDono: meusDados.locadores.length === 2,
    locador1: pessoaParaCampos(locador1Salvo),
    locador2: locador2Salvo ? pessoaParaCampos(locador2Salvo) : pessoaCamposVazios(),
    endereco: enderecoParaCampos(meusDados.endereco),
    cidadeAssinatura: meusDados.cidadeAssinatura,
    cidadeAssinaturaTocada: meusDados.cidadeAssinatura !== meusDados.endereco.cidade,
    recebimentoTipo: meusDados.recebimento.tipo,
    pixChave: meusDados.recebimento.tipo === 'pix' ? meusDados.recebimento.chave : '',
    contaBanco: meusDados.recebimento.tipo === 'conta' ? meusDados.recebimento.banco : '',
    contaAgencia: meusDados.recebimento.tipo === 'conta' ? meusDados.recebimento.agencia : '',
    contaConta: meusDados.recebimento.tipo === 'conta' ? meusDados.recebimento.conta : '',
    contaTitular: meusDados.recebimento.tipo === 'conta' ? meusDados.recebimento.titular : '',
  }
}

/** Candidato para `meusDadosSchema` — sempre os dois locadores presentes na digitação, mesmo
 * que "tem segundo dono" seja não (nesse caso o array nem inclui o segundo). */
function meusDadosCandidato(campos: CamposMeusDados): unknown {
  const locadores = campos.temSegundoDono
    ? [pessoaCandidato(campos.locador1), pessoaCandidato(campos.locador2)]
    : [pessoaCandidato(campos.locador1)]
  return {
    locadores,
    endereco: enderecoCandidato(campos.endereco),
    cidadeAssinatura: campos.cidadeAssinatura,
    recebimento: recebimentoCandidato(campos),
  }
}

function recebimentoCandidato(campos: CamposMeusDados): unknown {
  if (campos.recebimentoTipo === 'conta') {
    return {
      tipo: 'conta',
      banco: campos.contaBanco,
      agencia: campos.contaAgencia,
      conta: campos.contaConta,
      titular: campos.contaTitular,
    }
  }
  // `null` (nada escolhido ainda) cai aqui também — vira "pix" com chave vazia, que falha na
  // validação do jeito certo (chave vazia → obrigatório), sem precisar de um terceiro ramo.
  return { tipo: 'pix', chave: campos.pixChave }
}

function erroRecebimento(
  campos: CamposMeusDados,
  campo: 'pixChave' | 'contaBanco' | 'contaAgencia' | 'contaConta' | 'contaTitular',
): string | null {
  const candidato = recebimentoCandidato(campos)
  const caminhoPorCampo: Record<typeof campo, string> = {
    pixChave: 'chave',
    contaBanco: 'banco',
    contaAgencia: 'agencia',
    contaConta: 'conta',
    contaTitular: 'titular',
  }
  const valorBruto = campos[campo]
  return erroDoCampo(valorBruto, recebimentoSchema, candidato, [caminhoPorCampo[campo]])
}

export interface RascunhoMeusDados {
  campos: CamposMeusDados
  erros: ErrosMeusDados
  mostrarSalvo: boolean
  completo: boolean
  aoMudarTemSegundoDono: (valor: boolean) => void
  aoMudarLocador: (
    indice: 0 | 1,
  ) => <K extends keyof PessoaCampos>(campo: K, valor: PessoaCampos[K]) => void
  aoSairLocador: (indice: 0 | 1) => (campo: keyof PessoaCampos) => void
  aoMudarEndereco: <K extends keyof EnderecoCampos>(campo: K, valor: EnderecoCampos[K]) => void
  aoSairEndereco: (campo: keyof EnderecoCampos) => void
  aoMudarCidadeAssinatura: (valor: string) => void
  aoSairCidadeAssinatura: () => void
  aoMudarRecebimentoTipo: (tipo: TipoRecebimento) => void
  aoMudarCampoRecebimento: (
    campo: 'pixChave' | 'contaBanco' | 'contaAgencia' | 'contaConta' | 'contaTitular',
    valor: string,
  ) => void
  aoSairCampoRecebimento: (
    campo: 'pixChave' | 'contaBanco' | 'contaAgencia' | 'contaConta' | 'contaTitular',
  ) => void
}

export function useRascunhoMeusDados(
  store: Store,
  meusDadosSalvo: MeusDados | null,
): RascunhoMeusDados {
  const [campos, setCampos] = useState<CamposMeusDados>(
    () =>
      (meusDadosSalvo ? meusDadosParaCampos(meusDadosSalvo) : null) ??
      lerRascunhoLocal<CamposMeusDados>(CHAVE_RASCUNHO) ??
      camposVazios(),
  )
  const [erros, setErros] = useState<ErrosMeusDados>({ locador1: {}, locador2: {}, endereco: {} })
  const [mostrarSalvo, acionarSalvo] = useIndicadorSalvo()
  const completo = meusDadosSchema.safeParse(meusDadosCandidato(campos)).success

  /** Espelha `campos` para leitura síncrona dentro de um mesmo handler (ex.: cartão de escolha
   * chama `aoMudarCampo` e `aoSairCampo` em sequência, no mesmo evento — sem isso, `aoSairCampo`
   * leria o `campos` de antes da escolha, porque o `setState` só aplica no próximo render). */
  const camposRef = useRef(campos)

  function atualizar(proximo: CamposMeusDados): void {
    camposRef.current = proximo
    setCampos(proximo)
  }

  // Persistência do rascunho local só enquanto o documento ainda não é válido (gravar() de
  // verdade já aconteceu em `tentarSalvar`, que também limpa esta chave).
  useEffect(() => {
    if (completo) return
    gravarRascunhoLocal(CHAVE_RASCUNHO, campos)
  }, [campos, completo])

  function tentarSalvar(proximosCampos: CamposMeusDados): void {
    const resultado = meusDadosSchema.safeParse(meusDadosCandidato(proximosCampos))
    if (!resultado.success) return
    const gravacao = salvarMeusDados(store, resultado.data)
    if (!(gravacao instanceof GravacaoInvalida) && !(gravacao instanceof GravacaoIndisponivel)) {
      limparRascunhoLocal(CHAVE_RASCUNHO)
      acionarSalvo()
    }
  }

  function aoMudarTemSegundoDono(valor: boolean): void {
    atualizar({ ...camposRef.current, temSegundoDono: valor })
    tentarSalvar(camposRef.current)
  }

  function aoMudarLocador(indice: 0 | 1) {
    return <K extends keyof PessoaCampos>(campo: K, valor: PessoaCampos[K]): void => {
      const chave = indice === 0 ? 'locador1' : 'locador2'
      atualizar({
        ...camposRef.current,
        [chave]: { ...camposRef.current[chave], [campo]: valor },
      })
    }
  }

  function aoSairLocador(indice: 0 | 1) {
    return (campo: keyof PessoaCampos): void => {
      const chave = indice === 0 ? 'locador1' : 'locador2'
      const pessoaAtual = camposRef.current[chave]
      const mensagem = erroDoCampoPessoa(pessoaAtual, campo)
      setErros((e) => ({ ...e, [chave]: { ...e[chave], [campo]: mensagem ?? undefined } }))
      if (mensagem) return
      tentarSalvar(camposRef.current)
    }
  }

  function aoMudarEndereco<K extends keyof EnderecoCampos>(
    campo: K,
    valor: EnderecoCampos[K],
  ): void {
    const atual = camposRef.current
    const endereco = { ...atual.endereco, [campo]: valor }
    // Cidade de assinatura pré-preenchida com a cidade do endereço (UX §2), enquanto a
    // pessoa não digitar a sua própria por conta.
    const cidadeAssinatura =
      campo === 'cidade' && !atual.cidadeAssinaturaTocada
        ? (valor as string)
        : atual.cidadeAssinatura
    atualizar({ ...atual, endereco, cidadeAssinatura })
  }

  function aoSairEndereco(campo: keyof EnderecoCampos): void {
    const mensagem = erroDoCampoEndereco(camposRef.current.endereco, campo)
    setErros((e) => ({ ...e, endereco: { ...e.endereco, [campo]: mensagem ?? undefined } }))
    if (mensagem) return
    tentarSalvar(camposRef.current)
  }

  function aoMudarCidadeAssinatura(valor: string): void {
    atualizar({ ...camposRef.current, cidadeAssinatura: valor, cidadeAssinaturaTocada: true })
  }

  function aoSairCidadeAssinatura(): void {
    const mensagem = camposRef.current.cidadeAssinatura === '' ? MSG_CAMPO_OBRIGATORIO : null
    setErros((e) => ({ ...e, cidadeAssinatura: mensagem ?? undefined }))
    if (mensagem) return
    tentarSalvar(camposRef.current)
  }

  function aoMudarRecebimentoTipo(tipo: TipoRecebimento): void {
    atualizar({ ...camposRef.current, recebimentoTipo: tipo })
    setErros((e) => ({ ...e, recebimentoTipo: undefined }))
    tentarSalvar(camposRef.current)
  }

  function aoMudarCampoRecebimento(
    campo: 'pixChave' | 'contaBanco' | 'contaAgencia' | 'contaConta' | 'contaTitular',
    valor: string,
  ): void {
    atualizar({ ...camposRef.current, [campo]: valor })
  }

  function aoSairCampoRecebimento(
    campo: 'pixChave' | 'contaBanco' | 'contaAgencia' | 'contaConta' | 'contaTitular',
  ): void {
    const mensagem = erroRecebimento(camposRef.current, campo)
    setErros((e) => ({ ...e, [campo]: mensagem ?? undefined }))
    if (mensagem) return
    tentarSalvar(camposRef.current)
  }

  return {
    campos,
    erros,
    mostrarSalvo,
    completo,
    aoMudarTemSegundoDono,
    aoMudarLocador,
    aoSairLocador,
    aoMudarEndereco,
    aoSairEndereco,
    aoMudarCidadeAssinatura,
    aoSairCidadeAssinatura,
    aoMudarRecebimentoTipo,
    aoMudarCampoRecebimento,
    aoSairCampoRecebimento,
  }
}

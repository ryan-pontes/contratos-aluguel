/**
 * Passo 4 do assistente — garantia, em 2 telas na mesma rota `#/contrato/garantia`
 * (`docs/UX.md` §5; `ui/navegacao.ts` registra uma rota só para o passo, as 2 telas são estado
 * local). Trocar o tipo depois de preencher dados pede confirmação antes de descartar
 * (decisão do coordenador). O título passado a `Layout` muda entre 4a/4b — `useFocoDeRota` já
 * refoca o `<h1>` a cada troca de `titulo` (`usarFocoDeRota.ts`), o mesmo mecanismo que já move
 * o foco ao trocar de passo/rota, sem precisar de um `useEffect` de foco próprio aqui.
 */
import { useEffect, useRef, useState } from 'react'
import { fiadorSchema } from '../../../armazenamento/esquema'
import DialogoConfirmacao from '../../componentes/DialogoConfirmacao'
import Layout from '../../componentes/Layout'
import type { EnderecoCampos } from '../../componentes/enderecoCampos'
import { erroDoCampoEndereco } from '../../componentes/enderecoCampos'
import { erroDoCampoPessoa, type PessoaCampos } from '../../componentes/pessoaCampos'
import { formatarCentavos } from '../../mascaras'
import { navegarPara } from '../../navegacao'
import { MSG_CAMPO_OBRIGATORIO } from '../../validacaoCampos'
import { useStore } from '../../useStore'
import CabecalhoPassos from './CabecalhoPassos'
import {
  erroDoCampoFiador,
  fiadorCamposVazios,
  fiadorCandidato,
  fiadorParaCampos,
  fiadorValido,
  fiadorVazio,
  precisaDeConjuge,
  type FiadorCampos,
  type ErrosFiador,
} from './fiadorCampos'
import {
  caucaoExcedeLimite,
  mensagemCaucaoExcedida,
  tituloDoTipoDeGarantia,
  type TipoGarantia,
} from './garantiaCampos'
import Passo4aEscolhaGarantia from './Passo4aEscolhaGarantia'
import Passo4bDadosGarantia from './Passo4bDadosGarantia'
import { avancarPasso, mesclarDadosRascunho, rascunhoOuNovo } from './rascunhoAssistente'
import { useGuardaDePasso } from './useGuardaDePasso'

const CAMPOS_PESSOA = ['genero', 'nome', 'estadoCivil', 'profissao', 'rg', 'cpf'] as const
const CAMPOS_ENDERECO = [
  'cep',
  'logradouro',
  'numero',
  'complemento',
  'bairro',
  'cidade',
  'uf',
] as const

type Tela = '4a' | '4b'

export default function Passo4Garantia() {
  const store = useStore()
  const rascunho = rascunhoOuNovo(store)
  const precisaRedirecionar = useGuardaDePasso(4, rascunho.dados)
  const garantiaExistente = rascunho.dados.garantia

  const [tela, setTela] = useState<Tela>(garantiaExistente ? '4b' : '4a')
  const [tipoAtivo, setTipoAtivo] = useState<TipoGarantia | null>(garantiaExistente?.tipo ?? null)
  const [tipoSelecionado, setTipoSelecionado] = useState<TipoGarantia | null>(
    garantiaExistente?.tipo ?? store.padroes?.garantiaHabitual ?? null,
  )
  const [erroEscolha, setErroEscolha] = useState<string | undefined>(undefined)

  const [fiadorCampos, setFiadorCampos] = useState<FiadorCampos>(() =>
    garantiaExistente?.tipo === 'fiador'
      ? fiadorParaCampos(garantiaExistente.fiador)
      : fiadorCamposVazios(),
  )
  const [errosFiador, setErrosFiador] = useState<ErrosFiador>({ pessoa: {}, endereco: {} })
  // Leitura síncrona dentro do mesmo handler (card/seleção chama `aoMudarCampo...` e
  // `aoSairCampo...` em sequência, no mesmo evento, antes do re-render aplicar o `setFiadorCampos`
  // anterior) — mesmo padrão de `useRascunhoPadroes.ts`.
  const fiadorCamposRef = useRef(fiadorCampos)

  const [caucaoValorCentavos, setCaucaoValorCentavos] = useState<number>(
    garantiaExistente?.tipo === 'caucao' ? garantiaExistente.valorCentavos : 0,
  )
  const [erroCaucao, setErroCaucao] = useState<string | undefined>(undefined)

  const [confirmandoTroca, setConfirmandoTroca] = useState(false)
  const [novoTipoPendente, setNovoTipoPendente] = useState<TipoGarantia | null>(null)
  const [tentativaValidacao, setTentativaValidacao] = useState(0)
  const refConteudo = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (tentativaValidacao === 0) return
    refConteudo.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [tentativaValidacao])

  if (precisaRedirecionar) return null

  const aluguelCentavos = rascunho.dados.aluguelCentavos ?? 0

  function dadosPreenchidos(tipo: TipoGarantia): boolean {
    if (tipo === 'fiador') return !fiadorVazio(fiadorCamposRef.current)
    if (tipo === 'caucao') return caucaoValorCentavos > 0
    return false
  }

  function limparDadosDoTipo(tipo: TipoGarantia): void {
    if (tipo === 'fiador') {
      const vazio = fiadorCamposVazios()
      fiadorCamposRef.current = vazio
      setFiadorCampos(vazio)
      setErrosFiador({ pessoa: {}, endereco: {} })
    }
    if (tipo === 'caucao') {
      setCaucaoValorCentavos(0)
      setErroCaucao(undefined)
    }
  }

  function irPara4b(tipo: TipoGarantia): void {
    if (tipo !== tipoAtivo && tipoAtivo !== null) limparDadosDoTipo(tipoAtivo)
    setTipoAtivo(tipo)
    setTela('4b')
  }

  function aoContinuar4a(): void {
    setTentativaValidacao((t) => t + 1)
    if (tipoSelecionado === null) {
      setErroEscolha(MSG_CAMPO_OBRIGATORIO)
      return
    }
    setErroEscolha(undefined)
    if (tipoAtivo !== null && tipoSelecionado !== tipoAtivo && dadosPreenchidos(tipoAtivo)) {
      setNovoTipoPendente(tipoSelecionado)
      setConfirmandoTroca(true)
      return
    }
    irPara4b(tipoSelecionado)
  }

  function atualizarFiadorCampos(proximo: FiadorCampos): void {
    fiadorCamposRef.current = proximo
    setFiadorCampos(proximo)
  }

  function aoMudarCampoPessoaFiador<K extends keyof PessoaCampos>(
    campo: K,
    valor: PessoaCampos[K],
  ): void {
    const atual = fiadorCamposRef.current
    atualizarFiadorCampos({ ...atual, pessoa: { ...atual.pessoa, [campo]: valor } })
  }

  function autosalvarFiadorSeValido(proximo: FiadorCampos): void {
    const resultado = fiadorSchema.safeParse(fiadorCandidato(proximo))
    if (resultado.success) {
      mesclarDadosRascunho(store, { garantia: { tipo: 'fiador', fiador: resultado.data } })
    }
  }

  function aoSairCampoPessoaFiador(campo: keyof PessoaCampos): void {
    const atual = fiadorCamposRef.current
    const erro = erroDoCampoPessoa(atual.pessoa, campo)
    setErrosFiador((e) => ({ ...e, pessoa: { ...e.pessoa, [campo]: erro ?? undefined } }))
    autosalvarFiadorSeValido(atual)
  }

  function aoMudarCampoEnderecoFiador<K extends keyof EnderecoCampos>(
    campo: K,
    valor: EnderecoCampos[K],
  ): void {
    const atual = fiadorCamposRef.current
    atualizarFiadorCampos({ ...atual, endereco: { ...atual.endereco, [campo]: valor } })
  }

  function aoSairCampoEnderecoFiador(campo: keyof EnderecoCampos): void {
    const atual = fiadorCamposRef.current
    const erro = erroDoCampoEndereco(atual.endereco, campo)
    setErrosFiador((e) => ({ ...e, endereco: { ...e.endereco, [campo]: erro ?? undefined } }))
    autosalvarFiadorSeValido(atual)
  }

  function aoMudarConjugeNome(valor: string): void {
    atualizarFiadorCampos({ ...fiadorCamposRef.current, conjugeNome: valor })
  }
  function aoSairConjugeNome(): void {
    const atual = fiadorCamposRef.current
    setErrosFiador((e) => ({
      ...e,
      conjugeNome: erroDoCampoFiador(atual, 'conjugeNome') ?? undefined,
    }))
    autosalvarFiadorSeValido(atual)
  }
  function aoMudarConjugeCpf(valor: string): void {
    atualizarFiadorCampos({ ...fiadorCamposRef.current, conjugeCpf: valor })
  }
  function aoSairConjugeCpf(): void {
    const atual = fiadorCamposRef.current
    setErrosFiador((e) => ({
      ...e,
      conjugeCpf: erroDoCampoFiador(atual, 'conjugeCpf') ?? undefined,
    }))
    autosalvarFiadorSeValido(atual)
  }

  function aoMudarCaucao(centavos: number): void {
    setCaucaoValorCentavos(centavos)
  }

  function aoSairCaucao(valor: number = caucaoValorCentavos): void {
    const excede = caucaoExcedeLimite(valor, rascunho.dados, store.meusDados)
    setErroCaucao(excede ? mensagemCaucaoExcedida(aluguelCentavos, formatarCentavos) : undefined)
    if (!excede && valor > 0) {
      mesclarDadosRascunho(store, { garantia: { tipo: 'caucao', valorCentavos: valor } })
    }
  }

  function aoContinuar4b(): void {
    setTentativaValidacao((t) => t + 1)

    if (tipoAtivo === 'fiador') {
      const atual = fiadorCamposRef.current
      const novosErros: ErrosFiador = { pessoa: {}, endereco: {} }
      for (const campo of CAMPOS_PESSOA) {
        novosErros.pessoa[campo] = erroDoCampoPessoa(atual.pessoa, campo) ?? undefined
      }
      for (const campo of CAMPOS_ENDERECO) {
        novosErros.endereco[campo] = erroDoCampoEndereco(atual.endereco, campo) ?? undefined
      }
      if (precisaDeConjuge(atual.pessoa)) {
        novosErros.conjugeNome = erroDoCampoFiador(atual, 'conjugeNome') ?? undefined
        novosErros.conjugeCpf = erroDoCampoFiador(atual, 'conjugeCpf') ?? undefined
      }
      setErrosFiador(novosErros)
      if (!fiadorValido(atual)) return

      const fiador = fiadorSchema.parse(fiadorCandidato(atual))
      avancarPasso(store, 5, { garantia: { tipo: 'fiador', fiador } })
      navegarPara('contrato/conferir')
      return
    }

    if (tipoAtivo === 'caucao') {
      if (caucaoValorCentavos <= 0) {
        setErroCaucao(MSG_CAMPO_OBRIGATORIO)
        return
      }
      const excede = caucaoExcedeLimite(caucaoValorCentavos, rascunho.dados, store.meusDados)
      if (excede) {
        setErroCaucao(mensagemCaucaoExcedida(aluguelCentavos, formatarCentavos))
        return
      }
      avancarPasso(store, 5, { garantia: { tipo: 'caucao', valorCentavos: caucaoValorCentavos } })
      navegarPara('contrato/conferir')
      return
    }

    if (tipoAtivo === 'antecipado' || tipoAtivo === 'nenhuma') {
      avancarPasso(store, 5, { garantia: { tipo: tipoAtivo } })
      navegarPara('contrato/conferir')
    }
  }

  const titulo =
    tela === '4a' ? 'Como vai funcionar a garantia?' : tituloDoTipoDeGarantia(tipoAtivo!)

  return (
    <Layout titulo={titulo} mostrarVoltar={false}>
      <CabecalhoPassos passoAtual={4} />
      <div ref={refConteudo}>
        {tela === '4a' ? (
          <Passo4aEscolhaGarantia
            tipoSelecionado={tipoSelecionado}
            erro={erroEscolha}
            aoSelecionar={(tipo) => {
              setTipoSelecionado(tipo)
              setErroEscolha(undefined)
            }}
            aoContinuar={aoContinuar4a}
            aoVoltar={() => navegarPara('contrato/datas-valores')}
          />
        ) : (
          <Passo4bDadosGarantia
            tipo={tipoAtivo as TipoGarantia}
            aluguelCentavos={aluguelCentavos}
            fiadorCampos={fiadorCampos}
            errosFiador={errosFiador}
            aoMudarCampoPessoaFiador={aoMudarCampoPessoaFiador}
            aoSairCampoPessoaFiador={aoSairCampoPessoaFiador}
            aoMudarCampoEnderecoFiador={aoMudarCampoEnderecoFiador}
            aoSairCampoEnderecoFiador={aoSairCampoEnderecoFiador}
            aoMudarConjugeNome={aoMudarConjugeNome}
            aoSairConjugeNome={aoSairConjugeNome}
            aoMudarConjugeCpf={aoMudarConjugeCpf}
            aoSairConjugeCpf={aoSairConjugeCpf}
            caucaoValorCentavos={caucaoValorCentavos}
            erroCaucao={erroCaucao}
            aoMudarCaucao={aoMudarCaucao}
            aoSairCaucao={aoSairCaucao}
            aoVoltar={() => setTela('4a')}
            aoContinuar={aoContinuar4b}
          />
        )}
      </div>

      <DialogoConfirmacao
        aberto={confirmandoTroca}
        titulo="Trocar o tipo de garantia vai apagar os dados já preenchidos. Quer continuar?"
        textoConfirmar="Trocar"
        destrutivo
        aoConfirmar={() => {
          setConfirmandoTroca(false)
          if (novoTipoPendente) irPara4b(novoTipoPendente)
          setNovoTipoPendente(null)
        }}
        aoCancelar={() => {
          setConfirmandoTroca(false)
          setNovoTipoPendente(null)
        }}
      />
    </Layout>
  )
}

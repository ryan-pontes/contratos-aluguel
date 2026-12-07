/**
 * Tela "Meus imóveis" (`docs/UX.md` §3) — lista + cadastro em 2 telas (Adicionar1/Adicionar2,
 * sem rota própria: estado de view dentro desta página, como o resto do app faz para o
 * assistente dentro de uma única rota por passo seria desnecessário aqui — só 1 rota registrada
 * em `ui/navegacao.ts` para "imoveis"). Editar reabre as mesmas 2 telas pré-preenchidas.
 *
 * Primeiro preenchimento guiado (`docs/UX.md` §1: Meus dados → Imóveis → Home): quem chega
 * aqui com a lista vazia (vindo do fluxo guiado de `MeusDados.tsx`) vai para a Home ao salvar o
 * primeiro imóvel; quem já tinha imóveis volta para a lista, como numa tela de gestão comum.
 */
import { useRef, useState } from 'react'
import Layout from '../../componentes/Layout'
import type { EnderecoCampos } from '../../componentes/enderecoCampos'
import { erroDoCampoEndereco } from '../../componentes/enderecoCampos'
import { imovelSchema, type Imovel, type StatusConta } from '../../../armazenamento/esquema'
import { navegarPara } from '../../navegacao'
import { salvarImoveis, useStore } from '../../useStore'
import { consumirRetornoAoAssistente } from '../Assistente/retornoAposImovel'
import Adicionar1 from './Adicionar1'
import Adicionar2 from './Adicionar2'
import Lista from './Lista'
import {
  camposVazios,
  contasPadrao,
  erroDoCampoImovel,
  imovelCandidato,
  imovelParaCampos,
  tela1Valida,
  tela2Valida,
  type CamposImovel,
  type ErrosImovel,
} from './imovelCampos'

type Visao = 'lista' | 'adicionar1' | 'adicionar2'

const CAMPOS_TELA2 = [
  'quartos',
  'banheiros',
  'cozinha',
  'sala',
  'vagaGaragem',
  'aluguelReferenciaCentavos',
] as const

export default function Imoveis() {
  const store = useStore()
  const [visao, setVisao] = useState<Visao>('lista')
  const [draft, setDraft] = useState<CamposImovel>(camposVazios())
  const [erros, setErros] = useState<ErrosImovel>({ endereco: {} })
  const [editingId, setEditingId] = useState<string | null>(null)
  const [tentativaValidacao, setTentativaValidacao] = useState(0)
  const modoGuiadoRef = useRef(store.imoveis.length === 0)

  function aoAdicionar(): void {
    setDraft(camposVazios())
    setErros({ endereco: {} })
    setEditingId(null)
    setTentativaValidacao(0)
    setVisao('adicionar1')
  }

  function aoEditar(id: string): void {
    const imovel = store.imoveis.find((i) => i.id === id)
    if (!imovel) return
    setDraft(imovelParaCampos(imovel))
    setErros({ endereco: {} })
    setEditingId(id)
    setTentativaValidacao(0)
    setVisao('adicionar1')
  }

  function aoRemover(id: string): void {
    salvarImoveis(
      store,
      store.imoveis.filter((imovel) => imovel.id !== id),
    )
  }

  function aoMudarCampo<K extends keyof CamposImovel>(campo: K, valor: CamposImovel[K]): void {
    setDraft((d) => {
      const proximo = { ...d, [campo]: valor }
      if (campo === 'tipo' && valor !== null) {
        proximo.contas = contasPadrao(valor as 'casa' | 'kitnet')
      }
      return proximo
    })
  }

  function aoMudarEndereco<K extends keyof EnderecoCampos>(
    campo: K,
    valor: EnderecoCampos[K],
  ): void {
    setDraft((d) => ({ ...d, endereco: { ...d.endereco, [campo]: valor } }))
  }

  function aoSairEndereco(campo: keyof EnderecoCampos): void {
    const mensagem = erroDoCampoEndereco(draft.endereco, campo)
    setErros((e) => ({ ...e, endereco: { ...e.endereco, [campo]: mensagem ?? undefined } }))
  }

  function aoMudarConta(conta: keyof CamposImovel['contas'], valor: StatusConta): void {
    setDraft((d) => ({ ...d, contas: { ...d.contas, [conta]: valor } }))
  }

  function aoContinuarTela1(): void {
    setTentativaValidacao((t) => t + 1)
    const errosEndereco: typeof erros.endereco = {}
    for (const campo of Object.keys(draft.endereco) as (keyof EnderecoCampos)[]) {
      const mensagem = erroDoCampoEndereco(draft.endereco, campo)
      if (mensagem) errosEndereco[campo] = mensagem
    }
    setErros((e) => ({
      ...e,
      tipo: erroDoCampoImovel(draft, 'tipo') ?? undefined,
      identificacaoUnidade: erroDoCampoImovel(draft, 'identificacaoUnidade') ?? undefined,
      endereco: errosEndereco,
    }))
    if (tela1Valida(draft)) setVisao('adicionar2')
  }

  function aoSalvarTela2(): void {
    setTentativaValidacao((t) => t + 1)
    setErros((e) => {
      const novosErros = { ...e }
      for (const campo of CAMPOS_TELA2) {
        novosErros[campo] = erroDoCampoImovel(draft, campo) ?? undefined
      }
      return novosErros
    })
    if (!tela2Valida(draft)) return

    const dados = imovelSchema.omit({ id: true }).parse(imovelCandidato(draft))
    const imoveisAtualizados: Imovel[] = editingId
      ? store.imoveis.map((i) => (i.id === editingId ? { ...dados, id: editingId } : i))
      : [...store.imoveis, { ...dados, id: crypto.randomUUID() }]

    salvarImoveis(store, imoveisAtualizados)

    if (consumirRetornoAoAssistente()) {
      navegarPara('contrato/imovel')
      return
    }

    if (modoGuiadoRef.current && editingId === null) {
      navegarPara('home')
      return
    }
    setVisao('lista')
  }

  const titulo =
    visao === 'lista'
      ? 'Meus imóveis'
      : editingId
        ? 'Editar imóvel'
        : visao === 'adicionar1'
          ? 'Qual é o imóvel'
          : 'Detalhes e aluguel'

  return (
    <Layout titulo={titulo}>
      {visao === 'lista' && (
        <Lista
          imoveis={store.imoveis}
          aoAdicionar={aoAdicionar}
          aoEditar={aoEditar}
          aoRemover={aoRemover}
        />
      )}
      {visao === 'adicionar1' && (
        <Adicionar1
          valor={draft}
          erros={erros}
          tentativaValidacao={tentativaValidacao}
          aoMudarCampo={aoMudarCampo}
          aoMudarEndereco={aoMudarEndereco}
          aoSairEndereco={aoSairEndereco}
          aoContinuar={aoContinuarTela1}
          aoCancelar={() => setVisao('lista')}
        />
      )}
      {visao === 'adicionar2' && (
        <Adicionar2
          valor={draft}
          erros={erros}
          tentativaValidacao={tentativaValidacao}
          aoMudarCampo={aoMudarCampo}
          aoMudarConta={aoMudarConta}
          aoVoltar={() => setVisao('adicionar1')}
          aoSalvar={aoSalvarTela2}
        />
      )}
    </Layout>
  )
}

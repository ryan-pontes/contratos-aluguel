/**
 * Passo 1 do assistente — "Qual imóvel você vai alugar?" (`docs/UX.md` §4). Pré-requisitos
 * (decisão do coordenador, ponto 9): sem "Meus dados" ou sem imóvel cadastrado, mostra o estado
 * vazio certo em vez do formulário. Escolher o imóvel já grava o patch inteiro no rascunho
 * (`construirPatchImovel`) — não espera o "Continuar" para isso, mas só avança passo no clique.
 */
import { useEffect, useRef, useState } from 'react'
import Botao from '../../componentes/Botao'
import EscolhaEmCartoes, { type OpcaoCartao } from '../../componentes/EscolhaEmCartoes'
import EstadoVazio from '../../componentes/EstadoVazio'
import Layout from '../../componentes/Layout'
import { formatarCentavos } from '../../mascaras'
import { navegarPara } from '../../navegacao'
import { MSG_CAMPO_OBRIGATORIO } from '../../validacaoCampos'
import { useStore } from '../../useStore'
import type { Imovel } from '../../../armazenamento/esquema'
import CabecalhoPassos from './CabecalhoPassos'
import { construirPatchImovel } from './patchImovel'
import { avancarPasso, mesclarDadosRascunho } from './rascunhoAssistente'
import { consumirRetornoAConferir } from './retornoAConferir'
import { marcarRetornoAoAssistente } from './retornoAposImovel'

function enderecoCurto(imovel: Imovel): string {
  const base = `${imovel.endereco.logradouro}, ${imovel.endereco.numero}`
  return imovel.tipo === 'kitnet' && imovel.identificacaoUnidade
    ? `${base} — ${imovel.identificacaoUnidade}`
    : base
}

function opcaoDoImovel(imovel: Imovel): OpcaoCartao {
  return {
    valor: imovel.id,
    rotulo: enderecoCurto(imovel),
    descricao: `${imovel.tipo === 'casa' ? 'Casa' : 'Kitnet'} · aluguel de referência R$ ${formatarCentavos(imovel.aluguelReferenciaCentavos)}`,
  }
}

export default function Passo1Imovel() {
  const store = useStore()
  const refConteudo = useRef<HTMLDivElement>(null)
  const [tentativaValidacao, setTentativaValidacao] = useState(0)
  const [erro, setErro] = useState<string | undefined>(undefined)

  const imovelJaEscolhido = store.rascunho?.dados.imovel?.id
  const [escolhidoId, setEscolhidoId] = useState<string | null>(
    () => imovelJaEscolhido ?? (store.imoveis.length === 1 ? store.imoveis[0].id : null),
  )
  const [mostrarEscolha, setMostrarEscolha] = useState(store.imoveis.length !== 1)

  useEffect(() => {
    if (tentativaValidacao === 0) return
    refConteudo.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  }, [tentativaValidacao])

  if (!store.meusDados) {
    return (
      <Layout titulo="Qual imóvel você vai alugar?" mostrarVoltar={false}>
        <CabecalhoPassos passoAtual={1} />
        <EstadoVazio
          titulo="Finalize seu cadastro primeiro"
          texto="Para montar um contrato, precisamos primeiro de 'Meus dados'."
          textoAcao="Ir para Meus dados"
          aoAcionar={() => navegarPara('meus-dados')}
        />
      </Layout>
    )
  }

  if (store.imoveis.length === 0) {
    return (
      <Layout titulo="Qual imóvel você vai alugar?" mostrarVoltar={false}>
        <CabecalhoPassos passoAtual={1} />
        <EstadoVazio
          titulo="Nenhum imóvel cadastrado ainda"
          texto="Cadastre seu primeiro imóvel para poder gerar contratos."
          textoAcao="Cadastrar primeiro imóvel"
          aoAcionar={() => {
            marcarRetornoAoAssistente()
            navegarPara('imoveis')
          }}
        />
      </Layout>
    )
  }

  function aoEscolher(id: string): void {
    setEscolhidoId(id)
    setErro(undefined)
  }

  function aoContinuar(): void {
    setTentativaValidacao((t) => t + 1)
    if (escolhidoId === null) {
      setErro(MSG_CAMPO_OBRIGATORIO)
      return
    }
    const imovel = store.imoveis.find((i) => i.id === escolhidoId)
    if (!imovel) return
    const patch = construirPatchImovel(imovel, store.padroes, store.meusDados)

    if (consumirRetornoAConferir()) {
      mesclarDadosRascunho(store, patch)
      navegarPara('contrato/conferir')
      return
    }
    avancarPasso(store, 2, patch)
    navegarPara('contrato/inquilino')
  }

  const imovelSelecionado = store.imoveis.find((i) => i.id === escolhidoId)

  return (
    <Layout titulo="Qual imóvel você vai alugar?" mostrarVoltar={false}>
      <CabecalhoPassos passoAtual={1} />
      <div ref={refConteudo} className="flex flex-col gap-6">
        {!mostrarEscolha && imovelSelecionado ? (
          <div className="border-border bg-surface flex flex-wrap items-center justify-between gap-4 rounded-lg border px-[16px] py-4 sm:p-6">
            <div>
              <p className="text-lg font-semibold">{enderecoCurto(imovelSelecionado)}</p>
              <p className="text-text-muted text-base">
                Aluguel de referência: R${' '}
                {formatarCentavos(imovelSelecionado.aluguelReferenciaCentavos)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setMostrarEscolha(true)}
              className="text-accent focus-visible:ring-accent-hover focus-visible:ring-offset-bg inline-flex min-h-12 shrink-0 items-center rounded-sm px-2 font-semibold underline focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              Trocar
            </button>
          </div>
        ) : (
          <EscolhaEmCartoes
            rotulo="Imóvel"
            rotuloOculto
            opcoes={store.imoveis.map(opcaoDoImovel)}
            valorSelecionado={escolhidoId}
            aoSelecionar={aoEscolher}
            erro={erro}
          />
        )}

        <Botao variante="primario" onClick={aoContinuar}>
          Continuar
        </Botao>
      </div>
    </Layout>
  )
}

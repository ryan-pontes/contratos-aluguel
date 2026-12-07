/**
 * Passo 5 do assistente — conferência (`docs/UX.md` §6). Monta o contrato completo (rascunho +
 * retrato de "Meus dados"), valida com `contratoDadosSchema` e roda `gerarContrato` — qualquer
 * falha vira aviso com "Corrigir" apontando o passo certo (decisão do coordenador; RF-04).
 * "Regras deste contrato" e "Testemunhas" são blocos recolhidos só desta tela (sem rota própria,
 * decisão do coordenador — ver desvio registrado no fechamento da story).
 */
import { useEffect, useRef, useState } from 'react'
import {
  contratoDadosSchema,
  ufSchema,
  type RegraOpcional,
  type Testemunha,
} from '../../../armazenamento/esquema'
import { montarEntrada } from '../../../conteudo/adaptador'
import { gerarContrato } from '../../../dominio/motor/verificar'
import type { ContratoResolvido } from '../../../dominio/motor/tipos'
import Aviso from '../../componentes/Aviso'
import Botao from '../../componentes/Botao'
import CampoMascarado from '../../componentes/CampoMascarado'
import CampoTexto from '../../componentes/CampoTexto'
import BlocoRecolhido from '../../componentes/BlocoRecolhido'
import PerguntaRegraOpcional from '../../componentes/PerguntaRegraOpcional'
import Selecao from '../../componentes/Selecao'
import Layout from '../../componentes/Layout'
import TextoDoContrato from '../../contrato/TextoDoContrato'
import { navegarPara, type NomeRota } from '../../navegacao'
import { useStore } from '../../useStore'
import { avisosDeValidacao } from './avisosConferencia'
import CabecalhoPassos from './CabecalhoPassos'
import {
  erroDoCampoRegras,
  erroDoCampoTestemunha,
  regrasCamposDoRascunho,
  regrasCandidato,
  regrasValidas,
  resumoRegras,
  resumoTestemunhas,
  testemunhaCamposVazia,
  testemunhasCamposDoRascunho,
  todasTestemunhasValidas,
  MAX_TESTEMUNHAS,
  type ErrosRegras,
  type ErrosTestemunha,
  type RegrasCampos,
  type TestemunhaCampos,
} from './regrasTestemunhasCampos'
import {
  avancarPasso,
  dadosParaGerar,
  mesclarDadosRascunho,
  rascunhoOuNovo,
} from './rascunhoAssistente'
import { marcarRetornoAConferir } from './retornoAConferir'
import {
  resumoDatasValores,
  resumoGarantia,
  resumoImovel,
  resumoInquilino,
} from './resumoConferencia'
import { useGuardaDePasso } from './useGuardaDePasso'

const OPCOES_UF = ufSchema.options.map((uf) => ({ valor: uf, rotulo: uf }))

interface BlocoResumoProps {
  titulo: string
  texto: string
  aoCorrigir: () => void
}

function BlocoResumo({ titulo, texto, aoCorrigir }: BlocoResumoProps) {
  return (
    // Título e "Corrigir" dividem a linha de cima; o resumo vem embaixo, na largura toda. Lado a
    // lado com o texto, a letra grande espremia o resumo em uma palavra por linha.
    <div className="border-border bg-surface flex flex-col rounded-lg border px-[16px] py-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <h2 className="text-md font-semibold">{titulo}</h2>
        <BotaoCorrigir aoCorrigir={aoCorrigir} />
      </div>
      <p className="text-text-muted text-base">{texto}</p>
    </div>
  )
}

function BotaoCorrigir({ aoCorrigir }: { aoCorrigir: () => void }) {
  return (
    <button
      type="button"
      onClick={aoCorrigir}
      className="text-accent focus-visible:ring-accent-hover focus-visible:ring-offset-bg inline-flex min-h-12 shrink-0 items-center rounded-sm px-1 font-semibold underline focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
    >
      Corrigir
    </button>
  )
}

interface PreviaContratoProps {
  aberto: boolean
  aoFechar: () => void
  contrato: ContratoResolvido | null
  linhasDeAssinatura: { papel: string; nome: string; cpf: string }[]
}

function PreviaContrato({ aberto, aoFechar, contrato, linhasDeAssinatura }: PreviaContratoProps) {
  const refDialogo = useRef<HTMLDialogElement>(null)
  const refElementoQueAbriu = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const dialogo = refDialogo.current
    if (!dialogo) return

    if (aberto && !dialogo.open) {
      refElementoQueAbriu.current = document.activeElement as HTMLElement | null
      if (typeof dialogo.showModal === 'function') {
        dialogo.showModal()
      } else {
        dialogo.setAttribute('open', '')
      }
    } else if (!aberto && dialogo.open) {
      if (typeof dialogo.close === 'function') {
        dialogo.close()
      } else {
        dialogo.removeAttribute('open')
        refElementoQueAbriu.current?.focus()
      }
    }
  }, [aberto])

  return (
    <dialog
      ref={refDialogo}
      aria-label="Prévia do contrato"
      // No celular a prévia ocupa a tela quase toda (16px de margem, em px para não encolher com
      // a letra grande); a partir de 640px volta a ser uma janela de até 85% da altura.
      className="border-border bg-bg text-text m-auto h-[calc(100dvh-32px)] max-h-none w-[calc(100%-32px)] max-w-3xl flex-col overflow-hidden rounded-lg border-[1.5px] p-0 backdrop:bg-black/40 open:flex sm:h-auto sm:max-h-[85vh]"
      onCancel={(evento) => {
        evento.preventDefault()
        aoFechar()
      }}
      onClose={() => {
        refElementoQueAbriu.current?.focus()
      }}
    >
      {contrato && (
        <>
          {/* Região rolável própria e focável: `showModal()` foca o primeiro elemento focável;
              se fosse o botão do rodapé, a prévia abriria rolada até o fim do contrato. */}
          <div
            role="region"
            aria-label="Texto do contrato"
            tabIndex={0}
            className="focus-visible:ring-accent-hover min-h-0 flex-1 overflow-y-auto p-4 focus-visible:ring-3 focus-visible:outline-none focus-visible:ring-inset sm:p-6"
          >
            <TextoDoContrato contrato={contrato} linhasDeAssinatura={linhasDeAssinatura} />
          </div>
          <div className="border-border flex shrink-0 justify-end border-t p-4">
            <Botao variante="secundario" onClick={aoFechar}>
              Voltar à conferência
            </Botao>
          </div>
        </>
      )}
    </dialog>
  )
}

export default function Passo5Conferir() {
  const store = useStore()
  const rascunho = rascunhoOuNovo(store)
  const precisaRedirecionar = useGuardaDePasso(5, rascunho.dados)

  const [regras, setRegras] = useState<RegrasCampos>(() =>
    regrasCamposDoRascunho(rascunho.dados.regrasEfetivas),
  )
  const [errosRegras, setErrosRegras] = useState<ErrosRegras>({})
  const [regrasAbertas, setRegrasAbertas] = useState(false)

  const [testemunhas, setTestemunhas] = useState<TestemunhaCampos[]>(() =>
    testemunhasCamposDoRascunho(rascunho.dados.testemunhas),
  )
  const [errosTestemunhas, setErrosTestemunhas] = useState<ErrosTestemunha[]>([])
  const [testemunhasAbertas, setTestemunhasAbertas] = useState(false)

  const [previaAberta, setPreviaAberta] = useState(false)

  if (precisaRedirecionar) return null

  function aoCorrigir(rota: NomeRota): void {
    marcarRetornoAConferir()
    navegarPara(rota)
  }

  // ---- Regras deste contrato ----
  function aoMudarCampoRegras<K extends keyof RegrasCampos>(
    campo: K,
    valor: RegrasCampos[K],
  ): void {
    setRegras((r) => ({ ...r, [campo]: valor }))
  }

  function aoSairCampoRegras(campo: keyof RegrasCampos, proximo: RegrasCampos = regras): void {
    setErrosRegras((e) => ({ ...e, [campo]: erroDoCampoRegras(proximo, campo) ?? undefined }))
    if (regrasValidas(proximo)) {
      mesclarDadosRascunho(store, { regrasEfetivas: regrasEfetivasParaSchema(proximo) })
    }
  }

  // ---- Testemunhas ----
  function autosalvarTestemunhasSeValidas(lista: TestemunhaCampos[]): void {
    if (!todasTestemunhasValidas(lista)) return
    const validadas: Testemunha[] = lista.map((t) => ({ nome: t.nome, cpf: t.cpf }))
    mesclarDadosRascunho(store, { testemunhas: validadas })
  }

  function aoAdicionarTestemunha(): void {
    if (testemunhas.length >= MAX_TESTEMUNHAS) return
    setTestemunhas((t) => [...t, testemunhaCamposVazia()])
  }

  function aoRemoverTestemunha(indice: number): void {
    const proxima = testemunhas.filter((_, i) => i !== indice)
    setTestemunhas(proxima)
    setErrosTestemunhas((e) => e.filter((_, i) => i !== indice))
    autosalvarTestemunhasSeValidas(proxima)
  }

  function aoMudarCampoTestemunha(
    indice: number,
    campo: keyof TestemunhaCampos,
    valor: string,
  ): void {
    setTestemunhas((lista) => lista.map((t, i) => (i === indice ? { ...t, [campo]: valor } : t)))
  }

  function aoSairCampoTestemunha(indice: number, campo: keyof TestemunhaCampos): void {
    const atual = testemunhas[indice]
    const mensagem = erroDoCampoTestemunha(atual, campo)
    setErrosTestemunhas((e) => {
      const proxima = [...e]
      proxima[indice] = { ...proxima[indice], [campo]: mensagem ?? undefined }
      return proxima
    })
    autosalvarTestemunhasSeValidas(testemunhas)
  }

  // ---- Validação completa + motor ----
  const dadosCompletos = {
    ...dadosParaGerar(rascunho.dados),
    meusDados: store.meusDados ?? undefined,
  }
  const validacao = contratoDadosSchema.safeParse(dadosCompletos)

  let contratoResolvido: ContratoResolvido | null = null
  let linhasDeAssinatura: { papel: string; nome: string; cpf: string }[] = []
  let avisoMotor: string | null = null
  const avisos = validacao.success ? [] : avisosDeValidacao(validacao.error.issues)

  if (validacao.success) {
    const montado = montarEntrada(validacao.data)
    const resultadoMotor = gerarContrato(montado.entrada)
    if (resultadoMotor.status === 'ok') {
      contratoResolvido = resultadoMotor.valor
      linhasDeAssinatura = montado.linhasDeAssinatura
    } else {
      avisoMotor =
        'Não foi possível montar o contrato. Confira os dados preenchidos nos passos anteriores.'
    }
  }

  const podeGerar = avisos.length === 0 && avisoMotor === null && contratoResolvido !== null

  function aoGerar(): void {
    if (!podeGerar) return
    avancarPasso(store, 6, { meusDados: store.meusDados ?? undefined })
    navegarPara('contrato/gerar')
  }

  const imovel = rascunho.dados.imovel
  const inquilino = rascunho.dados.inquilino
  const garantia = rascunho.dados.garantia
  const aluguelCentavos = rascunho.dados.aluguelCentavos ?? 0

  return (
    <Layout titulo="Conferir contrato" mostrarVoltar={false}>
      <CabecalhoPassos passoAtual={5} />
      <div className="flex flex-col gap-6">
        {imovel && (
          <BlocoResumo
            titulo="Imóvel"
            texto={resumoImovel(imovel, aluguelCentavos)}
            aoCorrigir={() => aoCorrigir('contrato/imovel')}
          />
        )}
        {inquilino && (
          <BlocoResumo
            titulo="Inquilino"
            texto={resumoInquilino(inquilino)}
            aoCorrigir={() => aoCorrigir('contrato/inquilino')}
          />
        )}
        {rascunho.dados.dataInicio && rascunho.dados.prazoMeses !== undefined && (
          <BlocoResumo
            titulo="Datas e valores"
            texto={resumoDatasValores(
              rascunho.dados.dataInicio,
              rascunho.dados.prazoMeses,
              rascunho.dados.diaVencimento ?? 1,
            )}
            aoCorrigir={() => aoCorrigir('contrato/datas-valores')}
          />
        )}
        {garantia && (
          <BlocoResumo
            titulo="Garantia"
            texto={resumoGarantia(garantia, aluguelCentavos)}
            aoCorrigir={() => aoCorrigir('contrato/garantia')}
          />
        )}

        <BlocoRecolhido
          aberto={regrasAbertas}
          aoAlternar={() => setRegrasAbertas((a) => !a)}
          rotuloMostrar="Mostrar regras deste contrato"
          resumo={resumoRegras(regras)}
        >
          <PerguntaRegraOpcional
            rotulo="Incluir regra sobre animais?"
            valor={regras.animais}
            aoMudar={(v) => {
              const proximo = { ...regras, animais: v }
              setRegras(proximo)
              aoSairCampoRegras('animais', proximo)
            }}
          />
          <PerguntaRegraOpcional
            rotulo="Incluir regra sobre veículo de visitante?"
            valor={regras.veiculoVisitante}
            aoMudar={(v) => {
              const proximo = { ...regras, veiculoVisitante: v }
              setRegras(proximo)
              aoSairCampoRegras('veiculoVisitante', proximo)
            }}
          />
          <CampoTexto
            id="regras-limite-moradores"
            rotulo="Limite de moradores"
            ajuda="Opcional"
            type="number"
            min={1}
            max={50}
            erro={errosRegras.limiteMoradores}
            valor={regras.limiteMoradores}
            aoMudar={(v) => aoMudarCampoRegras('limiteMoradores', v)}
            onBlur={() => aoSairCampoRegras('limiteMoradores')}
          />
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,9rem),1fr))] gap-4 sm:grid-cols-[1fr_auto]">
            <CampoTexto
              id="regras-foro-cidade"
              rotulo="Foro (cidade)"
              multilinha
              erro={errosRegras.foroCidade}
              valor={regras.foroCidade}
              aoMudar={(v) => aoMudarCampoRegras('foroCidade', v)}
              onBlur={() => aoSairCampoRegras('foroCidade')}
            />
            <Selecao
              id="regras-foro-uf"
              rotulo="UF"
              erro={errosRegras.foroUf}
              valor={regras.foroUf}
              opcoes={[{ valor: '', rotulo: 'Selecione' }, ...OPCOES_UF]}
              aoMudar={(v) => {
                const proximo = { ...regras, foroUf: v as RegrasCampos['foroUf'] }
                setRegras(proximo)
                aoSairCampoRegras('foroUf', proximo)
              }}
            />
          </div>
        </BlocoRecolhido>

        <BlocoRecolhido
          aberto={testemunhasAbertas}
          aoAlternar={() => setTestemunhasAbertas((a) => !a)}
          rotuloMostrar="Mostrar testemunhas"
          resumo={resumoTestemunhas(testemunhas)}
        >
          {testemunhas.map((testemunha, indice) => (
            <div
              key={indice}
              className="flex flex-col gap-3 border-b border-dashed pb-4 last:border-0 last:pb-0"
            >
              <CampoTexto
                id={`testemunha-${indice}-nome`}
                rotulo={`Testemunha ${indice + 1} — nome`}
                multilinha
                erro={errosTestemunha(errosTestemunhas, indice, 'nome')}
                valor={testemunha.nome}
                aoMudar={(v) => aoMudarCampoTestemunha(indice, 'nome', v)}
                onBlur={() => aoSairCampoTestemunha(indice, 'nome')}
              />
              <CampoMascarado
                id={`testemunha-${indice}-cpf`}
                mascara="cpf"
                rotulo={`Testemunha ${indice + 1} — CPF`}
                erro={errosTestemunha(errosTestemunhas, indice, 'cpf')}
                valor={testemunha.cpf}
                aoMudar={(v) => aoMudarCampoTestemunha(indice, 'cpf', v)}
                onBlur={() => aoSairCampoTestemunha(indice, 'cpf')}
              />
              <button
                type="button"
                onClick={() => aoRemoverTestemunha(indice)}
                className="text-accent focus-visible:ring-accent-hover focus-visible:ring-offset-bg inline-flex min-h-12 items-center self-start rounded-sm px-1 font-semibold underline focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
              >
                Remover testemunha
              </button>
            </div>
          ))}
          {testemunhas.length < MAX_TESTEMUNHAS && (
            <Botao variante="secundario" onClick={aoAdicionarTestemunha} className="self-start">
              + Adicionar testemunha
            </Botao>
          )}
        </BlocoRecolhido>

        {avisos.map((aviso) => (
          <Aviso key={aviso.chave} tipo="erro">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span>{aviso.mensagem}</span>
              <button
                type="button"
                onClick={() => aoCorrigir(aviso.rota)}
                className="text-error focus-visible:ring-accent-hover focus-visible:ring-offset-bg inline-flex min-h-12 items-center self-start rounded-sm px-1 font-semibold underline focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none sm:self-auto"
              >
                Corrigir
              </button>
            </div>
          </Aviso>
        ))}
        {avisoMotor && <Aviso tipo="erro">{avisoMotor}</Aviso>}

        <Botao variante="secundario" onClick={() => setPreviaAberta(true)}>
          Ver como vai ficar o contrato
        </Botao>

        <Botao variante="primario" disabled={!podeGerar} onClick={aoGerar}>
          Gerar contrato
        </Botao>
      </div>

      <PreviaContrato
        aberto={previaAberta}
        aoFechar={() => setPreviaAberta(false)}
        contrato={contratoResolvido}
        linhasDeAssinatura={linhasDeAssinatura}
      />
    </Layout>
  )
}

function errosTestemunha(
  lista: ErrosTestemunha[],
  indice: number,
  campo: keyof TestemunhaCampos,
): string | undefined {
  return lista[indice]?.[campo]
}

function regrasEfetivasParaSchema(campos: RegrasCampos) {
  return regrasCandidato(campos) as {
    animais: RegraOpcional
    veiculoVisitante: RegraOpcional
    limiteMoradores: number | undefined
    foro: { cidade: string; uf: (typeof ufSchema.options)[number] }
  }
}

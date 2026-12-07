/**
 * Passo 6 do assistente — "Preparar para imprimir" → "Deu tudo certo?" → "Contrato gerado"
 * (`docs/UX.md` §7; RF-04, RF-05, RF-07, RF-08, RF-10). Três telas internas sobre a mesma rota
 * (`#/contrato/gerar`, como `Imoveis.tsx` faz entre `visão`s), não três rotas — UX descreve um
 * fluxo linear de uma única "tela de gerar", sem permitir voltar por hash a um estado anterior.
 *
 * Valida o rascunho completo com `contratoDadosSchema` e roda `gerarContrato` a cada render,
 * igual ao Passo 5 (`Passo5Conferir.tsx`) — defensivo contra entrar direto nesta rota sem passar
 * pela Conferência (hash digitado, aba antiga). Falhando, volta ao passo do campo que falta ou,
 * se os campos básicos existem mas o contrato completo é inválido (ex.: caução acima do teto
 * editada por fora), volta para a Conferência, que já mostra o aviso certo com "Corrigir"
 * (decisão do coordenador: "como o passo 5 já faz", sem duplicar a lógica de mensagem por
 * campo aqui).
 *
 * Ao confirmar "Sim, terminei", grava o snapshot em `Store.contratos` e descarta o rascunho
 * (`registrarContratoGerado`, `src/ui/useStore.ts`) — por isso, a partir desse momento, a tela
 * de confirmação não pode mais depender do rascunho vivo (ele já não existe); o guard de
 * redirecionamento é desligado com `tela === 'gerado'` para não arrancar a pessoa da tela final.
 */
import { useEffect, useState } from 'react'
import { contratoDadosSchema, type ContratoGerado } from '../../../armazenamento/esquema'
import { GravacaoIndisponivel, GravacaoInvalida } from '../../../armazenamento/store'
import { exportar } from '../../../armazenamento/backup'
import { guardarArquivo } from '../../../plataforma/guardarArquivo'
import { abrirImpressao, nomeDoArquivoDoContrato } from '../../../plataforma/impressao'
import { montarEntrada } from '../../../conteudo/adaptador'
import { templateVersion } from '../../../conteudo/contrato-residencial'
import { gerarContrato } from '../../../dominio/motor/verificar'
import type { ContratoResolvido } from '../../../dominio/motor/tipos'
import Aviso from '../../componentes/Aviso'
import Botao from '../../componentes/Botao'
import Layout from '../../componentes/Layout'
import ContratoImpresso from '../../impressao/ContratoImpresso'
import type { LinhaDeAssinatura } from '../../contrato/TextoDoContrato'
import {
  marcarLembreteDeCopiaComoVisto,
  visitaJaViuLembreteDeCopia,
} from '../../lembreteCopiaVisita'
import { navegarPara } from '../../navegacao'
import { registrarUltimaCopia } from '../../ultimaCopia'
import { registrarContratoGerado, useStore } from '../../useStore'
import OrientacaoGovBr from '../OrientacaoGovBr/OrientacaoGovBr'
import CabecalhoPassos from './CabecalhoPassos'
import { primeiroPassoIncompleto } from './passoRequerido'
import { dadosParaGerar, rascunhoOuNovo } from './rascunhoAssistente'
import { ROTA_POR_PASSO } from './rotasPassos'

const MENSAGEM_FALHA_AO_SALVAR =
  'Não foi possível salvar o contrato gerado neste navegador. Tente novamente.'
const MENSAGEM_FALHA_AO_GUARDAR_COPIA = 'Não foi possível guardar a cópia agora. Tente de novo.'

type Tela = 'preparar' | 'confirmar' | 'gerado'

export default function Passo6Gerar() {
  const store = useStore()
  const rascunho = rascunhoOuNovo(store)

  const [tela, setTela] = useState<Tela>('preparar')
  const [nomeInquilino, setNomeInquilino] = useState('')
  const [mostrarLembrete, setMostrarLembrete] = useState(false)
  const [erroAoSalvar, setErroAoSalvar] = useState(false)
  const [erroAoGuardarCopia, setErroAoGuardarCopia] = useState(false)
  // App Android: depois do "Compartilhar", a cópia só conta como guardada quando a pessoa
  // confirma que chegou (UX §12) — escolher o app não prova que ela não desistiu no meio.
  const [confirmandoEnvio, setConfirmandoEnvio] = useState(false)

  const faltanteBasico = primeiroPassoIncompleto(rascunho.dados)
  // Sem `dataAssinatura`: contrato novo sai com lacunas para a data (`docs/UX.md` §7), mesmo se
  // o rascunho (antigo ou importado) ainda guardar uma.
  const validacao = contratoDadosSchema.safeParse(dadosParaGerar(rascunho.dados))

  let contratoResolvido: ContratoResolvido | null = null
  let linhasDeAssinatura: LinhaDeAssinatura[] = []
  if (validacao.success) {
    const montado = montarEntrada(validacao.data)
    const resultadoMotor = gerarContrato(montado.entrada)
    if (resultadoMotor.status === 'ok') {
      contratoResolvido = resultadoMotor.valor
      linhasDeAssinatura = montado.linhasDeAssinatura
    }
  }

  const rotaDeRetorno =
    faltanteBasico !== null
      ? ROTA_POR_PASSO[faltanteBasico]
      : !validacao.success || contratoResolvido === null
        ? 'contrato/conferir'
        : null
  const precisaRedirecionar = tela !== 'gerado' && rotaDeRetorno !== null

  useEffect(() => {
    if (precisaRedirecionar && rotaDeRetorno) navegarPara(rotaDeRetorno)
  }, [precisaRedirecionar, rotaDeRetorno])

  if (precisaRedirecionar) return null

  function aoAbrirImpressao(): void {
    // A tela só passa para "Deu tudo certo?" quando o diálogo fecha (`abrirImpressao` resolve
    // depois do `window.print()` no navegador e do fim da impressão no Android). Se o diálogo
    // nem abrir, a pergunta aparece do mesmo jeito, com "Quero tentar de novo".
    const nomeDoArquivo = nomeDoArquivoDoContrato(rascunho.dados.inquilino?.nome ?? '', new Date())
    void abrirImpressao(nomeDoArquivo)
      .catch(() => undefined)
      .then(() => setTela('confirmar'))
  }

  function aoConfirmarTerminou(): void {
    if (!validacao.success) return
    const contrato: ContratoGerado = {
      id: crypto.randomUUID(),
      geradoEm: new Date().toISOString(),
      templateVersion,
      dados: validacao.data,
    }
    const resultado = registrarContratoGerado(store, contrato)
    if (resultado instanceof GravacaoInvalida || resultado instanceof GravacaoIndisponivel) {
      setErroAoSalvar(true)
      return
    }
    setErroAoSalvar(false)
    setNomeInquilino(validacao.data.inquilino.nome)
    setMostrarLembrete(!visitaJaViuLembreteDeCopia())
    marcarLembreteDeCopiaComoVisto()
    setTela('gerado')
  }

  async function aoGuardarCopiaAgora(): Promise<void> {
    const envelope = exportar(store)
    let resultado
    try {
      resultado = await guardarArquivo(
        JSON.stringify(envelope, null, 2),
        'contratos-aluguel-copia.json',
        'application/json',
        'Cópia de segurança dos contratos',
      )
    } catch {
      // Falhou a tentativa (inclusive um "Não, tentar de novo"): sai da pergunta, senão o
      // "Sim, chegou" daria por guardada uma cópia que não saiu.
      setConfirmandoEnvio(false)
      setErroAoGuardarCopia(true)
      return
    }
    setErroAoGuardarCopia(false)
    if (resultado === 'cancelado') {
      setConfirmandoEnvio(false)
      return
    }
    if (resultado === 'compartilhado') {
      setConfirmandoEnvio(true)
      return
    }
    aoCopiaGuardada()
  }

  function aoCopiaGuardada(): void {
    registrarUltimaCopia()
    setConfirmandoEnvio(false)
    setMostrarLembrete(false)
  }

  if (tela === 'gerado') {
    return (
      // `mostrarVoltar={false}`: o próprio botão "Voltar para o início" de UX §7 já cobre o
      // link genérico do cabeçalho do `Layout` — os dois com o mesmo texto duplicariam o botão.
      <Layout titulo="Contrato gerado" mostrarVoltar={false}>
        <div className="flex flex-col gap-6">
          <Aviso tipo="sucesso">{`Contrato de ${nomeInquilino} pronto e salvo neste aparelho.`}</Aviso>

          {mostrarLembrete && (
            <Aviso tipo="info">
              <div className="flex flex-col gap-3">
                <p>
                  Contrato salvo neste aparelho. Para não perder seus dados se o celular ou o
                  computador tiver algum problema, guarde uma cópia de segurança.
                </p>
                {confirmandoEnvio ? (
                  <>
                    <p className="font-semibold">A cópia chegou onde você mandou?</p>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <Botao variante="secundario" onClick={aoCopiaGuardada}>
                        Sim, chegou
                      </Botao>
                      <Botao variante="secundario" onClick={() => void aoGuardarCopiaAgora()}>
                        Não, tentar de novo
                      </Botao>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <Botao variante="secundario" onClick={() => void aoGuardarCopiaAgora()}>
                      Guardar cópia agora
                    </Botao>
                    <button
                      type="button"
                      onClick={() => setMostrarLembrete(false)}
                      className="text-accent focus-visible:ring-accent-hover focus-visible:ring-offset-bg min-h-12 self-start rounded-sm px-1 font-semibold underline focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
                    >
                      Depois eu guardo
                    </button>
                  </div>
                )}
                {erroAoGuardarCopia && <p>{MENSAGEM_FALHA_AO_GUARDAR_COPIA}</p>}
              </div>
            </Aviso>
          )}

          <OrientacaoGovBr />

          <div className="flex flex-col gap-3 sm:flex-row">
            <Botao variante="primario" onClick={() => navegarPara('historico')}>
              Ver no histórico
            </Botao>
            <Botao variante="secundario" onClick={() => navegarPara('home')}>
              Voltar para o início
            </Botao>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <>
      <div className="print:hidden">
        {/* Mesma saída dos outros passos ("Sair sem terminar", com confirmação) e o mesmo
            indicador "Passo 6 de 6": o "Voltar para o início" genérico saía sem perguntar. */}
        <Layout
          titulo={tela === 'preparar' ? 'Preparar para imprimir' : 'Deu tudo certo?'}
          mostrarVoltar={false}
        >
          <CabecalhoPassos passoAtual={6} />
          <div className="flex flex-col gap-6">
            {tela === 'preparar' ? (
              <>
                {/* Vale no celular e no computador: o casal usa o app num Android. */}
                <p className="text-base">
                  Toque em <strong>Abrir impressão</strong>. Na janela que abrir, escolha uma
                  impressora ou <strong>Salvar como PDF</strong>, se quiser só guardar o arquivo.
                </p>
                <p className="text-base">
                  Imprima 2 vias: uma para você, uma para o inquilino. Com fiador, imprima mais 1
                  via.
                </p>
                <p className="text-base">
                  Todos assinam na última folha e fazem uma rubrica (assinatura curta) em cada uma
                  das outras.
                </p>
                <div className="flex flex-col gap-3 sm:flex-row">
                  <Botao variante="primario" onClick={aoAbrirImpressao}>
                    Abrir impressão
                  </Botao>
                  <Botao variante="secundario" onClick={() => navegarPara('contrato/conferir')}>
                    Voltar
                  </Botao>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row">
                <Botao variante="primario" onClick={aoConfirmarTerminou}>
                  Sim, terminei
                </Botao>
                <Botao variante="secundario" onClick={aoAbrirImpressao}>
                  Quero tentar de novo
                </Botao>
              </div>
            )}

            {erroAoSalvar && <Aviso tipo="erro">{MENSAGEM_FALHA_AO_SALVAR}</Aviso>}
          </div>
        </Layout>
      </div>

      {contratoResolvido && (
        <div className="hidden print:block">
          <ContratoImpresso contrato={contratoResolvido} linhasDeAssinatura={linhasDeAssinatura} />
        </div>
      )}
    </>
  )
}

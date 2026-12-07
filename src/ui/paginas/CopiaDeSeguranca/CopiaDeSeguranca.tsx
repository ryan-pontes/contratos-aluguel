/**
 * Tela "Cópia de segurança" (UX §9; RF-09; story 12). Duas ações, nunca reimplementando
 * `armazenamento/backup.ts` (story 04) — esta tela só é a camada visual sobre `exportar`,
 * `importar` e `confirmarImportacao`, já testados.
 *
 * "Guardar cópia de segurança": `exportar(store)` + `guardarArquivo` (`src/plataforma/
 * guardarArquivo.ts`: download no site, "Compartilhar" do Android no app) +
 * `registrarUltimaCopia` (`src/ui/ultimaCopia.ts`). No app, escolher um aplicativo no
 * "Compartilhar" não prova que a cópia chegou (a pessoa pode desistir do e-mail): a tela pergunta
 * "A cópia chegou onde você mandou?" e só o "Sim, chegou" grava a data e mostra o sucesso.
 * Fechar o "Compartilhar" sem escolher nada não grava nada.
 *
 * "Trazer cópia de volta": escolher arquivo → `importar` (só lê/valida, nunca grava) → resumo
 * do conteúdo (donos, imóveis, contratos, data da cópia) dentro do `DialogoConfirmacao` com o
 * texto exato de UX §9 → só com a confirmação explícita, `confirmarImportacao` substitui o
 * Store atual. Nada muda antes dessa confirmação.
 */
import { useRef, useState, type ChangeEvent } from 'react'
import {
  ArquivoGrande,
  FormatoInvalido,
  confirmarImportacao,
  exportar,
  importar,
} from '../../../armazenamento/backup'
import { GravacaoIndisponivel, GravacaoInvalida } from '../../../armazenamento/store'
import { VersaoFutura } from '../../../armazenamento/migracoes'
import type { Store } from '../../../armazenamento/esquema'
import Botao from '../../componentes/Botao'
import Aviso from '../../componentes/Aviso'
import DialogoConfirmacao from '../../componentes/DialogoConfirmacao'
import Layout from '../../componentes/Layout'
import { useStore } from '../../useStore'
import { guardarArquivo } from '../../../plataforma/guardarArquivo'
import { ehAppNativo } from '../../../plataforma/nativo'
import { lerUltimaCopia, registrarUltimaCopia } from '../../ultimaCopia'
import { MENSAGEM_FALHA_AO_SALVAR, mensagemErroImportacao } from '../../mensagensBackup'

const TEXTO_AJUDA_GUARDAR_SITE =
  'Depois de baixar, envie este arquivo para o seu e-mail ou copie para um pendrive. Ele fica só neste aparelho, e se o aparelho tiver algum problema, você perde essa cópia também. O arquivo tem os seus documentos e os dos inquilinos: guarde como guardaria o contrato em papel e não envie para outras pessoas.'

/** No app Android o arquivo não fica no aparelho: vai direto para onde a pessoa escolher. */
const TEXTO_AJUDA_GUARDAR_APP =
  'Ao tocar, o celular pergunta para onde mandar o arquivo: escolha o seu e-mail, o Google Drive ou o WhatsApp, numa conversa com você mesmo. O arquivo tem os seus documentos e os dos inquilinos: guarde como guardaria o contrato em papel e não envie para outras pessoas.'

const MENSAGEM_FALHA_AO_GUARDAR = 'Não foi possível guardar a cópia agora. Tente de novo.'

const PERGUNTA_COPIA_CHEGOU = 'A cópia chegou onde você mandou?'

const TITULO_CONFIRMACAO_SUBSTITUIR =
  'Trazer esta cópia vai substituir tudo o que está aqui agora (imóveis, contratos, configurações). Quer continuar?'

type Resumo = {
  donos: number
  imoveis: number
  contratos: number
  exportadoEm: string | null
}

type Estado =
  | { tipo: 'ocioso' }
  | { tipo: 'lendo' }
  | { tipo: 'erro'; texto: string }
  | { tipo: 'confirmando'; storeImportado: Store; resumo: Resumo }
  | { tipo: 'sucesso'; texto: string }
  | { tipo: 'confirmandoEnvio' }

const CHAVES_PERIGOSAS = new Set(['__proto__', 'constructor', 'prototype'])

/** Lê só `exportadoEm` do envelope, sem validar o resto — usado apenas para exibir o resumo
 * ao usuário antes de confirmar; a validação de verdade é inteira responsabilidade de `importar()`.
 * Mesmo reviver defensivo de `armazenamento/backup.ts` (descarta `__proto__`/`constructor`/
 * `prototype`), duplicado aqui por ser um parse independente do pipeline de validação real. */
function extrairDataDoEnvelope(texto: string): string | null {
  try {
    const bruto: unknown = JSON.parse(texto, (chave, valor) =>
      CHAVES_PERIGOSAS.has(chave) ? undefined : valor,
    )
    if (typeof bruto !== 'object' || bruto === null) return null
    const valor = (bruto as Record<string, unknown>).exportadoEm
    return typeof valor === 'string' ? valor : null
  } catch {
    return null
  }
}

function montarResumo(storeImportado: Store, exportadoEm: string | null): Resumo {
  return {
    donos: storeImportado.meusDados?.locadores.length ?? 0,
    imoveis: storeImportado.imoveis.length,
    contratos: storeImportado.contratos.length,
    exportadoEm,
  }
}

function pluralizar(quantidade: number, singular: string, plural: string): string {
  return quantidade === 1 ? singular : plural
}

/** "26/11/2026 às 14:32", no fuso local do aparelho. Data inválida: `null`. */
function formatarDataHora(iso: string): string | null {
  const data = new Date(iso)
  if (Number.isNaN(data.getTime())) return null
  const dia = String(data.getDate()).padStart(2, '0')
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const hora = String(data.getHours()).padStart(2, '0')
  const minuto = String(data.getMinutes()).padStart(2, '0')
  return `${dia}/${mes}/${data.getFullYear()} às ${hora}:${minuto}`
}

function textoResumo(resumo: Resumo): string {
  const partes = [
    `${resumo.donos} ${pluralizar(resumo.donos, 'dono', 'donos')}`,
    `${resumo.imoveis} ${pluralizar(resumo.imoveis, 'imóvel', 'imóveis')}`,
    `${resumo.contratos} ${pluralizar(resumo.contratos, 'contrato', 'contratos')}`,
  ]
  const dataFormatada = resumo.exportadoEm ? formatarDataHora(resumo.exportadoEm) : null
  const base = `Esse arquivo tem ${partes[0]}, ${partes[1]} e ${partes[2]}`
  return dataFormatada ? `${base}, feito em ${dataFormatada}.` : `${base}.`
}

/** Nome do arquivo com a data local do aparelho (não a data UTC de `exportadoEm`). */
function nomeArquivoCopiaLocal(data: Date = new Date()): string {
  const ano = data.getFullYear()
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const dia = String(data.getDate()).padStart(2, '0')
  return `contratos-aluguel-copia-${ano}-${mes}-${dia}.json`
}

export default function CopiaDeSeguranca() {
  const store = useStore()
  const refInput = useRef<HTMLInputElement>(null)
  const [estado, setEstado] = useState<Estado>({ tipo: 'ocioso' })
  const [ultimaCopia, setUltimaCopia] = useState<string | null>(() => lerUltimaCopia())
  const app = ehAppNativo()

  async function aoGuardarCopia(): Promise<void> {
    const envelope = exportar(store)
    let resultado
    try {
      resultado = await guardarArquivo(
        JSON.stringify(envelope, null, 2),
        nomeArquivoCopiaLocal(),
        'application/json',
        'Cópia de segurança dos contratos',
      )
    } catch {
      setEstado({ tipo: 'erro', texto: MENSAGEM_FALHA_AO_GUARDAR })
      return
    }
    if (resultado === 'cancelado') {
      setEstado({ tipo: 'ocioso' })
      return
    }
    if (resultado === 'compartilhado') {
      setEstado({ tipo: 'confirmandoEnvio' })
      return
    }
    registrarCopiaGuardada('Cópia de segurança baixada.')
  }

  function registrarCopiaGuardada(texto: string): void {
    const agora = new Date().toISOString()
    registrarUltimaCopia(agora)
    setUltimaCopia(agora)
    setEstado({ tipo: 'sucesso', texto })
  }

  async function aoEscolherArquivo(evento: ChangeEvent<HTMLInputElement>): Promise<void> {
    const arquivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!arquivo) return

    setEstado({ tipo: 'lendo' })
    const resultado = await importar(arquivo)

    if (
      resultado instanceof ArquivoGrande ||
      resultado instanceof FormatoInvalido ||
      resultado instanceof VersaoFutura
    ) {
      setEstado({ tipo: 'erro', texto: mensagemErroImportacao(resultado) })
      return
    }

    // Só relê o arquivo depois de `importar` aceitá-lo: é ele que confere o limite de tamanho
    // antes de carregar qualquer coisa na memória.
    const resumo = montarResumo(resultado, extrairDataDoEnvelope(await arquivo.text()))
    setEstado({ tipo: 'confirmando', storeImportado: resultado, resumo })
  }

  function aoCancelarImportacao(): void {
    setEstado({ tipo: 'ocioso' })
  }

  function aoConfirmarImportacao(): void {
    if (estado.tipo !== 'confirmando') return
    const gravacao = confirmarImportacao(estado.storeImportado)
    if (gravacao instanceof GravacaoInvalida || gravacao instanceof GravacaoIndisponivel) {
      setEstado({ tipo: 'erro', texto: MENSAGEM_FALHA_AO_SALVAR })
      return
    }
    setEstado({ tipo: 'sucesso', texto: 'Cópia trazida de volta. Seus dados foram substituídos.' })
  }

  const lendo = estado.tipo === 'lendo'

  return (
    <Layout titulo="Cópia de segurança">
      <div className="flex max-w-xl flex-col gap-8">
        <section className="flex flex-col gap-3">
          <Botao type="button" variante="primario" onClick={() => void aoGuardarCopia()}>
            Guardar cópia de segurança
          </Botao>
          {/* Instrução que protege os dados (onde guardar, não mandar para ninguém): é texto
              de leitura, não legenda — 18px, não 15px. */}
          <p className="text-text-muted text-base">
            {app ? TEXTO_AJUDA_GUARDAR_APP : TEXTO_AJUDA_GUARDAR_SITE}
          </p>
          <p className="text-text-muted text-base">
            {ultimaCopia
              ? `Última cópia guardada em ${formatarDataHora(ultimaCopia) ?? ultimaCopia}.`
              : 'Você ainda não guardou nenhuma cópia.'}
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <Botao
            type="button"
            variante="secundario"
            carregando={lendo}
            textoCarregando="Lendo arquivo..."
            onClick={() => refInput.current?.click()}
          >
            Trazer cópia de volta
          </Botao>
          <input
            ref={refInput}
            type="file"
            accept="application/json,.json"
            aria-label="Arquivo de cópia de segurança"
            className="hidden"
            onChange={aoEscolherArquivo}
          />
        </section>

        {estado.tipo === 'confirmandoEnvio' && (
          <Aviso tipo="info">
            <div className="flex flex-col gap-3">
              <p>{PERGUNTA_COPIA_CHEGOU}</p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Botao
                  variante="secundario"
                  onClick={() => registrarCopiaGuardada('Cópia de segurança enviada.')}
                >
                  Sim, chegou
                </Botao>
                <Botao variante="secundario" onClick={() => void aoGuardarCopia()}>
                  Não, tentar de novo
                </Botao>
              </div>
            </div>
          </Aviso>
        )}
        {estado.tipo === 'erro' && <Aviso tipo="erro">{estado.texto}</Aviso>}
        {estado.tipo === 'sucesso' && <Aviso tipo="sucesso">{estado.texto}</Aviso>}
      </div>

      <DialogoConfirmacao
        aberto={estado.tipo === 'confirmando'}
        titulo={TITULO_CONFIRMACAO_SUBSTITUIR}
        textoConfirmar="Sim, substituir"
        destrutivo
        aoConfirmar={aoConfirmarImportacao}
        aoCancelar={aoCancelarImportacao}
      >
        {estado.tipo === 'confirmando' ? textoResumo(estado.resumo) : null}
      </DialogoConfirmacao>
    </Layout>
  )
}

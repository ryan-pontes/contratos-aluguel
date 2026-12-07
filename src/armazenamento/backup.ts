/**
 * Backup/configuração inicial (ARCHITECTURE §Modelo de dados local, decisão 3; §Segurança do
 * que existe, decisão 7; PRD RF-01, RF-09). Envelope `{ app, tipo, schemaVersion, exportadoEm,
 * dados }` — **IRREVERSÍVEL**: arquivos já exportados ficam fora do app, nas mãos do casal;
 * o importador precisa continuar lendo toda versão já publicada.
 *
 * `importar()` nunca altera o Store atual, mesmo em caso de sucesso — só lê e valida. A
 * substituição de fato só acontece em `confirmarImportacao()`, chamada depois que o usuário
 * confirma explicitamente (UX §9: "Trazer esta cópia vai substituir tudo... Quer continuar?").
 */
import { z } from 'zod'
import { SCHEMA_VERSION_ATUAL, type Store } from './esquema'
import { migrarEValidar, VersaoFutura, EntradaInvalida, versaoDoArquivo } from './migracoes'
import { gravar, type ResultadoGravar } from './store'

export const ENVELOPE_APP = 'contratos-aluguel'
export const ENVELOPE_TIPO = 'backup'
/** Limite verificado antes de ler o conteúdo do arquivo (ARCHITECTURE §Segurança do que existe). */
export const LIMITE_ARQUIVO_BYTES = 5 * 1024 * 1024

export type Envelope = {
  app: typeof ENVELOPE_APP
  tipo: typeof ENVELOPE_TIPO
  schemaVersion: number
  exportadoEm: string
  dados: Store
}

/**
 * Forma do envelope sem validar `dados` ainda (isso é feito por `migrarEValidar`, que sabe
 * lidar com versões antigas) — aqui só confirma que é mesmo um arquivo deste app.
 */
const envelopeBrutoSchema = z.object({
  app: z.literal(ENVELOPE_APP),
  tipo: z.literal(ENVELOPE_TIPO),
  schemaVersion: z.number().int(),
  exportadoEm: z.string().min(1).max(60),
  dados: z.unknown(),
})

const CHAVES_PERIGOSAS = new Set(['__proto__', 'constructor', 'prototype'])

/**
 * `JSON.parse` com reviver que descarta `__proto__`/`constructor`/`prototype` em qualquer
 * nível — mitigação de poluição de prototype a partir de um arquivo não confiável.
 */
function parseJsonSeguro(texto: string): unknown {
  return JSON.parse(texto, (chave, valor) => (CHAVES_PERIGOSAS.has(chave) ? undefined : valor))
}

const MENSAGEM_ARQUIVO_INVALIDO =
  'Esse arquivo não parece ser uma cópia deste site. Confira se escolheu o arquivo certo (termina em .json) e tente de novo.'

/** Monta o envelope de exportação a partir do Store atual. */
export function exportar(store: Store): Envelope {
  return {
    app: ENVELOPE_APP,
    tipo: ENVELOPE_TIPO,
    schemaVersion: store.schemaVersion,
    exportadoEm: new Date().toISOString(),
    dados: store,
  }
}

/** Nome sugerido para o arquivo baixado; o chamador decide o mecanismo de download. */
export function nomeArquivoExportacao(exportadoEm: string): string {
  return `contratos-aluguel-backup-${exportadoEm.slice(0, 10)}.json`
}

/** Arquivo maior que `LIMITE_ARQUIVO_BYTES` — rejeitado antes de ler o conteúdo. */
export class ArquivoGrande {}

/** Arquivo malformado, envelope de outro app/tipo, ou conteúdo que não passa no esquema. */
export class FormatoInvalido {
  detalhe: string
  constructor(detalhe: string) {
    this.detalhe = detalhe
  }
}

/**
 * `ResultadoImportacao` junta `Store` (sucesso) e as falhas acima numa união simples — usa
 * `instanceof` para distinguir (mesmo motivo de `migracoes.ts`: `Store` é grande demais para
 * o TypeScript estreitar uma união discriminada por propriedade booleana).
 */
export type ResultadoImportacao = Store | ArquivoGrande | FormatoInvalido | VersaoFutura

/**
 * Lê e valida um arquivo de backup. Nunca grava nada — devolve o Store validado para o
 * chamador decidir, com `confirmarImportacao`, quando substituir os dados atuais.
 */
export async function importar(arquivo: File): Promise<ResultadoImportacao> {
  if (arquivo.size > LIMITE_ARQUIVO_BYTES) {
    return new ArquivoGrande()
  }

  const texto = await arquivo.text()

  let bruto: unknown
  try {
    bruto = parseJsonSeguro(texto)
  } catch {
    return new FormatoInvalido(MENSAGEM_ARQUIVO_INVALIDO)
  }

  const envelope = envelopeBrutoSchema.safeParse(bruto)
  if (!envelope.success) {
    return new FormatoInvalido(MENSAGEM_ARQUIVO_INVALIDO)
  }

  // A versão do envelope é a que o arquivo declara: mais nova que o app → versão futura, antes
  // de olhar os dados. Envelope e dados com versões diferentes não saem deste app: inválido.
  const versaoEnvelope = envelope.data.schemaVersion
  if (versaoEnvelope > SCHEMA_VERSION_ATUAL) {
    return new VersaoFutura(versaoEnvelope)
  }
  if (versaoDoArquivo(envelope.data.dados) !== versaoEnvelope) {
    return new FormatoInvalido(MENSAGEM_ARQUIVO_INVALIDO)
  }

  const resultado = migrarEValidar(envelope.data.dados)
  if (resultado instanceof VersaoFutura) {
    return resultado
  }
  if (resultado instanceof EntradaInvalida) {
    return new FormatoInvalido(MENSAGEM_ARQUIVO_INVALIDO)
  }

  return resultado
}

/** Substitui o Store atual pelo importado. Só chamar depois da confirmação do usuário. */
export function confirmarImportacao(store: Store): ResultadoGravar {
  return gravar(store)
}

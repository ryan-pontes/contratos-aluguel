/**
 * Migrações sequenciais do `Store` (ARCHITECTURE §Modelo de dados local, decisão 3).
 * `migracoes[i]` converte da `schemaVersion` i+1 para i+2; aplicadas em sequência quando o
 * arquivo lido (localStorage ou backup importado) está em versão menor que a atual.
 * `schemaVersion` maior que a atual aborta sem tocar nos dados — "arquivo de versão mais nova".
 *
 * **IRREVERSÍVEL** (ARCHITECTURE): o importador precisa continuar lendo toda versão já
 * publicada, inclusive a v1 original — por isso uma mudança de formato futura sempre entra
 * aqui como migração nova, nunca como reescrita do que já existe.
 *
 * Zero import de React/Vite. Só conhece `esquema.ts` — não conhece `store.ts`/`backup.ts`.
 */
import { storeSchema, SCHEMA_VERSION_ATUAL, type Store } from './esquema'

export type Migracao = (antigo: unknown) => unknown

type Objeto = Record<string, unknown>

function ehObjeto(valor: unknown): valor is Objeto {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

/** Migração que encontrou um dado que nunca foi válido na versão de origem. */
export class MigracaoRecusada extends Error {}

/**
 * Arquivo que se diz v1 mas já traz um campo que só nasceu na v2 não é v1 de verdade: migrar
 * por cima sobrescreveria a escolha (ex.: ITR viraria IPTU). Recusa em vez de adivinhar.
 */
function recusarCamposDaV2(objeto: Objeto, camposDaV2: readonly string[]): void {
  if (camposDaV2.some((campo) => campo in objeto)) {
    throw new MigracaoRecusada('Arquivo da versão 1 com campo que só existe na versão 2.')
  }
}

/** Valores de quem paga cada conta na v1 — congelados aqui, o esquema atual pode crescer. */
const STATUS_CONTA_V1: readonly unknown[] = ['inquilino-individual', 'rateada', 'dono']

/**
 * Cópia do imóvel na v1 → v2: ganha `impostoTerritorial: 'IPTU'` (até a v1 o contrato sempre
 * falava em IPTU). As contas não mudam de valor; um valor que a v1 não conhecia (como
 * `nao-se-aplica`, que só existe a partir da v2) é recusado em vez de passar como se fosse v2.
 * Forma inesperada fica como está — a validação do esquema atual recusa logo depois.
 */
function imovelV1ParaV2(imovel: unknown): unknown {
  if (!ehObjeto(imovel)) return imovel
  recusarCamposDaV2(imovel, ['impostoTerritorial'])
  if (ehObjeto(imovel.contas)) {
    const invalida = Object.values(imovel.contas).some(
      (status) => !STATUS_CONTA_V1.includes(status),
    )
    if (invalida) throw new MigracaoRecusada('Conta com valor que a versão 1 não conhece.')
  }
  return { ...imovel, impostoTerritorial: 'IPTU' }
}

function regraV1ParaV2(permitido: unknown): 'permitido' | 'proibido' {
  if (typeof permitido !== 'boolean') {
    throw new MigracaoRecusada('Regra de animais ou de veículo que a versão 1 não conhece.')
  }
  return permitido ? 'permitido' : 'proibido'
}

/**
 * Regras de animais e de veículo de visitante (em `padroes` e em `regrasEfetivas`) na v1 → v2:
 * os booleanos `animaisPermitidos`/`veiculoVisitantePermitido` viram `animais`/`veiculoVisitante`
 * com o mesmo significado (true → permitido, false → proibido), para o contrato antigo sair
 * igual. `nao-mencionar` não existia na v1 e nunca nasce da migração.
 */
function regrasV1ParaV2(regras: unknown): unknown {
  if (!ehObjeto(regras)) return regras
  recusarCamposDaV2(regras, ['animais', 'veiculoVisitante'])
  const { animaisPermitidos, veiculoVisitantePermitido, ...resto } = regras
  return {
    ...resto,
    animais: regraV1ParaV2(animaisPermitidos),
    veiculoVisitante: regraV1ParaV2(veiculoVisitantePermitido),
  }
}

/**
 * Dados de contrato gerado e de rascunho (`{ dados: { imovel, regrasEfetivas } }`): migra só
 * as seções presentes — o rascunho é parcial e pode ainda não ter nenhuma das duas.
 */
function dadosDoContratoV1ParaV2(item: unknown): unknown {
  if (!ehObjeto(item) || !ehObjeto(item.dados)) return item
  const dados = { ...item.dados }
  if ('imovel' in dados) dados.imovel = imovelV1ParaV2(dados.imovel)
  if ('regrasEfetivas' in dados) dados.regrasEfetivas = regrasV1ParaV2(dados.regrasEfetivas)
  return { ...item, dados }
}

/**
 * v1 → v2: imposto territorial em toda cópia do imóvel e regras de animais/veículo com três
 * estados, na lista de imóveis, nos padrões, em cada contrato gerado e no rascunho.
 */
export const migrarV1ParaV2: Migracao = (antigo) => {
  if (!ehObjeto(antigo)) return antigo
  return {
    ...antigo,
    schemaVersion: 2,
    imoveis: Array.isArray(antigo.imoveis) ? antigo.imoveis.map(imovelV1ParaV2) : antigo.imoveis,
    padroes: regrasV1ParaV2(antigo.padroes),
    contratos: Array.isArray(antigo.contratos)
      ? antigo.contratos.map(dadosDoContratoV1ParaV2)
      : antigo.contratos,
    rascunho: dadosDoContratoV1ParaV2(antigo.rascunho),
  }
}

/**
 * Lista real de migrações do produto. `migracoes[0]` leva da v1 (primeira versão publicada)
 * para a v2, `migracoes[1]` levará da v2 para a v3, e assim por diante.
 */
export const migracoes: Migracao[] = [migrarV1ParaV2]

/** Extrai `schemaVersion` de um valor desconhecido, sem assumir que ele tem esse formato. */
export function versaoDoArquivo(bruto: unknown): number | null {
  if (typeof bruto !== 'object' || bruto === null) return null
  const valor = (bruto as Record<string, unknown>).schemaVersion
  return typeof valor === 'number' && Number.isInteger(valor) ? valor : null
}

/**
 * Aplica, em sequência, as migrações a partir de `versaoOrigem` até o fim da lista.
 * `lista[0]` migra da versão 1 para a 2, `lista[1]` da 2 para a 3, e assim por diante —
 * por isso `lista.slice(versaoOrigem - 1)` encontra exatamente as migrações que faltam.
 */
export function aplicarMigracoes(
  bruto: unknown,
  versaoOrigem: number,
  lista: Migracao[] = migracoes,
): unknown {
  return lista.slice(versaoOrigem - 1).reduce((atual, migrar) => migrar(atual), bruto)
}

/**
 * Arquivo de uma versão mais nova do que este app sabe ler. Classe (narrowing por
 * `instanceof`), não um objeto `{ ok: false, ... }` — com o `Store` inferido do Zod sendo um
 * tipo bem grande, o TypeScript não estreita uma união discriminada por propriedade booleana
 * quando o outro membro carrega esse tipo inteiro; `instanceof` não tem esse problema.
 */
export class VersaoFutura {
  versaoArquivo: number
  constructor(versaoArquivo: number) {
    this.versaoArquivo = versaoArquivo
  }
}

/** Arquivo malformado, sem `schemaVersion` reconhecível, ou que não passa no esquema atual. */
export class EntradaInvalida {
  detalhe: string
  constructor(detalhe: string) {
    this.detalhe = detalhe
  }
}

export type ResultadoMigracao = Store | VersaoFutura | EntradaInvalida

/**
 * Pipeline completo: identifica a versão, recusa versão futura sem tocar em nada, migra em
 * sequência quando a versão é antiga, e valida o resultado contra o esquema atual.
 * Usado por `store.ts` (leitura do localStorage) e `backup.ts` (importação de arquivo).
 */
export function migrarEValidar(bruto: unknown): ResultadoMigracao {
  const versaoOrigem = versaoDoArquivo(bruto)
  if (versaoOrigem === null) {
    return new EntradaInvalida('Arquivo sem versão de esquema reconhecível.')
  }
  // A primeira versão publicada é a 1. Zero ou negativo só aparece em arquivo adulterado, e
  // faria `slice` contar as migrações a partir do fim da lista.
  if (versaoOrigem < 1) {
    return new EntradaInvalida('Versão de esquema inválida.')
  }
  if (versaoOrigem > SCHEMA_VERSION_ATUAL) {
    return new VersaoFutura(versaoOrigem)
  }

  let migrado: unknown = bruto
  if (versaoOrigem < SCHEMA_VERSION_ATUAL) {
    try {
      migrado = aplicarMigracoes(bruto, versaoOrigem)
    } catch (erro) {
      if (erro instanceof MigracaoRecusada) return new EntradaInvalida(erro.message)
      throw erro
    }
  }

  const validado = storeSchema.safeParse(migrado)
  if (!validado.success) {
    return new EntradaInvalida(validado.error.issues[0]?.message ?? 'Dados inválidos.')
  }
  return validado.data
}

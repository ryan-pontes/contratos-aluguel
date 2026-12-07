/**
 * Store único no `localStorage` (ARCHITECTURE §Modelo de dados local, decisão 3): leitura,
 * gravação e assinatura de mudanças, numa API pequena e síncrona — pronta para alimentar um
 * `useSyncExternalStore` na story 05 (`obterSnapshot` + `assinar` têm exatamente essa forma).
 *
 * Nunca lança exceção não tratada para a UI: toda falha devolve um resultado tipado.
 * Zero import de React/Vite. Não conhece o motor do contrato.
 */
import { z } from 'zod'
import { storeSchema, storeVazio, type Store } from './esquema'
import { migrarEValidar, VersaoFutura, EntradaInvalida } from './migracoes'

export const CHAVE_STORE = 'contratos-aluguel.v1'
/** Onde o JSON corrompido é preservado (nunca apagado) para possível recuperação manual. */
export const CHAVE_BRUTO_CORROMPIDO = 'contratos-aluguel.v1.corrompido'

const CHAVES_PERIGOSAS = new Set(['__proto__', 'constructor', 'prototype'])

/**
 * `JSON.parse` com reviver que descarta `__proto__`/`constructor`/`prototype` em qualquer
 * nível — mitigação de poluição de prototype (dado lido do localStorage pode ter sido
 * adulterado fora do app, ex.: extensão de navegador ou DevTools).
 */
function parseJsonSeguro(texto: string): unknown {
  return JSON.parse(texto, (chave, valor) => (CHAVES_PERIGOSAS.has(chave) ? undefined : valor))
}

/** As três situações de armazenamento que a interface precisa tratar (UX §10), mais o caso normal. */
export type SituacaoCarregamento =
  | { tipo: 'ok' }
  | { tipo: 'indisponivel' }
  | { tipo: 'corrompido'; detalhe: string }
  | { tipo: 'versao-futura'; versaoArquivo: number }

/** Sonda se o `localStorage` aceita escrita agora (aba anônima/privada pode bloquear ou ter cota zero). */
function localStorageAcessivel(): boolean {
  if (typeof localStorage === 'undefined') return false
  const chaveSonda = '__contratos-aluguel-sonda__'
  try {
    localStorage.setItem(chaveSonda, '1')
    localStorage.removeItem(chaveSonda)
    return true
  } catch {
    return false
  }
}

function preservarBrutoCorrompido(bruto: string): void {
  try {
    localStorage.setItem(CHAVE_BRUTO_CORROMPIDO, bruto)
  } catch {
    // Sem espaço nem para preservar o bruto — nada a fazer além de reportar 'corrompido'.
  }
}

function lerArmazenamento(): { store: Store; situacao: SituacaoCarregamento } {
  if (!localStorageAcessivel()) {
    return { store: storeVazio(), situacao: { tipo: 'indisponivel' } }
  }

  const bruto = localStorage.getItem(CHAVE_STORE)
  if (bruto === null) {
    return { store: storeVazio(), situacao: { tipo: 'ok' } }
  }

  let json: unknown
  try {
    json = parseJsonSeguro(bruto)
  } catch {
    preservarBrutoCorrompido(bruto)
    return {
      store: storeVazio(),
      situacao: { tipo: 'corrompido', detalhe: 'O que estava salvo não é um JSON válido.' },
    }
  }

  const resultado = migrarEValidar(json)
  if (resultado instanceof VersaoFutura) {
    // IRREVERSÍVEL por construção: não toca no localStorage, nem para preservar —
    // um app mais novo ainda vai saber ler isto depois.
    return {
      store: storeVazio(),
      situacao: { tipo: 'versao-futura', versaoArquivo: resultado.versaoArquivo },
    }
  }
  if (resultado instanceof EntradaInvalida) {
    preservarBrutoCorrompido(bruto)
    return { store: storeVazio(), situacao: { tipo: 'corrompido', detalhe: resultado.detalhe } }
  }

  return { store: resultado, situacao: { tipo: 'ok' } }
}

let cache: Store | null = null
let situacaoCache: SituacaoCarregamento = { tipo: 'ok' }
const ouvintes = new Set<() => void>()

function garantirCarregado(): void {
  if (cache !== null) return
  const resultado = lerArmazenamento()
  cache = resultado.store
  situacaoCache = resultado.situacao
}

/** Snapshot síncrono do Store atual — mesma referência até a próxima `gravar()` bem-sucedida. */
export function obterSnapshot(): Store {
  garantirCarregado()
  return cache as Store
}

/** Situação detectada no último carregamento (indisponível, corrompido, versão futura ou ok). */
export function obterSituacao(): SituacaoCarregamento {
  garantirCarregado()
  return situacaoCache
}

/**
 * Outra aba do mesmo site gravou (ou apagou) o Store: relê e avisa quem assina. Sem isto, a
 * aba que ficou aberta continuava com a cópia antiga em memória e, na próxima gravação,
 * escrevia essa cópia por cima — apagando o que a outra aba tinha acabado de salvar.
 * O evento `storage` só chega às OUTRAS abas, nunca à que gravou.
 */
function aoMudarEmOutraAba(evento: StorageEvent): void {
  // `key === null` é `localStorage.clear()`.
  if (evento.key !== null && evento.key !== CHAVE_STORE) return
  const resultado = lerArmazenamento()
  cache = resultado.store
  situacaoCache = resultado.situacao
  for (const ouvinte of ouvintes) ouvinte()
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', aoMudarEmOutraAba)
}

/** Assina mudanças no Store; devolve a função de cancelamento da assinatura. */
export function assinar(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

/**
 * `proximo` não passou no `storeSchema` — classe em vez de `{ ok: false, ... }` porque
 * narrowing por propriedade booleana não funciona quando outro membro da união carrega o
 * `Store` inteiro (mesmo motivo documentado em `migracoes.ts`); `instanceof` não tem esse problema.
 */
export class GravacaoInvalida {
  erro: z.ZodError<Store>
  constructor(erro: z.ZodError<Store>) {
    this.erro = erro
  }
}

/** `localStorage.setItem` lançou ao gravar (cota excedida, aba anônima que bloqueou depois da sonda). */
export class GravacaoIndisponivel {}

export type ResultadoGravar = { ok: true } | GravacaoInvalida | GravacaoIndisponivel

/**
 * Grava o Store inteiro. O Zod valida antes de qualquer `localStorage.setItem` — um Store
 * inválido nunca chega a ser escrito.
 */
export function gravar(proximo: Store): ResultadoGravar {
  const validado = storeSchema.safeParse(proximo)
  if (!validado.success) {
    return new GravacaoInvalida(validado.error)
  }
  try {
    localStorage.setItem(CHAVE_STORE, JSON.stringify(validado.data))
  } catch {
    return new GravacaoIndisponivel()
  }
  cache = validado.data
  situacaoCache = { tipo: 'ok' }
  for (const ouvinte of ouvintes) ouvinte()
  return { ok: true }
}

/** Só para teste: descarta o cache em memória para forçar nova leitura do `localStorage`. */
export function reiniciarCacheParaTestes(): void {
  cache = null
  situacaoCache = { tipo: 'ok' }
}

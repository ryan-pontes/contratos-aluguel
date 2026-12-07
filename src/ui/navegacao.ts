/**
 * Navegação própria sobre a History API, sincronizada com `location.hash`
 * (ARCHITECTURE §Stack do projeto, decisão 1 — "sem biblioteca de rotas"). O hash carrega só o
 * nome da tela/passo, nunca dado digitado nem id de contrato: `#/meus-dados`, `#/imoveis`,
 * `#/contrato/inquilino`...
 *
 * As 13 rotas abaixo cobrem as telas de `docs/UX.md` §1 (Antes de começar, Home, Meus dados,
 * Meus imóveis, os 6 passos do assistente, Histórico, Cópia de segurança) mais `revisao`
 * (ferramenta interna para advogado/coordenador, fora do mapa de UX — story 05, ponto 8).
 * Toda rota tem tela própria, ligada em `App.tsx`.
 *
 * Zero import de React/Vite no núcleo — só `useRota` (o único ponto que toca a lib) usa
 * `useSyncExternalStore`.
 */
import { useSyncExternalStore } from 'react'

export const NOMES_ROTA = [
  'antes-de-comecar',
  'home',
  'meus-dados',
  'imoveis',
  'contrato/imovel',
  'contrato/inquilino',
  'contrato/datas-valores',
  'contrato/garantia',
  'contrato/conferir',
  'contrato/gerar',
  'historico',
  'copia-de-seguranca',
  'revisao',
] as const

export type NomeRota = (typeof NOMES_ROTA)[number]

const ROTAS_VALIDAS: ReadonlySet<string> = new Set(NOMES_ROTA)

/** Rota usada quando o hash não é reconhecido (UX/ARCHITECTURE: "hash desconhecido cai na Home"). */
export const ROTA_PADRAO: NomeRota = 'home'

/**
 * Lê a rota a partir de `location.hash`. Hash vazio (`""`, `"#"` ou `"#/"`) devolve `null` —
 * ainda sem navegação explícita; quem decide a tela inicial nesse caso é `App.tsx`, conforme
 * a existência de `meusDados` no Store (RF-01), não este módulo. Hash não vazio mas
 * desconhecido cai em `ROTA_PADRAO`.
 */
export function obterRotaAtual(): NomeRota | null {
  const bruto = location.hash.replace(/^#\/?/, '')
  if (bruto === '') return null
  return ROTAS_VALIDAS.has(bruto) ? (bruto as NomeRota) : ROTA_PADRAO
}

const ouvintes = new Set<() => void>()

function notificar(): void {
  for (const ouvinte of ouvintes) ouvinte()
}

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', notificar)
}

/**
 * Navega para uma rota. Por padrão empurra uma entrada no histórico (o Voltar do navegador
 * volta para a rota anterior) — exatamente o que `location.hash = ...` já faz nativamente.
 * `substituir: true` troca o hash sem criar entrada no histórico; usado só na resolução da
 * tela inicial (hash vazio → Antes de começar/Home), nunca em navegação por clique.
 *
 * Notifica os ouvintes já aqui, sem esperar o evento `hashchange`: o evento nativo só é
 * assíncrono (despachado como uma task, não no mesmo turno de chamada — confirmado no jsdom e
 * no próprio HTML Living Standard), o que daria um tranco perceptível entre clicar e trocar de
 * tela. O listener de `hashchange` continua registrado abaixo só para capturar navegação que
 * não passa por esta função — Voltar/Avançar do navegador.
 */
export function navegarPara(nome: NomeRota, opcoes: { substituir?: boolean } = {}): void {
  const hash = `#/${nome}`
  if (opcoes.substituir) {
    history.replaceState(null, '', hash)
  } else {
    location.hash = hash
  }
  notificar()
}

/** Assina mudanças de rota (hash); devolve a função de cancelamento. */
export function assinarRota(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

/** Rota atual, reativa a `hashchange` e a `navegarPara`. */
export function useRota(): NomeRota | null {
  return useSyncExternalStore(assinarRota, obterRotaAtual)
}

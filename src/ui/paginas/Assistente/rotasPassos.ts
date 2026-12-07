/**
 * Rótulos e rotas dos 6 passos do assistente (`docs/UX.md` §4, §11 "Indicador de progresso" —
 * "Passo 3 de 6 — Datas e valores"). `PASSOS` alimenta `IndicadorDePassos`; `ROTA_POR_PASSO`
 * repete o mapa que `Home.tsx` já usa para "Continuar de onde parei" (duplicado de propósito —
 * `Home.tsx` é de outra story, fora do escopo desta).
 */
import type { NomeRota } from '../../navegacao'
import type { PassoDefinicao } from '../../componentes/IndicadorDePassos'

export const PASSOS: PassoDefinicao[] = [
  { numero: 1, rotulo: 'Imóvel' },
  { numero: 2, rotulo: 'Inquilino' },
  { numero: 3, rotulo: 'Datas e valores' },
  { numero: 4, rotulo: 'Garantia' },
  { numero: 5, rotulo: 'Conferir' },
  { numero: 6, rotulo: 'Gerar' },
]

export const ROTA_POR_PASSO: Record<number, NomeRota> = {
  1: 'contrato/imovel',
  2: 'contrato/inquilino',
  3: 'contrato/datas-valores',
  4: 'contrato/garantia',
  5: 'contrato/conferir',
  6: 'contrato/gerar',
}

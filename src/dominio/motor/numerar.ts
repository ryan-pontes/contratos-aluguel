/**
 * Segunda etapa do pipeline: numeração ordinal por extenso sobre a lista já filtrada por
 * `selecionar` — renumeração sem buracos por construção, já que uma cláusula excluída
 * nunca chega aqui (RF-08). Também rotula os parágrafos "extras" de cada cláusula
 * ("Parágrafo único" quando sobra um, "Parágrafo primeiro"/"Parágrafo segundo"/... quando
 * sobra mais de um), decidido depois de `selecionar` já ter aplicado as condições.
 * Usa `ordinalPorExtenso` (ARCHITECTURE §Funções puras críticas). Zero import de
 * React/Vite.
 */

import { ordinalPorExtenso } from '../ordinal'
import type { ClausulaSelecionada, ConteudoSelecionado, SegmentoSelecionado } from './selecionar'
import type { ClausulaComSegmentos } from './tipos'

export type ClausulaNumerada<Campo extends string> = ClausulaComSegmentos<
  SegmentoSelecionado<Campo>
>

export type ConteudoNumerado<Campo extends string> = {
  titulo: string
  preambulo: SegmentoSelecionado<Campo>[]
  clausulas: ClausulaNumerada<Campo>[]
  localEData: SegmentoSelecionado<Campo>[]
}

/**
 * Rótulos dos parágrafos extras de uma cláusula, dada a quantidade que sobrou depois de
 * `selecionar`: 0 → nenhum rótulo; 1 → "Parágrafo único"; 2+ → "Parágrafo primeiro",
 * "Parágrafo segundo", etc. (ordinal masculino, concorda com "parágrafo"). Exportada para
 * o "Modo revisão" reaproveitar a mesma regra sem recalcular o conteúdo filtrado.
 */
export function rotulosDeParagrafosExtras(quantidade: number): string[] {
  if (quantidade === 0) return []
  if (quantidade === 1) return ['Parágrafo único']
  return Array.from(
    { length: quantidade },
    (_, indice) => `Parágrafo ${ordinalPorExtenso(indice + 1, 'm').toLowerCase()}`,
  )
}

function numerarClausula<Campo extends string>(
  clausula: ClausulaSelecionada<Campo>,
  indice: number,
): ClausulaNumerada<Campo> {
  const rotulos = rotulosDeParagrafosExtras(clausula.paragrafos.length)
  return {
    id: clausula.id,
    ordinal: ordinalPorExtenso(indice + 1),
    titulo: clausula.titulo,
    caput: clausula.caput,
    paragrafos: clausula.paragrafos.map((paragrafo, i) => ({
      rotulo: rotulos[i],
      segmentos: paragrafo.segmentos,
    })),
  }
}

export function numerar<Campo extends string>(
  conteudo: ConteudoSelecionado<Campo>,
): ConteudoNumerado<Campo> {
  return {
    titulo: conteudo.titulo,
    preambulo: conteudo.preambulo,
    clausulas: conteudo.clausulas.map((clausula, indice) => numerarClausula(clausula, indice)),
    localEData: conteudo.localEData,
  }
}

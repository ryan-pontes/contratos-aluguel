/**
 * Primeira etapa do pipeline (ARCHITECTURE §Motor do template do contrato, decisão 2):
 * filtra cláusulas por variante (casa/kitnet) e por condição ativa, nos três níveis em
 * que uma condição pode existir — cláusula inteira, parágrafo inteiro, trecho dentro de
 * um parágrafo (`{t:'condicional'}`). Depois desta etapa, o AST não tem mais nenhum traço
 * de condição: um trecho condicional incluído é substituído pelos próprios segmentos
 * (sem a embalagem), e um excluído simplesmente não aparece. Zero import de React/Vite.
 */

import type { Clausula, Conteudo, Parte, Segmento, Variante } from './tipos'

/** Segmento depois de `selecionar`: sem `{t:'condicional'}` — a condição já foi aplicada. */
export type SegmentoSelecionado<Campo extends string> =
  | { t: 'texto'; valor: string }
  | { t: 'var'; campo: Campo }
  | { t: 'ref'; clausula: string }
  | { t: 'parte'; parte: Parte }

export type ParagrafoSelecionado<Campo extends string> = {
  segmentos: SegmentoSelecionado<Campo>[]
}

export type ClausulaSelecionada<Campo extends string> = {
  id: string
  titulo: string
  caput: SegmentoSelecionado<Campo>[]
  paragrafos: ParagrafoSelecionado<Campo>[]
}

export type ConteudoSelecionado<Campo extends string> = {
  titulo: string
  preambulo: SegmentoSelecionado<Campo>[]
  clausulas: ClausulaSelecionada<Campo>[]
  localEData: SegmentoSelecionado<Campo>[]
}

/** Aplica o mapa de condições recursivamente: inclui/expande ou descarta cada trecho. */
function resolverCondicionais<Campo extends string, Condicao extends string>(
  segmentos: Segmento<Campo, Condicao>[],
  condicoes: Record<Condicao, boolean>,
): SegmentoSelecionado<Campo>[] {
  const resolvidos: SegmentoSelecionado<Campo>[] = []
  for (const segmento of segmentos) {
    if (segmento.t === 'condicional') {
      if (condicoes[segmento.condicao]) {
        resolvidos.push(...resolverCondicionais(segmento.segmentos, condicoes))
      }
      continue
    }
    resolvidos.push(segmento)
  }
  return resolvidos
}

function clausulaElegivel<Campo extends string, Condicao extends string>(
  clausula: Clausula<Campo, Condicao>,
  variante: Variante,
  condicoes: Record<Condicao, boolean>,
): boolean {
  const variantOk = !clausula.variante || clausula.variante === variante
  const condicaoOk = !clausula.condicao || condicoes[clausula.condicao]
  return variantOk && condicaoOk
}

export function selecionar<Campo extends string, Condicao extends string>(
  conteudo: Conteudo<Campo, Condicao>,
  variante: Variante,
  condicoes: Record<Condicao, boolean>,
): ConteudoSelecionado<Campo> {
  const clausulas: ClausulaSelecionada<Campo>[] = conteudo.clausulas
    .filter((clausula) => clausulaElegivel(clausula, variante, condicoes))
    .map((clausula) => ({
      id: clausula.id,
      titulo: clausula.titulo,
      caput: resolverCondicionais(clausula.caput, condicoes),
      paragrafos: clausula.paragrafos
        .filter((paragrafo) => !paragrafo.condicao || condicoes[paragrafo.condicao])
        .map((paragrafo) => ({ segmentos: resolverCondicionais(paragrafo.segmentos, condicoes) })),
    }))

  return {
    titulo: conteudo.titulo,
    preambulo: resolverCondicionais(conteudo.preambulo, condicoes),
    clausulas,
    localEData: resolverCondicionais(conteudo.localEData, condicoes),
  }
}

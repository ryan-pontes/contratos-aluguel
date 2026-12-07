/**
 * Terceira e quarta etapas do pipeline (ARCHITECTURE §Motor do template do contrato,
 * decisão 2): `resolverRefs` troca `{t:'ref'}` pelo ordinal por extenso da cláusula
 * numerada correspondente (ref para cláusula excluída — não numerada por `selecionar` —
 * é erro); `resolverVars` troca `{t:'var'}` pelo valor do campo (campo ausente/vazio é
 * erro apontando o campo, RF-04/RF-11) e `{t:'parte'}` pelo rótulo da parte (parte fora do
 * catálogo de `Conteudo.rotulosDePartes` é erro), coletando o conjunto de partes citadas
 * para `verificar` cruzar contra `partesQueAssinam`. Zero import de React/Vite.
 */

import type { ClausulaNumerada, ConteudoNumerado } from './numerar'
import type { SegmentoSelecionado } from './selecionar'
import type {
  ClausulaComSegmentos,
  ClausulaResolvida,
  ErroMotor,
  Parte,
  ResultadoMotor,
  SegmentoResolvido,
} from './tipos'

/** Segmento depois de `resolverRefs`: sem `{t:'ref'}` — toda referência já é texto. */
export type SegmentoSemRef<Campo extends string> =
  { t: 'texto'; valor: string } | { t: 'var'; campo: Campo } | { t: 'parte'; parte: Parte }

export type ClausulaSemRef<Campo extends string> = ClausulaComSegmentos<SegmentoSemRef<Campo>>

export type ConteudoSemRef<Campo extends string> = {
  titulo: string
  preambulo: SegmentoSemRef<Campo>[]
  clausulas: ClausulaSemRef<Campo>[]
  localEData: SegmentoSemRef<Campo>[]
}

function resolverRefsEmSegmentos<Campo extends string>(
  segmentos: SegmentoSelecionado<Campo>[],
  ordinalPorId: ReadonlyMap<string, string>,
  contexto: string,
  erros: ErroMotor[],
): SegmentoSemRef<Campo>[] {
  return segmentos.map((segmento) => {
    if (segmento.t !== 'ref') return segmento
    const ordinal = ordinalPorId.get(segmento.clausula)
    if (ordinal === undefined) {
      erros.push({ tipo: 'ref-invalida', clausula: contexto, referenciaPara: segmento.clausula })
      return { t: 'texto', valor: '' }
    }
    return { t: 'texto', valor: ordinal }
  })
}

function resolverRefsEmClausula<Campo extends string>(
  clausula: ClausulaNumerada<Campo>,
  ordinalPorId: ReadonlyMap<string, string>,
  erros: ErroMotor[],
): ClausulaSemRef<Campo> {
  return {
    id: clausula.id,
    ordinal: clausula.ordinal,
    titulo: clausula.titulo,
    caput: resolverRefsEmSegmentos(clausula.caput, ordinalPorId, clausula.id, erros),
    paragrafos: clausula.paragrafos.map((paragrafo) => ({
      rotulo: paragrafo.rotulo,
      segmentos: resolverRefsEmSegmentos(paragrafo.segmentos, ordinalPorId, clausula.id, erros),
    })),
  }
}

export function resolverRefs<Campo extends string>(
  conteudo: ConteudoNumerado<Campo>,
): ResultadoMotor<ConteudoSemRef<Campo>> {
  const ordinalPorId = new Map(
    conteudo.clausulas.map((clausula) => [clausula.id, clausula.ordinal]),
  )
  const erros: ErroMotor[] = []

  const clausulas = conteudo.clausulas.map((clausula) =>
    resolverRefsEmClausula(clausula, ordinalPorId, erros),
  )
  const preambulo = resolverRefsEmSegmentos(conteudo.preambulo, ordinalPorId, '(preâmbulo)', erros)
  const localEData = resolverRefsEmSegmentos(conteudo.localEData, ordinalPorId, '(fecho)', erros)

  if (erros.length > 0) return { status: 'erro', erros }
  return { status: 'ok', valor: { titulo: conteudo.titulo, preambulo, clausulas, localEData } }
}

export type ConteudoResolvidoSemAssinatura = {
  titulo: string
  preambulo: SegmentoResolvido[]
  clausulas: ClausulaResolvida[]
  localEData: SegmentoResolvido[]
}

function resolverVarsEmSegmentos<Campo extends string>(
  segmentos: SegmentoSemRef<Campo>[],
  campos: Partial<Record<Campo, string>>,
  rotulosDePartes: Record<Parte, string>,
  partesCitadas: Set<Parte>,
  erros: ErroMotor[],
): SegmentoResolvido[] {
  return segmentos.map((segmento) => {
    if (segmento.t === 'texto') return segmento

    if (segmento.t === 'var') {
      const valor = campos[segmento.campo]
      if (!valor) {
        erros.push({ tipo: 'campo-vazio', campo: segmento.campo })
        return { t: 'texto', valor: '' }
      }
      return { t: 'texto', valor }
    }

    const rotulo = rotulosDePartes[segmento.parte]
    if (rotulo === undefined) {
      erros.push({ tipo: 'parte-desconhecida', parte: segmento.parte })
      return { t: 'texto', valor: '' }
    }
    partesCitadas.add(segmento.parte)
    return { t: 'texto', valor: rotulo }
  })
}

export function resolverVars<Campo extends string>(
  conteudo: ConteudoSemRef<Campo>,
  campos: Partial<Record<Campo, string>>,
  rotulosDePartes: Record<Parte, string>,
): ResultadoMotor<{ resolvido: ConteudoResolvidoSemAssinatura; partesCitadas: Set<Parte> }> {
  const erros: ErroMotor[] = []
  const partesCitadas = new Set<Parte>()

  const clausulas: ClausulaResolvida[] = conteudo.clausulas.map((clausula) => ({
    id: clausula.id,
    ordinal: clausula.ordinal,
    titulo: clausula.titulo,
    caput: resolverVarsEmSegmentos(clausula.caput, campos, rotulosDePartes, partesCitadas, erros),
    paragrafos: clausula.paragrafos.map((paragrafo) => ({
      rotulo: paragrafo.rotulo,
      segmentos: resolverVarsEmSegmentos(
        paragrafo.segmentos,
        campos,
        rotulosDePartes,
        partesCitadas,
        erros,
      ),
    })),
  }))

  const preambulo = resolverVarsEmSegmentos(
    conteudo.preambulo,
    campos,
    rotulosDePartes,
    partesCitadas,
    erros,
  )
  const localEData = resolverVarsEmSegmentos(
    conteudo.localEData,
    campos,
    rotulosDePartes,
    partesCitadas,
    erros,
  )

  if (erros.length > 0) return { status: 'erro', erros }
  return {
    status: 'ok',
    valor: {
      resolvido: { titulo: conteudo.titulo, preambulo, clausulas, localEData },
      partesCitadas,
    },
  }
}

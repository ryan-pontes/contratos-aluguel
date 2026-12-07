/**
 * Quinta etapa do pipeline + orquestrador do motor (ARCHITECTURE §Motor do template do
 * contrato, decisão 2). `verificar`: (a) varre a saída já resolvida por marcador
 * residual (`{{`, `[`) — cinto e suspensório, já que `ClausulaResolvida` não aceita
 * `var`/`ref` no tipo; (b) cruza toda parte citada no AST (`partesCitadas`, coletado por
 * `resolverVars`) contra `partesQueAssinam` e falha se divergir em qualquer direção.
 * `gerarContrato` é o único ponto de entrada público do motor — a fronteira descrita na
 * story 03 ("entrada: conteúdo + variante + condições + campos + partes que assinam;
 * saída: contrato resolvido ou lista de erros"). `lintarReferenciasCondicionais` é um
 * lint de CONTEÚDO (não do pipeline de geração): roda sobre o conteúdo bruto, antes de
 * qualquer variante/condição concreta, e garante que uma cláusula só referencia outra
 * cláusula incondicional ou cuja condição esteja implícita em todos os contextos onde a
 * referência aparece — usado tanto pelo teste desta story quanto, depois, pela story 14
 * (conteúdo jurídico real) sobre o mesmo mecanismo. Zero import de React/Vite.
 */

import { numerar } from './numerar'
import { resolverRefs, resolverVars } from './resolver'
import type { ConteudoResolvidoSemAssinatura } from './resolver'
import { selecionar } from './selecionar'
import type {
  BlocoAssinatura,
  Clausula,
  ContratoResolvido,
  EntradaMotor,
  ErroMotor,
  Parte,
  ResultadoMotor,
  Segmento,
  SegmentoResolvido,
} from './tipos'

const MARCADORES_RESIDUAIS = ['{{', '[['] as const

function marcadoresResiduaisEm(segmentos: SegmentoResolvido[]): ErroMotor[] {
  const erros: ErroMotor[] = []
  for (const segmento of segmentos) {
    for (const marcador of MARCADORES_RESIDUAIS) {
      if (segmento.valor.includes(marcador)) {
        erros.push({ tipo: 'marcador-residual', trecho: segmento.valor })
      }
    }
  }
  return erros
}

/**
 * Verifica a saída já resolvida (sem `var`/`ref` no tipo) e produz o `ContratoResolvido`
 * final com o bloco de assinaturas, ou a lista de erros que bloqueia a geração.
 */
export function verificar(
  resolvido: ConteudoResolvidoSemAssinatura,
  partesCitadas: ReadonlySet<Parte>,
  partesQueAssinam: Parte[],
  rotulosDePartes: Record<Parte, string>,
): ResultadoMotor<ContratoResolvido> {
  const erros: ErroMotor[] = []

  erros.push(...marcadoresResiduaisEm(resolvido.preambulo))
  erros.push(...marcadoresResiduaisEm(resolvido.localEData))
  for (const clausula of resolvido.clausulas) {
    erros.push(...marcadoresResiduaisEm(clausula.caput))
    for (const paragrafo of clausula.paragrafos) {
      erros.push(...marcadoresResiduaisEm(paragrafo.segmentos))
    }
  }

  const conjuntoQueAssina = new Set(partesQueAssinam)
  for (const parte of partesCitadas) {
    if (!conjuntoQueAssina.has(parte)) {
      erros.push({ tipo: 'parte-sem-assinatura', parte })
    }
  }
  for (const parte of conjuntoQueAssina) {
    if (!partesCitadas.has(parte)) {
      erros.push({ tipo: 'parte-sem-citacao', parte })
    }
  }

  const assinaturas: BlocoAssinatura[] = []
  for (const parte of partesQueAssinam) {
    const rotulo = rotulosDePartes[parte]
    if (rotulo === undefined) {
      erros.push({ tipo: 'parte-desconhecida', parte })
      continue
    }
    assinaturas.push({ parte, rotulo })
  }

  if (erros.length > 0) return { status: 'erro', erros }

  return {
    status: 'ok',
    valor: {
      titulo: resolvido.titulo,
      preambulo: resolvido.preambulo,
      clausulas: resolvido.clausulas,
      localEData: resolvido.localEData,
      assinaturas,
    },
  }
}

/**
 * Único ponto de entrada público do motor: roda o pipeline inteiro
 * (`selecionar → numerar → resolverRefs → resolverVars → verificar`), parando na
 * primeira etapa que falhar.
 */
export function gerarContrato<Campo extends string, Condicao extends string>(
  entrada: EntradaMotor<Campo, Condicao>,
): ResultadoMotor<ContratoResolvido> {
  const selecionado = selecionar(entrada.conteudo, entrada.variante, entrada.condicoes)
  const numerado = numerar(selecionado)

  const semRef = resolverRefs(numerado)
  if (semRef.status === 'erro') return semRef

  const resolvido = resolverVars(semRef.valor, entrada.campos, entrada.conteudo.rotulosDePartes)
  if (resolvido.status === 'erro') return resolvido

  return verificar(
    resolvido.valor.resolvido,
    resolvido.valor.partesCitadas,
    entrada.partesQueAssinam,
    entrada.conteudo.rotulosDePartes,
  )
}

/** Erro do lint de conteúdo — ver doc do módulo. Não é um `ErroMotor` (não é runtime). */
export type ErroLintConteudo = {
  tipo: 'ref-condicional-nao-implicada'
  clausula: string
  referenciaPara: string
  condicoesImplicadas: string[]
  condicaoDoAlvo: string
}

/** Acumula, ao longo de um segmento, as condições garantidas verdadeiras no caminho até ele. */
function lintarSegmentos<Campo extends string, Condicao extends string>(
  segmentos: Segmento<Campo, Condicao>[],
  clausulaId: string,
  condicoesImplicadas: ReadonlySet<Condicao>,
  condicaoPorClausula: ReadonlyMap<string, Condicao | undefined>,
  erros: ErroLintConteudo[],
): void {
  for (const segmento of segmentos) {
    if (segmento.t === 'ref') {
      const condicaoDoAlvo = condicaoPorClausula.get(segmento.clausula)
      const alvoExiste = condicaoPorClausula.has(segmento.clausula)
      if (alvoExiste && condicaoDoAlvo !== undefined && !condicoesImplicadas.has(condicaoDoAlvo)) {
        erros.push({
          tipo: 'ref-condicional-nao-implicada',
          clausula: clausulaId,
          referenciaPara: segmento.clausula,
          condicoesImplicadas: [...condicoesImplicadas],
          condicaoDoAlvo,
        })
      }
      continue
    }
    if (segmento.t === 'condicional') {
      const comANovaCondicao = new Set(condicoesImplicadas)
      comANovaCondicao.add(segmento.condicao)
      lintarSegmentos(segmento.segmentos, clausulaId, comANovaCondicao, condicaoPorClausula, erros)
    }
  }
}

/**
 * Lint de conteúdo (não de runtime): uma cláusula só pode referenciar, via `{t:'ref'}`,
 * uma cláusula incondicional ou cuja condição esteja implicada em TODO caminho que leva
 * até a referência (condição da própria cláusula + de todo parágrafo/trecho condicional
 * ancestral) — senão existe uma combinação válida de variante+condições em que a
 * referência apontaria para uma cláusula excluída. Roda sobre o conteúdo bruto, antes de
 * `selecionar`; não depende de uma variante ou de um mapa de condições concreto.
 */
export function lintarReferenciasCondicionais<Campo extends string, Condicao extends string>(
  clausulas: Clausula<Campo, Condicao>[],
): ErroLintConteudo[] {
  const condicaoPorClausula = new Map(clausulas.map((c) => [c.id, c.condicao]))
  const erros: ErroLintConteudo[] = []

  for (const clausula of clausulas) {
    const condicoesDaClausula = new Set<Condicao>(
      clausula.condicao !== undefined ? [clausula.condicao] : [],
    )
    lintarSegmentos(clausula.caput, clausula.id, condicoesDaClausula, condicaoPorClausula, erros)
    for (const paragrafo of clausula.paragrafos) {
      const condicoesDoParagrafo = new Set(condicoesDaClausula)
      if (paragrafo.condicao !== undefined) condicoesDoParagrafo.add(paragrafo.condicao)
      lintarSegmentos(
        paragrafo.segmentos,
        clausula.id,
        condicoesDoParagrafo,
        condicaoPorClausula,
        erros,
      )
    }
  }

  return erros
}

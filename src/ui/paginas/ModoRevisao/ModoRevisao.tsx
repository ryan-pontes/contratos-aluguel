/**
 * "Modo revisão" (story 03, passo 9; ARCHITECTURE §Motor do template, decisão 2):
 * renderiza as duas variantes (casa/kitnet) do conteúdo fictício com TODAS as condições
 * ligadas, para o advogado revisar o texto estrutural. Variáveis aparecem destacadas
 * pelo nome do campo (não há dado real para preencher aqui); cada trecho condicional
 * aparece identificado pela condição, mesmo estando "incluído" — é exatamente o ponto:
 * mostrar onde as condições entram no texto. Pensado para impressão (ver `print:`).
 *
 * Deliberadamente NÃO reaproveita `selecionar`/`numerar`/`resolver` do pipeline de
 * geração: aquele pipeline resolve condições e devolve só texto, perdendo a marcação que
 * este modo existe para mostrar. Em vez disso lê `Conteudo` bruto direto e recalcula
 * apenas o que precisa (ordinal por cláusula, rótulo de parágrafo) com as mesmas funções
 * puras do motor — sem duplicar a lógica de numeração.
 *
 * Rota `#/revisao`, sem link na interface do casal. `dangerouslySetInnerHTML` é
 * proibido (ESLint `react/no-danger`) — toda renderização é via nós React a partir do
 * AST.
 */

import type { ReactNode } from 'react'
import { ordinalPorExtenso } from '../../../dominio/ordinal'
import { rotulosDeParagrafosExtras } from '../../../dominio/motor/numerar'
import { contratoResidencial } from '../../../conteudo/contrato-residencial'
import type { Clausula, Segmento, Variante } from '../../../dominio/motor/tipos'
import type { CampoId } from '../../../conteudo/contrato-residencial'
import type { CondicaoId } from '../../../conteudo/condicoes'

const VARIANTES: Variante[] = ['casa', 'kitnet']

function clausulasDaVariante(variante: Variante): Clausula<CampoId, CondicaoId>[] {
  return contratoResidencial.clausulas.filter(
    (clausula) => !clausula.variante || clausula.variante === variante,
  )
}

function renderSegmentos(
  segmentos: Segmento<CampoId, CondicaoId>[],
  ordinalPorId: ReadonlyMap<string, string>,
  keyPrefix: string,
): ReactNode {
  return segmentos.map((segmento, indice) => {
    const key = `${keyPrefix}-${indice}`

    if (segmento.t === 'texto') {
      return <span key={key}>{segmento.valor}</span>
    }

    if (segmento.t === 'var') {
      return (
        <mark
          key={key}
          title={`Campo: ${segmento.campo}`}
          className="bg-accent/15 text-accent rounded-xs px-1 font-medium"
        >
          {`{${segmento.campo}}`}
        </mark>
      )
    }

    if (segmento.t === 'parte') {
      return (
        <mark
          key={key}
          title={`Parte: ${segmento.parte}`}
          className="bg-accent/15 text-accent rounded-xs px-1 font-medium"
        >
          {`[${segmento.parte}]`}
        </mark>
      )
    }

    if (segmento.t === 'ref') {
      // Resolve só para o ordinal (ex.: "Quarta"), igual a `resolverRefs` do motor — o
      // conteúdo já escreve "Cláusula " como texto literal antes do `{t:'ref'}`.
      const ordinal = ordinalPorId.get(segmento.clausula)
      if (ordinal === undefined) {
        return (
          <mark key={key} className="bg-error/15 text-error rounded-xs px-1 font-medium">
            {`[ref inválida: ${segmento.clausula}]`}
          </mark>
        )
      }
      return <span key={key}>{ordinal}</span>
    }

    // segmento.t === 'condicional'
    return (
      <span
        key={key}
        title={`Trecho condicional: ${segmento.condicao}`}
        className="border-warning/50 rounded-xs border px-1"
      >
        <span className="text-warning mr-1 align-top text-[10px] font-semibold uppercase">
          {segmento.condicao}
        </span>
        {renderSegmentos(segmento.segmentos, ordinalPorId, key)}
      </span>
    )
  })
}

function ClausulaRevisao({
  clausula,
  ordinal,
  ordinalPorId,
}: {
  clausula: Clausula<CampoId, CondicaoId>
  ordinal: string
  ordinalPorId: ReadonlyMap<string, string>
}) {
  const rotulos = rotulosDeParagrafosExtras(clausula.paragrafos.length)

  return (
    <section className="mb-6">
      <h3 className="font-display mb-2 text-base font-semibold">
        {`CLÁUSULA ${ordinal.toUpperCase()} – ${clausula.titulo.toUpperCase()}`}
      </h3>
      <p className="mb-2 leading-relaxed">
        {renderSegmentos(clausula.caput, ordinalPorId, `${clausula.id}-caput`)}
      </p>
      {clausula.paragrafos.map((paragrafo, indice) => (
        <p key={indice} className="mb-2 leading-relaxed">
          {paragrafo.condicao && (
            <span className="text-warning mr-1 align-top text-[10px] font-semibold uppercase">
              {paragrafo.condicao}
            </span>
          )}
          <strong>{rotulos[indice]}. </strong>
          {renderSegmentos(paragrafo.segmentos, ordinalPorId, `${clausula.id}-p${indice}`)}
        </p>
      ))}
    </section>
  )
}

const SEM_REFERENCIAS: ReadonlyMap<string, string> = new Map()

export default function ModoRevisao() {
  return (
    <main className="bg-bg text-text mx-auto max-w-3xl px-4 py-6 print:px-0 print:py-0">
      <h1 className="font-display mb-1 text-xl font-semibold">Modo revisão</h1>
      <p className="text-text-muted mb-6 text-sm">
        As duas variantes do template, com todas as condições ligadas — para revisão jurídica.
        Campos aparecem como <code>{'{nome.do.campo}'}</code>; trechos condicionais, com a condição
        marcada. Não é um contrato gerado.
      </p>

      <section className="mb-8">
        <h2 className="font-display mb-2 text-lg font-semibold">Preâmbulo</h2>
        <p className="leading-relaxed">
          {renderSegmentos(contratoResidencial.preambulo, SEM_REFERENCIAS, 'preambulo')}
        </p>
      </section>

      {VARIANTES.map((variante) => {
        const clausulas = clausulasDaVariante(variante)
        const ordinalPorId = new Map<string, string>(
          clausulas.map((clausula, indice) => [clausula.id, ordinalPorExtenso(indice + 1)]),
        )
        return (
          <section key={variante} className="mb-8">
            <h2 className="font-display mb-3 text-lg font-semibold capitalize">
              Variante: {variante}
            </h2>
            {clausulas.map((clausula) => (
              <ClausulaRevisao
                key={clausula.id}
                clausula={clausula}
                ordinal={ordinalPorId.get(clausula.id) ?? ''}
                ordinalPorId={ordinalPorId}
              />
            ))}
          </section>
        )
      })}

      <section>
        <h2 className="font-display mb-2 text-lg font-semibold">Fecho</h2>
        <p className="mb-2 leading-relaxed">
          {renderSegmentos(contratoResidencial.localEData, SEM_REFERENCIAS, 'fecho')}
        </p>
        <ul className="text-text-muted list-none text-sm">
          {Object.entries(contratoResidencial.rotulosDePartes).map(([parte, rotulo]) => (
            <li key={parte}>{rotulo}</li>
          ))}
        </ul>
      </section>
    </main>
  )
}

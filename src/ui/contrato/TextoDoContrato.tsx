/**
 * Texto do contrato já resolvido pelo motor (`src/dominio/motor/verificar.ts`) — componente só
 * de apresentação, sem estado e sem import de `Store`/rota: a story 10 reutiliza exatamente
 * este componente para a impressão (A4), então ele não pode depender de nada da tela que o
 * chama. HTML semântico (título, seções de cláusula, bloco de assinatura), zero
 * `dangerouslySetInnerHTML` — todo texto já vem como `SegmentoResolvido[]` (só `{t:'texto'}`,
 * RF-04), junta-se em uma string por parágrafo e entra como filho de texto comum do React.
 *
 * Nomes de classe (`documento`, `titulo-contrato`, `clausula-titulo`, `bloco-assinatura`,
 * `linha`) seguem `docs/DESIGN.md` §Especificação da folha A4 — a story 10 estiliza a impressão
 * em cima deles; aqui ganham só utilitários Tailwind para a prévia em tela ficar legível
 * (preto no branco, igual ao papel, independente do tema claro/escuro da interface).
 */
import type {
  ClausulaResolvida,
  ContratoResolvido,
  SegmentoResolvido,
} from '../../dominio/motor/tipos'

export interface LinhaDeAssinatura {
  papel: string
  nome: string
  cpf: string
}

export interface TextoDoContratoProps {
  contrato: ContratoResolvido
  linhasDeAssinatura: LinhaDeAssinatura[]
}

function textoDosSegmentos(segmentos: SegmentoResolvido[]): string {
  return segmentos.map((segmento) => segmento.valor).join('')
}

function Clausula({ clausula }: { clausula: ClausulaResolvida }) {
  return (
    <section>
      <h3 className="clausula-titulo mt-6 mb-2 font-semibold">
        {`CLÁUSULA ${clausula.ordinal.toUpperCase()} – ${clausula.titulo.toUpperCase()}`}
      </h3>
      <p className="mb-2 leading-relaxed">{textoDosSegmentos(clausula.caput)}</p>
      {clausula.paragrafos.map((paragrafo, indice) => (
        <p key={indice} className="mb-2 leading-relaxed">
          {paragrafo.rotulo && <strong>{paragrafo.rotulo}. </strong>}
          {textoDosSegmentos(paragrafo.segmentos)}
        </p>
      ))}
    </section>
  )
}

export default function TextoDoContrato({ contrato, linhasDeAssinatura }: TextoDoContratoProps) {
  return (
    <article className="documento bg-surface text-text font-display rounded-lg p-4 sm:p-8">
      {/* h2/h3 e não h1/h2: o documento sempre aparece dentro de uma tela que já tem o seu h1. */}
      <h2 className="titulo-contrato mb-4 text-center font-semibold uppercase">
        {contrato.titulo}
      </h2>

      <p className="mb-4 leading-relaxed">{textoDosSegmentos(contrato.preambulo)}</p>

      {contrato.clausulas.map((clausula) => (
        <Clausula key={clausula.id} clausula={clausula} />
      ))}

      <p className="fecho mt-6 leading-relaxed">{textoDosSegmentos(contrato.localEData)}</p>

      <section className="bloco-assinatura mt-8">
        {linhasDeAssinatura.map((linha, indice) => (
          <div key={indice} className="linha pt-1">
            <p className="font-semibold">{linha.nome}</p>
            <p className="papel-assinatura">
              {linha.papel} — CPF nº {linha.cpf}
            </p>
          </div>
        ))}
      </section>
    </article>
  )
}

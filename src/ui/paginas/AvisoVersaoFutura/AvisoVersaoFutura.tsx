/**
 * Arquivo salvo por uma versão mais nova do app (`obterSituacao().tipo === 'versao-futura'`).
 * ARCHITECTURE §Migração só define o comportamento de dados ("aviso... e aborta sem tocar nos
 * dados"); não existe texto literal em UX.md para esta tela — nenhuma das 10 telas do mapa
 * cobre esse estado, só o `indisponivel` (aba anônima) tem copy pronta. Texto abaixo é
 * [INFERÊNCIA] própria, no mesmo tom das demais mensagens de UX.md (direto, sem jargão).
 *
 * Bloqueia a tela toda (sem ação) de propósito: como `store.ts` não sobrescreve o dado mais
 * novo ao detectar essa situação, mas o resto do app segue operando sobre um Store vazio em
 * memória, deixar a pessoa prosseguir e eventualmente salvar algo chamaria `gravar()` e
 * destruiria silenciosamente os dados mais novos — por isso aqui não há "Preencher agora".
 */
import { useFocoDeRota } from '../../usarFocoDeRota'
import { IconeAtencao } from '../../componentes/icones'

const TITULO = 'Os dados salvos aqui são de uma versão mais nova deste site'
const TEXTO =
  'Para não arriscar perder nada, não tocamos no que já estava salvo. Atualize a página ou volte depois de uma atualização deste site para continuar.'

export default function AvisoVersaoFutura() {
  const refTitulo = useFocoDeRota<HTMLHeadingElement>(TITULO)

  return (
    <main className="bg-bg text-text flex min-h-screen flex-col items-center justify-center gap-4 px-4 py-12 text-center">
      <IconeAtencao className="text-warning size-12" />
      <h1 ref={refTitulo} tabIndex={-1} className="max-w-md text-xl font-semibold outline-none">
        {TITULO}
      </h1>
      <p className="text-text-muted max-w-md text-base">{TEXTO}</p>
    </main>
  )
}

/**
 * Aba anônima/privada (UX §10 "Sem armazenamento (aba anônima)") — cobre a tela toda, sem
 * nenhuma ação dentro da aba (nem "Voltar para o início": não há nada funcional para voltar a,
 * já que nada vai ser salvo). Texto literal de UX §10. Detectado por `obterSituacao()` antes de
 * qualquer campo, em `App.tsx`.
 */
import { useFocoDeRota } from '../../usarFocoDeRota'
import { IconeAtencao } from '../../componentes/icones'

const TEXTO =
  'Este navegador não vai guardar seus dados agora (aba anônima ou privada). Abra o site numa aba comum para continuar.'

export default function AvisoSemArmazenamento() {
  const refTitulo = useFocoDeRota<HTMLHeadingElement>(TEXTO)

  return (
    <main className="bg-bg text-text flex min-h-screen flex-col items-center justify-center gap-4 px-4 py-12 text-center">
      <IconeAtencao className="text-warning size-12" />
      <h1 ref={refTitulo} tabIndex={-1} className="max-w-md text-xl font-semibold outline-none">
        {TEXTO}
      </h1>
    </main>
  )
}

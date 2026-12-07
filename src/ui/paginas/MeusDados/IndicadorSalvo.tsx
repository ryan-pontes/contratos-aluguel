/**
 * "Salvo." discreto no topo da seção, some em 2s (`docs/UX.md` §2 e §11). Região `aria-live`
 * já existe no DOM antes do texto aparecer — mudar o conteúdo de um nó recém-criado nem sempre
 * é anunciado por leitor de tela; o nó precisa estar presente de antemão. Ciclo de exibição em
 * `useIndicadorSalvo.ts`.
 */
export default function IndicadorSalvo({ mostrar }: { mostrar: boolean }) {
  return (
    <p role="status" aria-live="polite" className="text-success min-h-6 text-sm font-semibold">
      {mostrar ? 'Salvo.' : ''}
    </p>
  )
}

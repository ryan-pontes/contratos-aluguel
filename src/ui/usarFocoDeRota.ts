/**
 * Ao montar uma tela, move o foco para o título e atualiza o título do documento — regra geral
 * de navegação (story 05, ponto 2) e UX §13 Acessibilidade ("ao avançar de passo/tela, o foco
 * vai para o título"). Cada tela chama isto uma vez e aplica o `ref` devolvido ao seu `<h1>`
 * (que precisa de `tabIndex={-1}` para poder receber foco por script sem entrar na ordem de Tab).
 */
import { useEffect, useRef } from 'react'

const NOME_APP = 'Contratos de Aluguel'

export function useFocoDeRota<T extends HTMLElement>(titulo: string): React.RefObject<T | null> {
  const ref = useRef<T>(null)

  useEffect(() => {
    document.title = `${titulo} · ${NOME_APP}`
    ref.current?.focus()
  }, [titulo])

  return ref
}

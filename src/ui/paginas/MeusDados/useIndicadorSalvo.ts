/**
 * Ciclo "aparece agora, esconde sozinho em 2s" do indicador "Salvo." (`docs/UX.md` §2/§11) —
 * separado de `IndicadorSalvo.tsx` para aquele arquivo exportar só o componente (Fast Refresh).
 * O temporizador vive numa ref (não em state): acionar de novo antes dos 2s passarem cancela o
 * anterior e recomeça a contagem, em vez de esconder no meio de uma segunda gravação.
 */
import { useEffect, useRef, useState } from 'react'

export function useIndicadorSalvo(): [boolean, () => void] {
  const [mostrar, setMostrar] = useState(false)
  const idTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (idTimeout.current) clearTimeout(idTimeout.current)
    }
  }, [])

  function acionar(): void {
    if (idTimeout.current) clearTimeout(idTimeout.current)
    setMostrar(true)
    idTimeout.current = setTimeout(() => setMostrar(false), 2000)
  }

  return [mostrar, acionar]
}

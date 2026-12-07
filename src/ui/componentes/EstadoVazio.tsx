/**
 * Estado vazio (DESIGN.md §Componentes base) — ícone de linha simples + título + texto + botão
 * primário de ação. Ex.: "Nenhum imóvel cadastrado ainda".
 */
import Botao from './Botao'
import { IconeDocumento } from './icones'

export interface EstadoVazioProps {
  titulo: string
  texto: string
  textoAcao: string
  aoAcionar: () => void
}

export default function EstadoVazio({ titulo, texto, textoAcao, aoAcionar }: EstadoVazioProps) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
      <IconeDocumento className="text-text-faint size-12" />
      <p className="text-lg font-semibold">{titulo}</p>
      <p className="text-text-muted max-w-sm text-base">{texto}</p>
      <Botao onClick={aoAcionar} className="mt-2">
        {textoAcao}
      </Botao>
    </div>
  )
}

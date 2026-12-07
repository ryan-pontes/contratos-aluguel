/**
 * Passo 4a — escolha do tipo de garantia (`docs/UX.md` §5, tela 4a). 4 cartões exclusivos,
 * pré-marcado o padrão do casal (`Padroes.garantiaHabitual`).
 */
import Botao from '../../componentes/Botao'
import EscolhaEmCartoes from '../../componentes/EscolhaEmCartoes'
import { CARTOES_GARANTIA, type TipoGarantia } from './garantiaCampos'

export interface Passo4aEscolhaGarantiaProps {
  tipoSelecionado: TipoGarantia | null
  erro?: string
  aoSelecionar: (tipo: TipoGarantia) => void
  aoContinuar: () => void
  aoVoltar: () => void
}

export default function Passo4aEscolhaGarantia({
  tipoSelecionado,
  erro,
  aoSelecionar,
  aoContinuar,
  aoVoltar,
}: Passo4aEscolhaGarantiaProps) {
  return (
    <div className="flex flex-col gap-6">
      <EscolhaEmCartoes
        rotulo="Como vai funcionar a garantia?"
        rotuloOculto
        opcoes={CARTOES_GARANTIA}
        valorSelecionado={tipoSelecionado}
        aoSelecionar={(v) => aoSelecionar(v as TipoGarantia)}
        erro={erro}
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <Botao variante="primario" onClick={aoContinuar}>
          Continuar
        </Botao>
        <Botao variante="secundario" onClick={aoVoltar}>
          Voltar
        </Botao>
      </div>
    </div>
  )
}

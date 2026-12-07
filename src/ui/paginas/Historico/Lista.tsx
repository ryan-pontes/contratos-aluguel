/**
 * Lista do histórico (`docs/UX.md` §8) — `EstadoVazio` sem contratos, senão um `ItemHistorico`
 * por contrato. Só apresentação: navegação e gravação vivem em `Historico.tsx`.
 */
import EstadoVazio from '../../componentes/EstadoVazio'
import type { ContratoGerado } from '../../../armazenamento/esquema'
import ItemHistorico from './ItemHistorico'
import type { StatusContrato } from './statusContrato'

export interface ItemDeHistorico {
  contrato: ContratoGerado
  status: StatusContrato
}

export interface ListaProps {
  itens: ItemDeHistorico[]
  aoNovoContrato: () => void
  aoVer: (contrato: ContratoGerado) => void
  aoRenovar: (contrato: ContratoGerado) => void
  aoDuplicar: (contrato: ContratoGerado) => void
}

export default function Lista({ itens, aoNovoContrato, aoVer, aoRenovar, aoDuplicar }: ListaProps) {
  if (itens.length === 0) {
    return (
      <EstadoVazio
        titulo="Nenhum contrato gerado ainda"
        texto="Quando você gerar um contrato, ele aparece aqui."
        textoAcao="Novo contrato"
        aoAcionar={aoNovoContrato}
      />
    )
  }

  return (
    <ul className="flex flex-col gap-4">
      {itens.map(({ contrato, status }) => (
        <ItemHistorico
          key={contrato.id}
          contrato={contrato}
          status={status}
          aoVer={() => aoVer(contrato)}
          aoRenovar={() => aoRenovar(contrato)}
          aoDuplicar={() => aoDuplicar(contrato)}
        />
      ))}
    </ul>
  )
}

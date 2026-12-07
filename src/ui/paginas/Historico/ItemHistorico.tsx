/**
 * Um contrato na lista do histórico (`docs/UX.md` §8) — inquilino, imóvel, data, status
 * "ativo"/"vencido" (badge com texto, nunca só cor, UX §13), e as três ações "Ver"/"Renovar"/
 * "Duplicar". Só apresentação: quem decide o que cada ação faz é `Historico.tsx`.
 */
import { calcularTerminoContrato } from '../../../dominio/datas'
import type { ContratoGerado } from '../../../armazenamento/esquema'
import Botao from '../../componentes/Botao'
import { resumoImovel } from '../Assistente/resumoConferencia'
import type { StatusContrato } from './statusContrato'

export interface ItemHistoricoProps {
  contrato: ContratoGerado
  status: StatusContrato
  aoVer: () => void
  aoRenovar: () => void
  aoDuplicar: () => void
}

const ROTULO_STATUS: Record<StatusContrato, string> = { ativo: 'Ativo', vencido: 'Vencido' }
const CLASSES_STATUS: Record<StatusContrato, string> = {
  ativo: 'bg-success/10 text-success',
  vencido: 'bg-surface-2 text-text-muted',
}

function dataCurta(data: { ano: number; mes: number; dia: number }): string {
  const dia = String(data.dia).padStart(2, '0')
  const mes = String(data.mes).padStart(2, '0')
  return `${dia}/${mes}/${data.ano}`
}

export default function ItemHistorico({
  contrato,
  status,
  aoVer,
  aoRenovar,
  aoDuplicar,
}: ItemHistoricoProps) {
  const { dados } = contrato
  const termino = calcularTerminoContrato(dados.dataInicio, dados.prazoMeses)

  return (
    <li className="border-border bg-surface flex flex-col gap-4 rounded-lg border px-[16px] py-4 sm:p-6">
      <div>
        <span
          className={`mb-1 inline-block rounded-sm px-2 py-0.5 text-sm font-semibold ${CLASSES_STATUS[status]}`}
        >
          {ROTULO_STATUS[status]}
        </span>
        <p className="text-lg font-semibold">{dados.inquilino.nome}</p>
        <p className="text-text-muted text-base">
          {resumoImovel(dados.imovel, dados.aluguelCentavos)}
        </p>
        <p className="text-text-muted text-base">
          De {dataCurta(dados.dataInicio)} a {dataCurta(termino)}
        </p>
      </div>
      {/* Uma ação por linha no celular, três colunas iguais a partir de 640px: com flex-wrap,
          "Duplicar" caía sozinho na segunda linha e ganhava um destaque que não tem. "Ver" vem
          primeiro, como secundário destacado: com N contratos, botão principal em cada item daria
          N botões principais na tela. */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <Botao
          variante="destaque"
          onClick={aoVer}
          aria-label={`Ver contrato de ${dados.inquilino.nome}`}
        >
          Ver
        </Botao>
        <Botao
          variante="secundario"
          onClick={aoRenovar}
          aria-label={`Renovar contrato de ${dados.inquilino.nome}`}
        >
          Renovar
        </Botao>
        <Botao
          variante="secundario"
          onClick={aoDuplicar}
          aria-label={`Duplicar contrato de ${dados.inquilino.nome}`}
        >
          Duplicar
        </Botao>
      </div>
    </li>
  )
}

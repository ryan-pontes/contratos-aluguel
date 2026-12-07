/**
 * Status "ativo"/"vencido" de um contrato do histórico (`docs/UX.md` §8, RF-07) — calculado só
 * pela data de término do snapshot (`calcularTerminoContrato`) contra hoje, sem nenhuma regra
 * jurídica adicional de vigência (story 11, "Fora do escopo"). Comparação de `DataCivil` por
 * tupla (ano, mês, dia) — nunca `Date` (`src/dominio/datas.ts`: "fuso horário corromperia
 * aritmética de calendário").
 */
import { calcularTerminoContrato, type DataCivil } from '../../../dominio/datas'
import type { ContratoDados } from '../../../armazenamento/esquema'

export type StatusContrato = 'ativo' | 'vencido'

function comparar(a: DataCivil, b: DataCivil): number {
  if (a.ano !== b.ano) return a.ano - b.ano
  if (a.mes !== b.mes) return a.mes - b.mes
  return a.dia - b.dia
}

/** "ativo" até o próprio dia de término (inclusive); "vencido" a partir do dia seguinte. */
export function statusDoContrato(dados: ContratoDados, hoje: DataCivil): StatusContrato {
  const termino = calcularTerminoContrato(dados.dataInicio, dados.prazoMeses)
  return comparar(hoje, termino) > 0 ? 'vencido' : 'ativo'
}

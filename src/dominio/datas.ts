/**
 * Datas civis puras (ARCHITECTURE §Funções puras críticas, decisão 6). Nunca `Date` nativo —
 * fuso horário corromperia aritmética de calendário em build estático servido globalmente.
 * Zero import de React/Vite.
 */

export type DataCivil = {
  ano: number
  mes: number // 1–12
  dia: number // 1–31
}

const DIAS_POR_MES = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const

function isAnoBissexto(ano: number): boolean {
  return (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0
}

/** Quantidade de dias de um mês (1–12) em um dado ano, considerando ano bissexto. */
export function diasNoMes(ano: number, mes: number): number {
  if (mes === 2 && isAnoBissexto(ano)) return 29
  return DIAS_POR_MES[mes - 1]
}

/**
 * Soma `n` meses a uma data civil. Quando o dia de origem não existe no mês de destino
 * (ex.: 31/01 + 1 mês), faz o clamp para o último dia desse mês (ex.: 28 ou 29/02).
 */
export function somarMeses(data: DataCivil, n: number): DataCivil {
  const totalMeses = data.mes - 1 + n
  const anoDestino = data.ano + Math.floor(totalMeses / 12)
  const mesIndex = ((totalMeses % 12) + 12) % 12 // módulo seguro para n negativo
  const mesDestino = mesIndex + 1
  const diaDestino = Math.min(data.dia, diasNoMes(anoDestino, mesDestino))
  return { ano: anoDestino, mes: mesDestino, dia: diaDestino }
}

/** Subtrai 1 dia de uma data civil, cruzando mês/ano quando necessário. */
export function subtrairUmDia(data: DataCivil): DataCivil {
  if (data.dia > 1) return { ...data, dia: data.dia - 1 }
  const mesAnterior = data.mes === 1 ? 12 : data.mes - 1
  const anoAnterior = data.mes === 1 ? data.ano - 1 : data.ano
  return { ano: anoAnterior, mes: mesAnterior, dia: diasNoMes(anoAnterior, mesAnterior) }
}

/**
 * Data de término do contrato: véspera do dia de igual número no mês de destino
 * (início + N meses − 1 dia). Quando o mês de destino não tem esse dia, o contrato
 * termina no último dia dele: 31/01 + 1 mês termina em 28/02, não em 27/02.
 * INFERÊNCIA pendente de validação jurídica, ver docs/ARCHITECTURE.md (regra de término).
 */
export function calcularTerminoContrato(inicio: DataCivil, prazoMeses: number): DataCivil {
  if (inicio.dia === 1) return subtrairUmDia(somarMeses(inicio, prazoMeses))
  const destino = somarMeses({ ...inicio, dia: 1 }, prazoMeses)
  return { ...destino, dia: Math.min(inicio.dia - 1, diasNoMes(destino.ano, destino.mes)) }
}

const MESES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const

/**
 * Data por extenso no formato de redação de contrato: dia numérico (1º com indicador
 * ordinal, nunca "primeiro"; demais dias como número), mês por nome completo em
 * minúsculas, ano numérico (ex.: "15 de dezembro de 2025", "1º de março de 2026").
 * `mes` fora de 1–12: `RangeError`.
 */
export function dataPorExtenso(data: DataCivil): string {
  if (!Number.isInteger(data.mes) || data.mes < 1 || data.mes > 12) {
    throw new RangeError(`dataPorExtenso: mês ${data.mes} está fora da faixa 1–12.`)
  }
  const dia = data.dia === 1 ? '1º' : String(data.dia)
  return `${dia} de ${MESES[data.mes - 1]} de ${data.ano}`
}

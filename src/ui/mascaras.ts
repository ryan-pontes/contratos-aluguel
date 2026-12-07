/**
 * Máscaras de digitação (CPF, CEP, telefone, data, moeda) — `CampoMascarado` (story 05) é o
 * único consumidor da UI. Funções puras, zero import de React/Vite, para poderem ser testadas
 * isoladamente da renderização (mesmo padrão de `src/dominio/`).
 *
 * Moeda: "estilo caixa" — os dígitos entram pela direita (quem digita "1","7","5","0","0","0"
 * vê "1,00" → "17,00" → "175,00" → "1.750,00" → "17.500,00" → "175.000,00"), porque o valor
 * guardado é sempre a string de dígitos inteira lida como centavos (`digitosParaCentavos`).
 * Colar texto usa uma leitura diferente (`analisarColagemMoeda`): decide se o texto colado já
 * tem separador decimal (","), para que colar "1750" e colar "1.750,00" caiam no mesmo valor
 * (ambos "mil setecentos e cinquenta reais"), o que não seria possível com a regra de dígito
 * único usada na digitação.
 */
import type { DataCivil } from '../dominio/datas'

/** Remove tudo que não é dígito 0–9. */
export function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, '')
}

/** "123.456.789-09" (progressivo: aceita qualquer quantidade de dígitos já digitados). */
export function aplicarMascaraCPF(valorDigitado: string): string {
  const d = somenteDigitos(valorDigitado).slice(0, 11)
  let saida = d.slice(0, 3)
  if (d.length > 3) saida += '.' + d.slice(3, 6)
  if (d.length > 6) saida += '.' + d.slice(6, 9)
  if (d.length > 9) saida += '-' + d.slice(9, 11)
  return saida
}

/** "88000-000" (progressivo). */
export function aplicarMascaraCEP(valorDigitado: string): string {
  const d = somenteDigitos(valorDigitado).slice(0, 8)
  let saida = d.slice(0, 5)
  if (d.length > 5) saida += '-' + d.slice(5, 8)
  return saida
}

/**
 * "(47) 99876-5432" (celular, 9 dígitos locais) ou "(47) 3344-5566" (fixo, 8 dígitos locais).
 * Decide o formato pelo primeiro dígito do número local: em qualquer DDD brasileiro, só
 * celular começa com "9" — não há como adivinhar pela quantidade de dígitos ainda digitados.
 */
export function aplicarMascaraTelefone(valorDigitado: string): string {
  const d = somenteDigitos(valorDigitado).slice(0, 11)
  if (d.length === 0) return ''
  if (d.length <= 2) return `(${d}`

  const ddd = d.slice(0, 2)
  const resto = d.slice(2)
  const celular = resto.startsWith('9')
  const tamanhoPrimeiroBloco = celular ? 5 : 4
  const primeiroBloco = resto.slice(0, tamanhoPrimeiroBloco)
  const segundoBloco = resto.slice(tamanhoPrimeiroBloco, tamanhoPrimeiroBloco + 4)

  let saida = `(${ddd}) ${primeiroBloco}`
  if (segundoBloco) saida += `-${segundoBloco}`
  return saida
}

/** "dd/mm/aaaa" (progressivo). */
export function aplicarMascaraData(valorDigitado: string): string {
  const d = somenteDigitos(valorDigitado).slice(0, 8)
  let saida = d.slice(0, 2)
  if (d.length > 4) saida += '/' + d.slice(2, 4) + '/' + d.slice(4, 8)
  else if (d.length > 2) saida += '/' + d.slice(2, 4)
  return saida
}

/**
 * Converte os 8 dígitos de "dd/mm/aaaa" em `DataCivil`. Devolve `null` enquanto a digitação
 * não chegou a 8 dígitos — não valida o calendário (isso é `dataCivilSchema`, no armazenamento,
 * no momento em que o formulário tenta avançar).
 */
export function dataDigitosParaCivil(valorDigitado: string): DataCivil | null {
  const d = somenteDigitos(valorDigitado)
  if (d.length !== 8) return null
  return { dia: Number(d.slice(0, 2)), mes: Number(d.slice(2, 4)), ano: Number(d.slice(4, 8)) }
}

/** `DataCivil` completa de volta para os 8 dígitos que `aplicarMascaraData` espera exibir. */
export function dataCivilParaDigitos(data: DataCivil): string {
  const dia = String(data.dia).padStart(2, '0')
  const mes = String(data.mes).padStart(2, '0')
  const ano = String(data.ano).padStart(4, '0')
  return `${dia}${mes}${ano}`
}

/** Quantidade máxima de dígitos aceitos num campo de moeda — teto de R$ 9.999.999.999,99. */
const MAX_DIGITOS_MOEDA = 12

function agruparMilhares(valor: string): string {
  return valor.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** Centavos (inteiro) → "1.750,00". Negativo ou fracionário é tratado como 0 (nunca ocorre
 * vindo de `digitosParaCentavos`/`analisarColagemMoeda`, que só devolvem inteiro ≥ 0). */
export function formatarCentavos(centavosBruto: number): string {
  const centavos = Number.isFinite(centavosBruto) ? Math.max(0, Math.trunc(centavosBruto)) : 0
  const reais = Math.trunc(centavos / 100)
  const parteCentavos = String(centavos % 100).padStart(2, '0')
  return `${agruparMilhares(String(reais))},${parteCentavos}`
}

/** Texto digitado (ou colado) → centavos, lendo a string de dígitos inteira como centavos
 * ("estilo caixa"). Usado a cada tecla — por isso lê o valor exibido completo, não só a tecla. */
export function digitosParaCentavos(valorDigitado: string): number {
  const digitos = somenteDigitos(valorDigitado).slice(-MAX_DIGITOS_MOEDA)
  return digitos === '' ? 0 : Number(digitos)
}

/**
 * Texto colado → centavos, com leitura "de reais" (não "estilo caixa"): com vírgula, a parte
 * depois dela são os centavos ("1.750,00" e "1.750,5" → 175000 e 175050); sem vírgula, o texto
 * inteiro é lido como reais ("1750" → 175000, igual a "1.750,00"). Devolve `null` para texto
 * sem nenhum dígito (colagem que não é valor nenhum).
 */
export function analisarColagemMoeda(texto: string): number | null {
  const limpo = texto.trim()
  if (limpo === '') return null

  // Formato americano ("1,750.00"): vírgula de milhar e ponto decimal no fim. Sem este caso, a
  // vírgula era lida como decimal e R$ 1.750,00 virava R$ 1,75.
  const americano = /^\D*(\d{1,3}(?:,\d{3})+)\.(\d{1,2})\D*$/.exec(limpo)
  if (americano) {
    return Number(somenteDigitos(americano[1])) * 100 + Number(americano[2].padEnd(2, '0'))
  }

  if (limpo.includes(',')) {
    const [parteReais, parteCentavos = ''] = limpo.split(',')
    const digitosReais = somenteDigitos(parteReais)
    const digitosCentavos = somenteDigitos(parteCentavos).padEnd(2, '0').slice(0, 2)
    if (digitosReais === '' && digitosCentavos === '00') return null
    return Number(digitosReais || '0') * 100 + Number(digitosCentavos)
  }

  const digitos = somenteDigitos(limpo)
  if (digitos === '') return null
  return Number(digitos.slice(-MAX_DIGITOS_MOEDA)) * 100
}

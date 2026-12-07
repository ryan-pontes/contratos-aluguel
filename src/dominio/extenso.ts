/**
 * Valor por extenso em português do Brasil, domínio de moeda (R$ 0,01 a R$ 999.999,99).
 * Implementação própria (ARCHITECTURE §Funções puras críticas, decisão 6) — zero import de
 * React/Vite, zero uso de `Date`.
 */

const UNIDADES = [
  '',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
] as const

const DEZ_A_DEZENOVE = [
  'dez',
  'onze',
  'doze',
  'treze',
  'quatorze',
  'quinze',
  'dezesseis',
  'dezessete',
  'dezoito',
  'dezenove',
] as const

const DEZENAS = [
  '',
  '',
  'vinte',
  'trinta',
  'quarenta',
  'cinquenta',
  'sessenta',
  'setenta',
  'oitenta',
  'noventa',
] as const

/** Índice 1 = "cento" (combinado); o caso isolado "cem" é tratado fora deste array. */
const CENTENAS = [
  '',
  'cento',
  'duzentos',
  'trezentos',
  'quatrocentos',
  'quinhentos',
  'seiscentos',
  'setecentos',
  'oitocentos',
  'novecentos',
] as const

/** Limite superior do domínio, em centavos: R$ 999.999,99. */
const MAX_CENTAVOS = 99_999_999

/** Erro tipado: valor fora do domínio suportado (ex.: um milhão) nunca produz texto errado. */
export class ValorForaDoDominioError extends Error {
  readonly code = 'VALOR_FORA_DO_DOMINIO' as const
  readonly valorEmCentavos: number

  constructor(valorEmCentavos: number) {
    super(
      `Valor em centavos (${valorEmCentavos}) fora do domínio suportado: R$ 0,01 a R$ 999.999,99.`,
    )
    this.name = 'ValorForaDoDominioError'
    this.valorEmCentavos = valorEmCentavos
  }
}

/** Dezena + unidade (1–99) por extenso, com "e" entre dezena e unidade quando ambas existem. */
function dezenaExtenso(n: number): string {
  if (n < 10) return UNIDADES[n]
  if (n < 20) return DEZ_A_DEZENOVE[n - 10]
  const dezena = Math.floor(n / 10)
  const unidade = n % 10
  return unidade === 0 ? DEZENAS[dezena] : `${DEZENAS[dezena]} e ${UNIDADES[unidade]}`
}

/** Centena + resto (1–999) por extenso: trata "cem" × "cento" e o "e" interno do grupo. */
function centenaExtenso(n: number): string {
  if (n === 100) return 'cem'
  const centena = Math.floor(n / 100)
  const resto = n % 100
  const partes: string[] = []
  if (centena > 0) partes.push(CENTENAS[centena])
  if (resto > 0) {
    if (partes.length > 0) partes.push('e')
    partes.push(dezenaExtenso(resto))
  }
  return partes.join(' ')
}

/**
 * Inteiro 1–999.999 por extenso: "mil" sem "um" e "e" entre o grupo de milhar e o resto
 * só quando o resto é menor que 100 ou é centena redonda (ex.: "mil e duzentos",
 * "dois mil e cinco"), nunca quando o resto já tem seu próprio "e" interno
 * (ex.: "mil duzentos e trinta e quatro").
 */
function inteiroExtenso(n: number): string {
  const milhares = Math.floor(n / 1000)
  const resto = n % 1000

  if (milhares === 0) return centenaExtenso(resto)

  const parteMilhares = milhares === 1 ? 'mil' : `${centenaExtenso(milhares)} mil`
  if (resto === 0) return parteMilhares

  const parteResto = centenaExtenso(resto)
  const precisaE = resto < 100 || resto % 100 === 0
  return precisaE ? `${parteMilhares} e ${parteResto}` : `${parteMilhares} ${parteResto}`
}

/**
 * Converte um valor em centavos (inteiro) para a forma por extenso em português do Brasil,
 * no formato usado no corpo do contrato (ex.: "mil duzentos e trinta e quatro reais e
 * cinquenta e seis centavos"). Fora do domínio 0,01–999.999,99: lança `ValorForaDoDominioError`
 * em vez de produzir texto errado.
 */
export function valorPorExtenso(valorEmCentavos: number): string {
  if (!Number.isInteger(valorEmCentavos) || valorEmCentavos < 1 || valorEmCentavos > MAX_CENTAVOS) {
    throw new ValorForaDoDominioError(valorEmCentavos)
  }

  const reais = Math.floor(valorEmCentavos / 100)
  const centavos = valorEmCentavos % 100

  const partes: string[] = []
  if (reais > 0) {
    partes.push(`${inteiroExtenso(reais)} ${reais === 1 ? 'real' : 'reais'}`)
  }
  if (centavos > 0) {
    partes.push(`${inteiroExtenso(centavos)} ${centavos === 1 ? 'centavo' : 'centavos'}`)
  }

  return partes.join(' e ')
}

/**
 * Converte um inteiro 0–999.999 por extenso, sem sufixo monetário (ex.: 12 → "doze"),
 * usado para compor frases como "12 (doze) meses". Reaproveita `inteiroExtenso`
 * (mesma tabela e regras de "e"/"mil" de `valorPorExtenso`) — zero duplicação.
 * Fora do domínio: `RangeError` (não é um valor monetário, não lança
 * `ValorForaDoDominioError`).
 */
export function cardinalPorExtenso(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999) {
    throw new RangeError(`cardinalPorExtenso: ${n} está fora da faixa suportada (0–999.999).`)
  }
  return n === 0 ? 'zero' : inteiroExtenso(n)
}

/** Formata um valor em reais com separador de milhar/decimal pt-BR: 175000 → "R$ 1.750,00". */
const FORMATADOR_BRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/**
 * Moeda formatada + extenso entre parênteses, como exige a redação de contrato
 * (ex.: 175000 centavos → "R$ 1.750,00 (mil setecentos e cinquenta reais)"). O numeral
 * formatado vem de `Intl.NumberFormat('pt-BR')` (API padrão da plataforma, não lib externa;
 * reescrever agrupamento de milhar à mão só adicionaria risco de erro sutil de localização).
 * Nota: `Intl` insere U+00A0 (espaço fino) entre "R$" e o número — comportamento correto de
 * tipografia pt-BR, preservado aqui de propósito (ver testes). Domínio idêntico ao de
 * `valorPorExtenso` (herdado por composição): fora dele, `ValorForaDoDominioError`.
 */
export function moedaPorExtenso(valorEmCentavos: number): string {
  const extenso = valorPorExtenso(valorEmCentavos)
  const numeral = FORMATADOR_BRL.format(valorEmCentavos / 100)
  return `${numeral} (${extenso})`
}

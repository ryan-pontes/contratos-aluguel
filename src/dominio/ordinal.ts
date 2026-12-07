/**
 * Numeral ordinal por extenso, faixa 1–50 (ARCHITECTURE §Funções puras críticas, decisão 6)
 * — usado em "Cláusula Primeira" (feminino, concorda com "cláusula") e "Parágrafo Primeiro"
 * (masculino, concorda com "parágrafo", motor/numerar.ts). Zero import de React/Vite.
 */

/** Gênero gramatical do ordinal — concorda com o substantivo que o antecede. */
export type GeneroOrdinal = 'f' | 'm'

const UNIDADES_FEMININO = [
  '',
  'Primeira',
  'Segunda',
  'Terceira',
  'Quarta',
  'Quinta',
  'Sexta',
  'Sétima',
  'Oitava',
  'Nona',
] as const

const UNIDADES_MASCULINO = [
  '',
  'Primeiro',
  'Segundo',
  'Terceiro',
  'Quarto',
  'Quinto',
  'Sexto',
  'Sétimo',
  'Oitavo',
  'Nono',
] as const

/** Índice = dezena / 10 (1 = Décima, 2 = Vigésima, ..., 5 = Quinquagésima), forma feminina. */
const DEZENAS_FEMININO = [
  '',
  'Décima',
  'Vigésima',
  'Trigésima',
  'Quadragésima',
  'Quinquagésima',
] as const

/** Mesma tabela, forma masculina ("Décimo", "Vigésimo"...). */
const DEZENAS_MASCULINO = [
  '',
  'Décimo',
  'Vigésimo',
  'Trigésimo',
  'Quadragésimo',
  'Quinquagésimo',
] as const

/**
 * Converte um inteiro 1–50 no ordinal por extenso (ex.: 1 → "Primeira"/"Primeiro",
 * 23 → "Vigésima Terceira"/"Vigésimo Terceiro", 50 → "Quinquagésima"/"Quinquagésimo").
 * `genero` default `'f'` — mantém compatibilidade com o único uso real anterior a esta
 * story ("Cláusula Primeira"). Fora da faixa: `RangeError`.
 */
export function ordinalPorExtenso(n: number, genero: GeneroOrdinal = 'f'): string {
  if (!Number.isInteger(n) || n < 1 || n > 50) {
    throw new RangeError(`ordinalPorExtenso: ${n} está fora da faixa suportada (1–50).`)
  }

  const UNIDADES = genero === 'f' ? UNIDADES_FEMININO : UNIDADES_MASCULINO
  const DEZENAS = genero === 'f' ? DEZENAS_FEMININO : DEZENAS_MASCULINO

  if (n <= 9) return UNIDADES[n]

  const dezena = Math.floor(n / 10)
  const resto = n % 10
  return resto === 0 ? DEZENAS[dezena] : `${DEZENAS[dezena]} ${UNIDADES[resto]}`
}

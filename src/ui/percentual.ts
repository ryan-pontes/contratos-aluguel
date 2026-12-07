/**
 * Percentual digitado (multa, juros): vírgula ou ponto decimal, até duas casas, e um "%"
 * opcional só no fim, com ou sem espaço antes — "1,5", "0,33", "10", "10 %". Só os espaços das
 * pontas são ignorados: qualquer espaço ou "%" no meio torna o texto inválido ("1 5" e "1%5"
 * não podem virar 15). O campo é de texto com teclado decimal: `<input type="number">` em pt-BR
 * descartava a vírgula e "1,5" virava 15, sem erro.
 */

import { MSG_CAMPO_OBRIGATORIO } from './validacaoCampos'

/** Frase de UX.md §11 para percentual que não dá para ler como número. */
export const MSG_PERCENTUAL_FORMATO = 'Use só números, com vírgula se precisar, como 1,5.'

const NUMERO = /^\d{1,3}(?:[.,]\d{1,2})?$/

/**
 * Vazio, só espaço ou só "%" → `undefined` (obrigatório vazio); fora do formato → `NaN`; senão,
 * o número.
 */
export function analisarPercentual(texto: string): number | undefined {
  const semPontas = texto.trim()
  const numero = semPontas.endsWith('%') ? semPontas.slice(0, -1).trimEnd() : semPontas
  if (numero === '') return undefined
  if (!NUMERO.test(numero)) return Number.NaN
  return Number(numero.replace(',', '.'))
}

/** Número guardado → texto do campo, com vírgula decimal: 1.5 → "1,5". */
export function formatarPercentual(valor: number): string {
  return String(valor).replace('.', ',')
}

/**
 * Erro de um campo de percentual, na ordem em que a pessoa entende: vazio (inclusive só espaço
 * ou só "%") é "falta preencher"; fora do formato é a frase de formato; o resto (faixa de 0 a
 * 100) vem do esquema, por `erroDoEsquema`. Mesma regra no passo 3 e em "Condições padrão".
 */
export function erroDoPercentual(texto: string, erroDoEsquema: () => string | null): string | null {
  const lido = analisarPercentual(texto)
  if (lido === undefined) return MSG_CAMPO_OBRIGATORIO
  if (Number.isNaN(lido)) return MSG_PERCENTUAL_FORMATO
  return erroDoEsquema()
}

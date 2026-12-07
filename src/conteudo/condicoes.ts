/**
 * Condições que ligam e desligam trechos do contrato residencial. Cada uma é calculada
 * pelo adaptador (`adaptador.ts`) a partir dos dados do contrato. Pares opostos
 * (`animaisPermitidos` / `animaisProibidos`) existem porque o motor só inclui trechos por
 * condição verdadeira: não há "senão".
 */
export const CONDICOES = [
  // Garantia: exatamente uma das quatro é verdadeira.
  'temFiador',
  'temCaucao',
  'aluguelAntecipado',
  'semGarantia',
  /** Verdadeira sempre que o aluguel NÃO é antecipado. */
  'aluguelMesVencido',
  'fiadorComConjuge',
  // Imóvel
  'temGaragem',
  'temObservacaoImovel',
  // Regras de uso
  'temLimiteMoradores',
  'animaisPermitidos',
  'animaisProibidos',
  'veiculosVisitantesProibidos',
  // Contas do imóvel
  /** Pelo menos uma conta em alguma lista; sem nenhuma, a cláusula de encargos inteira some. */
  'temContas',
  'temContasDoInquilino',
  'temContasRateadas',
  'temContasDoLocador',
  // Valores
  'temMultaAtraso',
  'temJurosMora',
  'temTaxaPintura',
  'semTaxaPintura',
  // Fecho
  'temTestemunhas',
] as const

export type CondicaoId = (typeof CONDICOES)[number]

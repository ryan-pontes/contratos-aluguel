/**
 * Atalhos para escrever o texto do contrato de forma legível: o modelo literal `s` junta
 * texto corrido com variáveis, referências, partes e trechos condicionais, e devolve a
 * lista de segmentos que o motor entende. Não tem lógica de contrato: só monta dados.
 */

import type { Segmento } from '../dominio/motor/tipos'

export function criarEscrita<Campo extends string, Condicao extends string>() {
  type Seg = Segmento<Campo, Condicao>

  function s(textos: TemplateStringsArray, ...valores: (Seg | Seg[])[]): Seg[] {
    const saida: Seg[] = []
    textos.forEach((texto, indice) => {
      if (texto !== '') saida.push({ t: 'texto', valor: texto })
      const valor = valores[indice]
      if (valor === undefined) return
      if (Array.isArray(valor)) saida.push(...valor)
      else saida.push(valor)
    })
    return saida
  }

  return {
    s,
    /** Variável preenchida pelo adaptador a partir dos dados do contrato. */
    v: (campo: Campo): Seg => ({ t: 'var', campo }),
    /** Referência a outra cláusula pelo id; vira o ordinal ("Quarta") depois da numeração. */
    ref: (clausula: string): Seg => ({ t: 'ref', clausula }),
    /** Citação de uma parte; o motor confere que toda parte citada assina, e vice-versa. */
    parte: (parte: string): Seg => ({ t: 'parte', parte }),
    /** Trecho que só entra no contrato quando a condição é verdadeira. */
    se: (condicao: Condicao, segmentos: Seg[]): Seg => ({ t: 'condicional', condicao, segmentos }),
  }
}

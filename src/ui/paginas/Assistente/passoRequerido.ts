/**
 * Primeiro passo cujo pré-requisito ainda falta, dado o que já está no `Rascunho.dados` —
 * usado quando se entra direto numa rota adiantada do assistente sem ter passado pelos passos
 * anteriores (decisão do coordenador: "leva ao primeiro passo incompleto"). `null` = os passos
 * anteriores a qualquer um dos 5 já estão completos.
 */
import type { Rascunho } from '../../../armazenamento/esquema'

export function primeiroPassoIncompleto(dados: Rascunho['dados']): number | null {
  if (!dados.imovel) return 1
  if (!dados.inquilino) return 2
  if (!dados.dataInicio) return 3
  if (!dados.garantia) return 4
  return null
}

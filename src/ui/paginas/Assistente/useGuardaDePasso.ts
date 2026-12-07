/**
 * Redireciona para o primeiro passo incompleto quando a rota atual foi aberta direto (hash
 * digitado, aba antiga, favorito) sem os passos anteriores terem sido preenchidos. Devolve
 * `true` enquanto o redirecionamento está em curso — a tela chamadora não deve renderizar o
 * formulário nesse caso (evita um lampejo do passo errado antes do efeito disparar).
 */
import { useEffect } from 'react'
import type { Rascunho } from '../../../armazenamento/esquema'
import { navegarPara } from '../../navegacao'
import { primeiroPassoIncompleto } from './passoRequerido'
import { ROTA_POR_PASSO } from './rotasPassos'

export function useGuardaDePasso(passoAtual: number, dados: Rascunho['dados']): boolean {
  const faltante = primeiroPassoIncompleto(dados)
  const precisaRedirecionar = faltante !== null && faltante < passoAtual

  useEffect(() => {
    if (precisaRedirecionar && faltante !== null) {
      navegarPara(ROTA_POR_PASSO[faltante])
    }
  }, [precisaRedirecionar, faltante])

  return precisaRedirecionar
}

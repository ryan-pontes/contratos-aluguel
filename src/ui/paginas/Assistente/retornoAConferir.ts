/**
 * Mesmo mecanismo de `retornoAposImovel.ts`: sinal em memória, não no hash nem no `Store`, para
 * "Corrigir" (`docs/UX.md` §6 — cada bloco da conferência "leva direto ao passo e volta para a
 * conferência ao salvar") redirecionar de volta ao passo 5 em vez de seguir o fluxo normal para
 * o próximo passo. Cada passo (1 a 4) consome a marca só no clique de "Continuar".
 */
let retornoPendente = false

export function marcarRetornoAConferir(): void {
  retornoPendente = true
}

export function consumirRetornoAConferir(): boolean {
  const pendente = retornoPendente
  retornoPendente = false
  return pendente
}

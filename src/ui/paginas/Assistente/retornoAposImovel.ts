/**
 * Sinal em memória (não vai para o hash nem para o `Store`) para o passo 1 do assistente
 * ("Qual imóvel você vai alugar?", `docs/UX.md` §4) voltar para si mesmo depois de
 * "Cadastrar primeiro imóvel" → `Imoveis.tsx` → salvar. O hash não pode carregar essa intenção
 * (`ui/navegacao.ts`: "nunca dado digitado nem id"), e o `Store` persistiria um estado de
 * navegação que não devia sobreviver a um F5. Por isso um módulo só em memória, lido e já
 * apagado (`consumirRetornoAoAssistente`) na primeira leitura.
 */
let retornoPendente = false

export function marcarRetornoAoAssistente(): void {
  retornoPendente = true
}

/** Lê e limpa a marca — chamado uma única vez, ao salvar o imóvel em `Imoveis.tsx`. */
export function consumirRetornoAoAssistente(): boolean {
  const pendente = retornoPendente
  retornoPendente = false
  return pendente
}

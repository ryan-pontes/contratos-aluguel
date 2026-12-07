/**
 * Rascunho de formulário em digitação, sobrevive a fechar a aba enquanto a seção ainda não
 * está completa — `gravar()` (`armazenamento/store.ts`) só aceita o esquema inteiro validado
 * (`MeusDados`/`Padroes`), então o parcial não pode ir para o Store de verdade (decisão do
 * coordenador para a story 06, ponto 4). Chave própria, fora do namespace de `armazenamento/`
 * (`contratos-aluguel.v1`) — nunca lido/migrado por `migrarEValidar`, é só estado de tela.
 */
const PREFIXO = 'contratos-aluguel.v1.rascunho-formulario.'

export function lerRascunhoLocal<T>(chave: string): T | null {
  try {
    const bruto = localStorage.getItem(PREFIXO + chave)
    if (bruto === null) return null
    const valor: unknown = JSON.parse(bruto)
    // Rascunho é sempre um objeto de campos. Qualquer outra coisa é lixo: descarta.
    if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
      localStorage.removeItem(PREFIXO + chave)
      return null
    }
    return valor as T
  } catch {
    return null
  }
}

export function gravarRascunhoLocal<T>(chave: string, valor: T): void {
  try {
    localStorage.setItem(PREFIXO + chave, JSON.stringify(valor))
  } catch {
    // Aba anônima sem cota, ou já sem espaço — o rascunho continua só em memória (React state).
  }
}

/** Apaga todos os rascunhos de formulário. Usado pela tela de erro: se um rascunho estragado
 * derrubou uma tela, recomeçar o formulário é melhor do que a tela cair de novo. */
export function limparTodosOsRascunhosLocais(): void {
  try {
    const chaves: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const chave = localStorage.key(i)
      if (chave !== null && chave.startsWith(PREFIXO)) chaves.push(chave)
    }
    for (const chave of chaves) localStorage.removeItem(chave)
  } catch {
    // Sem acesso ao armazenamento: não há rascunho para apagar.
  }
}

export function limparRascunhoLocal(chave: string): void {
  try {
    localStorage.removeItem(PREFIXO + chave)
  } catch {
    // Mesma situação de `gravarRascunhoLocal`: nada a fazer, não há o que remover de fato.
  }
}

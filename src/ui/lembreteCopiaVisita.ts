/**
 * Sinal em memória (não `localStorage`/`sessionStorage`, mesmo padrão de
 * `paginas/Assistente/retornoAConferir.ts`/`retornoAposImovel.ts`) de que o lembrete de cópia
 * de segurança (`docs/UX.md` §12) já apareceu nesta visita — "nunca repete duas vezes na mesma
 * visita", mesmo gerando um segundo contrato na mesma aba. Uma recarga de página (F5) conta
 * como nova visita, por isso em memória, nunca persistido.
 */
let jaMostrado = false

/** `true` enquanto o lembrete ainda não apareceu nesta visita. */
export function visitaJaViuLembreteDeCopia(): boolean {
  return jaMostrado
}

/** Marca o lembrete como já mostrado — chamado no momento em que a tela "Contrato gerado"
 * decide se exibe o bloco, nunca mais aparece de novo na mesma visita depois disso. */
export function marcarLembreteDeCopiaComoVisto(): void {
  jaMostrado = true
}

/** Só para teste: devolve o módulo ao estado de "visita nova". */
export function reiniciarLembreteDeCopiaParaTestes(): void {
  jaMostrado = false
}

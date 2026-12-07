/**
 * Data da última cópia de segurança baixada pelo usuário — guardada numa chave própria do
 * `localStorage`, fora do Store principal (`armazenamento/esquema.ts`): é um metadado da
 * interface (quando o botão "Guardar cópia de segurança" foi clicado com sucesso), não dado
 * de domínio, e não precisa passar pela validação Zod do Store nem entrar no arquivo de
 * backup exportado (story 12). A tela de "Contrato gerado" (story 10, lembrete de cópia de
 * segurança — UX §12) vai ler o mesmo dado para decidir o texto do lembrete.
 */

const CHAVE_ULTIMA_COPIA = 'contratos-aluguel.ultima-copia'

/** Timestamp ISO da última cópia baixada com sucesso, ou `null` se nunca houve uma. */
export function lerUltimaCopia(): string | null {
  try {
    return localStorage.getItem(CHAVE_ULTIMA_COPIA)
  } catch {
    return null
  }
}

/** Registra `agora` (ou a data informada) como o momento da última cópia baixada. */
export function registrarUltimaCopia(dataISO: string = new Date().toISOString()): void {
  try {
    localStorage.setItem(CHAVE_ULTIMA_COPIA, dataISO)
  } catch {
    // Sem espaço/acesso ao localStorage — o download já aconteceu; só não fica registrado
    // para o lembrete futuro. Não há dado a perder aqui, então não propaga erro para a tela.
  }
}

/**
 * Abrir o diálogo de impressão (ARCHITECTURE §Saída em PDF e §Distribuição Android).
 *
 * - Site: `window.print()`, como sempre.
 * - App Android: `window.print()` não faz nada no WebView. O plugin local `Impressao`
 *   (`android/app/src/main/java/com/nodechat/aluguel/ImpressaoPlugin.java`) entrega a página
 *   atual ao `PrintManager` do Android por `WebView.createPrintDocumentAdapter`. O diálogo do
 *   sistema já oferece impressora e "Salvar como PDF", e o WebView imprime com o mesmo CSS de
 *   `@media print`/`@page` do navegador (A4, sem cabeçalho nem rodapé da interface).
 *
 * Nos dois casos a promessa só termina quando o diálogo fecha (impresso ou cancelado): no
 * navegador porque `window.print()` bloqueia; no Android porque o plugin só responde no
 * `onFinish` do adaptador de impressão. Assim a tela "Deu tudo certo?" aparece depois, igual.
 */
import { registerPlugin } from '@capacitor/core'
import { ehAppNativo } from './nativo'

type ImpressaoPlugin = {
  imprimir(opcoes: { nomeDoArquivo: string }): Promise<void>
}

const Impressao = registerPlugin<ImpressaoPlugin>('Impressao')

/** Caracteres que o Android e o Windows recusam em nome de arquivo. Quebra de linha e tabulação
 * (o nome vem de um campo que quebra linha) saem no `\s+` logo depois. */
const PROIBIDOS_EM_NOME_DE_ARQUIVO = /[\\/:*?"<>|]/g

/**
 * "Contrato - Maria Souza - 03-12-2026": nome sugerido no "Salvar como PDF" do Android. A data
 * vem do fuso do aparelho, com hífens (barra não vale em nome de arquivo).
 */
export function nomeDoArquivoDoContrato(nomeInquilino: string, data: Date): string {
  const dia = String(data.getDate()).padStart(2, '0')
  const mes = String(data.getMonth() + 1).padStart(2, '0')
  const nome = nomeInquilino.replace(PROIBIDOS_EM_NOME_DE_ARQUIVO, ' ').replace(/\s+/g, ' ').trim()
  return `Contrato - ${nome} - ${dia}-${mes}-${data.getFullYear()}`
}

/** Abre o diálogo de impressão da plataforma; resolve quando ele fecha. */
export async function abrirImpressao(nomeDoArquivo: string): Promise<void> {
  if (ehAppNativo()) {
    await Impressao.imprimir({ nomeDoArquivo })
    return
  }
  // jsdom (testes) e navegadores sem suporte não implementam `print`.
  if (typeof window.print === 'function') window.print()
}

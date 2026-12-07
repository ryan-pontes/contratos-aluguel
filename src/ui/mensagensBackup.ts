/**
 * Mensagens para as falhas de `armazenamento/backup.ts` que não têm `detalhe` próprio.
 * `FormatoInvalido.detalhe` já traz o texto literal de UX.md §10 ("Arquivo de cópia
 * inválido"); os outros três casos (arquivo grande, versão futura, falha ao gravar) não têm
 * texto literal em nenhum documento — são [INFERÊNCIA], no mesmo tom das demais mensagens de
 * UX.md, e repetem a redação já usada em `AntesDeComecar.tsx` (story 05) para a mesma falha,
 * em vez de inventar uma segunda frase para o mesmo erro.
 *
 * Duplicado aqui (não importado de `AntesDeComecar.tsx`) de propósito: `CopiaDeSeguranca` é a
 * única tela desta story com permissão de edição; `AntesDeComecar.tsx` fica fora do escopo.
 */
import { ArquivoGrande, FormatoInvalido } from '../armazenamento/backup'
import { VersaoFutura } from '../armazenamento/migracoes'

export const MENSAGEM_ARQUIVO_GRANDE =
  'Esse arquivo é grande demais para ser uma cópia deste site (mais de 5 MB). Confira se escolheu o arquivo certo.'
export const MENSAGEM_VERSAO_FUTURA_IMPORTACAO =
  'Esse arquivo foi salvo por uma versão mais nova deste site. Não é possível trazê-lo aqui agora.'
export const MENSAGEM_FALHA_AO_SALVAR =
  'Não foi possível salvar os dados importados neste navegador.'

/** Mensagem para a tela a partir de um resultado de `importar()` que não seja o `Store` válido. */
export function mensagemErroImportacao(
  resultado: ArquivoGrande | FormatoInvalido | VersaoFutura,
): string {
  if (resultado instanceof ArquivoGrande) return MENSAGEM_ARQUIVO_GRANDE
  if (resultado instanceof VersaoFutura) return MENSAGEM_VERSAO_FUTURA_IMPORTACAO
  return resultado.detalhe
}

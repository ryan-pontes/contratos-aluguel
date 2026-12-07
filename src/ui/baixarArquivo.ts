/**
 * Download de arquivo de texto no navegador via `Blob` + link `<a download>` temporário
 * (utilitário compartilhado — story 12, ponto "Guardar cópia de segurança"; qualquer outra
 * tela que precise baixar um arquivo usa esta função em vez de reimplementar).
 *
 * Clicar num `<a href="blob:...">` é uma navegação disparada por gesto do usuário, não um
 * carregamento de recurso (script/estilo/imagem/fetch) — por isso funciona sob
 * `default-src 'self'` sem precisar liberar `blob:` em nenhuma diretiva de fetch da CSP do
 * projeto (`vite.config.ts` injeta a mesma política de `vercel.json` no build). Confirmado no
 * build de produção (`npm run build && npm run preview`) sem nenhum erro de CSP no console.
 */

/** Baixa `conteudo` como arquivo `nomeArquivo`, do tipo MIME `tipo`. */
export function baixarArquivo(conteudo: string, nomeArquivo: string, tipo: string): void {
  const blob = new Blob([conteudo], { type: tipo })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = nomeArquivo
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  // Revoga num tick seguinte: alguns navegadores iniciam o download de forma assíncrona, e
  // revogar a URL antes disso cancela o download (bug conhecido do Firefox com revoke síncrono).
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

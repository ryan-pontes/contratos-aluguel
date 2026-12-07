/**
 * Guardar um arquivo gerado pelo app (hoje, só a cópia de segurança — UX §9, RF-09).
 *
 * - Site: download por `<a download>` (`src/ui/baixarArquivo.ts`), como sempre.
 * - App Android: o WebView do Capacitor ignora `<a download>` com `blob:`. O arquivo é gravado
 *   no cache privado do app (`@capacitor/filesystem`) e entregue ao "Compartilhar" do Android
 *   (`@capacitor/share`), de onde a pessoa manda para o WhatsApp, o Drive ou o e-mail. O cache
 *   só é exposto pelo `FileProvider` do app (`res/xml/file_paths.xml`, só `cache-path`), e só
 *   para o aplicativo escolhido.
 *
 * A pasta `copias/` do cache é apagada antes de cada gravação: o arquivo tem dados pessoais,
 * então fica no aparelho só a última cópia entregue, nunca um acúmulo de cópias antigas.
 *
 * O "Compartilhar" responde assim que a pessoa escolhe um aplicativo, mesmo que ela depois
 * desista do e-mail ou da conversa. Por isso `'compartilhado'` não quer dizer que a cópia chegou:
 * quem chama pergunta antes de dar a cópia por guardada (UX §9).
 */
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { baixarArquivo } from '../ui/baixarArquivo'
import { ehAppNativo } from './nativo'

/** `'baixado'`: download do site, pronto. `'compartilhado'`: um app foi escolhido no
 * "Compartilhar", falta confirmar se chegou. `'cancelado'`: a folha fechou sem escolha. */
export type ResultadoGuardar = 'baixado' | 'compartilhado' | 'cancelado'

const PASTA_NO_CACHE = 'copias'

/** O plugin de compartilhar do Android rejeita com esta mensagem quando a pessoa fecha a folha. */
function foiCancelado(erro: unknown): boolean {
  return erro instanceof Error && /cancel/i.test(erro.message)
}

export async function guardarArquivo(
  conteudo: string,
  nomeArquivo: string,
  tipo: string,
  tituloDoCompartilhar: string,
): Promise<ResultadoGuardar> {
  if (!ehAppNativo()) {
    baixarArquivo(conteudo, nomeArquivo, tipo)
    return 'baixado'
  }

  await Filesystem.rmdir({
    path: PASTA_NO_CACHE,
    directory: Directory.Cache,
    recursive: true,
  }).catch(
    () => undefined, // pasta ainda não existe: nada a apagar
  )
  const { uri } = await Filesystem.writeFile({
    path: `${PASTA_NO_CACHE}/${nomeArquivo}`,
    data: conteudo,
    directory: Directory.Cache,
    encoding: Encoding.UTF8,
    recursive: true,
  })
  try {
    await Share.share({
      title: tituloDoCompartilhar,
      files: [uri],
      dialogTitle: tituloDoCompartilhar,
    })
  } catch (erro) {
    if (foiCancelado(erro)) return 'cancelado'
    throw erro
  }
  return 'compartilhado'
}

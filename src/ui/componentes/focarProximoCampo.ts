/**
 * Leva o foco ao próximo campo de formulário da página, na ordem do documento — o que a tecla
 * "Próximo" do teclado do Android faz num `<input>`. Usado pelo campo que quebra linha
 * (`CampoTexto multilinha`): numa `<textarea>` a tecla Enter criaria uma quebra, que ali não
 * tem sentido. Sem campo depois, tira o foco (fecha o teclado), como "Concluído".
 */
const SELETOR_CAMPOS =
  'input:not([type="hidden"]):not([type="file"]):not([disabled]), select:not([disabled]), textarea:not([disabled])'

export function focarProximoCampo(atual: HTMLElement): void {
  const campos = Array.from(document.querySelectorAll<HTMLElement>(SELETOR_CAMPOS))
  const proximo = campos[campos.indexOf(atual) + 1]
  if (proximo) proximo.focus()
  else atual.blur()
}

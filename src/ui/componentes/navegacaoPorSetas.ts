/**
 * Navegação por setas de um grupo de opções de escolha única (radiogroup) — compartilhada por
 * `EscolhaEmCartoes` e `PerguntaSimNao` (UX §13: "Grupos de escolha única... navegam por
 * setas"). Sem wrap diferente por componente: ArrowRight/ArrowDown avança, ArrowLeft/ArrowUp
 * volta, dando a volta nas pontas — o mesmo comportamento de qualquer `radiogroup` nativo
 * (ex.: grupo de rádio HTML).
 */
export function proximoIndicePorTecla(
  tecla: string,
  indiceAtual: number,
  total: number,
): number | null {
  if (tecla === 'ArrowRight' || tecla === 'ArrowDown') {
    return (indiceAtual + 1) % total
  }
  if (tecla === 'ArrowLeft' || tecla === 'ArrowUp') {
    return (indiceAtual - 1 + total) % total
  }
  return null
}

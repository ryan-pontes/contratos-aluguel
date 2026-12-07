/**
 * Componente de impressão A4 do contrato (ARCHITECTURE §Saída em PDF, decisão 4; RF-08) —
 * invólucro fino sobre `TextoDoContrato` (story 09, `src/ui/contrato/TextoDoContrato.tsx`):
 * a renderização do texto não se duplica aqui, só a folha de estilo dedicada (`./print.css`,
 * DESIGN.md §Especificação da folha A4, colada literalmente) entra, garantindo preto no branco
 * e paginação corretas. `.documento` nunca usa os tokens `--color-bg`/`--color-surface` da UI
 * (Notas para o dev da story 10) — `print.css` sobrescreve qualquer utilitário Tailwind que
 * `TextoDoContrato` aplique, por estar fora de `@layer` (ver comentário em `print.css`).
 *
 * Sem nenhum elemento de interface: `TextoDoContrato` já é só marcação semântica (título,
 * cláusulas, bloco de assinatura), zero `<button>`/`<input>`/`role` interativo — a story 15
 * reaproveita essa garantia no teste de impressão via Playwright.
 */
import TextoDoContrato, { type TextoDoContratoProps } from '../contrato/TextoDoContrato'
import './print.css'

export default function ContratoImpresso(props: TextoDoContratoProps) {
  return <TextoDoContrato {...props} />
}

/**
 * Ícones SVG inline próprios (sem biblioteca — DESIGN.md não usa ilustração 3D/colorida; linha
 * simples, 1,5px de traço, 24×24). Sempre decorativos (`aria-hidden`) — DESIGN/UX exigem que
 * nenhum ícone seja o único sinal: todo uso vem acompanhado do texto equivalente ao lado.
 */
import type { SVGProps } from 'react'

type PropsIcone = SVGProps<SVGSVGElement>

function BaseIcone({ children, ...props }: PropsIcone) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  )
}

export function IconeInfo(props: PropsIcone) {
  return (
    <BaseIcone {...props}>
      <circle cx="12" cy="12" r="9" />
      <line x1="12" y1="11" x2="12" y2="16.5" />
      <circle cx="12" cy="7.75" r="0.75" fill="currentColor" stroke="none" />
    </BaseIcone>
  )
}

export function IconeAtencao(props: PropsIcone) {
  return (
    <BaseIcone {...props}>
      <path d="M12 3.5 21 19.5H3Z" />
      <line x1="12" y1="9.5" x2="12" y2="14" />
      <circle cx="12" cy="16.75" r="0.75" fill="currentColor" stroke="none" />
    </BaseIcone>
  )
}

export function IconeErro(props: PropsIcone) {
  return (
    <BaseIcone {...props}>
      <circle cx="12" cy="12" r="9" />
      <line x1="9" y1="9" x2="15" y2="15" />
      <line x1="15" y1="9" x2="9" y2="15" />
    </BaseIcone>
  )
}

export function IconeSucesso(props: PropsIcone) {
  return (
    <BaseIcone {...props}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5 10.8 15.3 16 9.5" />
    </BaseIcone>
  )
}

export function IconeCheck(props: PropsIcone) {
  return (
    <BaseIcone {...props}>
      <path d="M4 12.5 9 17.5 20 6.5" />
    </BaseIcone>
  )
}

export function IconeSeta(props: PropsIcone) {
  return (
    <BaseIcone {...props}>
      <line x1="19" y1="12" x2="5" y2="12" />
      <path d="M11 6 5 12 11 18" />
    </BaseIcone>
  )
}

/** Único ícone com loop contínuo permitido no projeto (DESIGN.md §Animação) — usa a animação
 * própria do Tailwind (`animate-spin`), não os tokens de duração que o `prefers-reduced-motion`
 * zera: é feedback funcional de carregamento, não decoração. */
export function IconeCarregando(props: PropsIcone) {
  return (
    <BaseIcone {...props} className={`animate-spin ${props.className ?? ''}`.trim()}>
      <circle cx="12" cy="12" r="9" strokeOpacity={0.25} />
      <path d="M21 12a9 9 0 0 0-9-9" />
    </BaseIcone>
  )
}

export function IconeDocumento(props: PropsIcone) {
  return (
    <BaseIcone {...props}>
      <path d="M7 3h7l3 3v15H7Z" />
      <path d="M14 3v3h3" />
      <line x1="9.5" y1="12" x2="14.5" y2="12" />
      <line x1="9.5" y1="15.5" x2="14.5" y2="15.5" />
    </BaseIcone>
  )
}

/** Ação "editar" (cartão de imóvel, DESIGN.md §Componentes base — botão-ícone 48×48px). */
export function IconeLapis(props: PropsIcone) {
  return (
    <BaseIcone {...props}>
      <path d="M4 20 4.6 16.6 15.4 5.8a1.5 1.5 0 0 1 2.1 0l1.1 1.1a1.5 1.5 0 0 1 0 2.1L7.8 19.8Z" />
      <line x1="13.8" y1="7.4" x2="16.9" y2="10.5" />
    </BaseIcone>
  )
}

/** Ação "remover" (cartão de imóvel, DESIGN.md §Componentes base — botão-ícone 48×48px). */
export function IconeLixeira(props: PropsIcone) {
  return (
    <BaseIcone {...props}>
      <line x1="4" y1="7" x2="20" y2="7" />
      <path d="M6 7 7 20h10l1-13" />
      <path d="M9.5 7V4.5h5V7" />
      <line x1="10" y1="10.5" x2="10" y2="16.5" />
      <line x1="14" y1="10.5" x2="14" y2="16.5" />
    </BaseIcone>
  )
}

/** Seta para baixo da caixa de seleção (`Selecao`). */
export function IconeAbrirLista(props: PropsIcone) {
  return (
    <BaseIcone {...props}>
      <polyline points="6 9.5 12 15.5 18 9.5" />
    </BaseIcone>
  )
}

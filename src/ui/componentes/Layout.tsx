/**
 * Layout de página (story 05, ponto 4) — cabeçalho com "Voltar para o início" (UX §1: "Qualquer
 * tela secundária... tem botão 'Voltar para o início' sempre visível no topo"), título em
 * `<h1 tabIndex={-1}>` que recebe o foco ao montar (`useFocoDeRota`), e rodapé.
 *
 * Em telas largas, cabeçalho/conteúdo/rodapé ficam numa coluna centralizada de até 720px
 * (decisão do coordenador — largura confortável para formulário, acima disso o texto ficava
 * colado à esquerda em 1280px). Mobile não muda: a coluna só limita a partir de 720px de
 * viewport, abaixo disso ocupa a largura inteira como antes.
 *
 * Cabeçalho, título e rodapé são interface e nunca saem no papel (`print:hidden`): a tela que
 * mostra um contrato (Histórico → "Ver") imprime só o documento, como o passo 6.
 */
import type { ReactNode } from 'react'
import { navegarPara } from '../navegacao'
import { useFocoDeRota } from '../usarFocoDeRota'
import { IconeSeta } from './icones'
import Rodape from './Rodape'

export interface LayoutProps {
  titulo: string
  /** Home e Antes de começar não mostram "Voltar para o início" — são, respectivamente, o
   * próprio início e a tela anterior a ele. Todas as outras telas (secundárias) mostram. */
  mostrarVoltar?: boolean
  children?: ReactNode
}

export default function Layout({ titulo, mostrarVoltar = true, children }: LayoutProps) {
  const refTitulo = useFocoDeRota<HTMLHeadingElement>(titulo)

  return (
    <div className="bg-bg text-text flex min-h-screen flex-col print:bg-white">
      <header className="border-border flex min-h-14 items-center border-b px-[16px] sm:px-6 print:hidden">
        <div className="mx-auto flex w-full max-w-[720px] items-center">
          {mostrarVoltar ? (
            <button
              type="button"
              onClick={() => navegarPara('home')}
              className="text-md text-accent hover:bg-surface-2 focus-visible:ring-accent-hover focus-visible:ring-offset-bg -ml-2 flex min-h-12 items-center gap-2 rounded-md px-2 text-left font-semibold focus-visible:ring-3 focus-visible:ring-offset-2 focus-visible:outline-none"
            >
              <IconeSeta className="size-5" />
              Voltar para o início
            </button>
          ) : (
            <span className="font-display text-md font-semibold">Contratos de Aluguel</span>
          )}
        </div>
      </header>

      <main className="flex-1 px-[16px] py-6 sm:px-6 print:p-0">
        <div className="mx-auto w-full max-w-[720px]">
          <h1
            ref={refTitulo}
            tabIndex={-1}
            className="mb-4 text-xl font-semibold outline-none sm:text-2xl print:hidden"
          >
            {titulo}
          </h1>
          {children}
        </div>
      </main>

      <footer className="border-border text-text-muted border-t px-[16px] py-4 text-sm sm:px-6 print:hidden">
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <span>Contratos de Aluguel</span>
          <Rodape />
        </div>
      </footer>
    </div>
  )
}

/**
 * Diálogo de confirmação (DESIGN.md §Componentes base) — `<dialog>` nativo, não uma modal
 * própria: o navegador já prende o foco dentro dela ao abrir com `showModal()` e fecha com Esc
 * (UX §13), sem reimplementar nada disso à mão. Foco inicial sempre no botão seguro (Cancelar),
 * nunca na ação destrutiva; foco volta a quem abriu o diálogo ao fechar.
 */
import { useEffect, useRef, type ReactNode } from 'react'
import Botao from './Botao'

export interface DialogoConfirmacaoProps {
  aberto: boolean
  titulo: string
  /** Opcional: algumas confirmações de UX.md §11 são uma frase só (já no `titulo`), sem texto
   * de apoio adicional abaixo. */
  children?: ReactNode
  textoConfirmar: string
  textoCancelar?: string
  /** Ação destrutiva: botão de confirmar vira `perigo` (borda/texto de erro, sem preenchimento —
   * DESIGN.md: "nunca preenchida, para não parecer a ação principal"). */
  destrutivo?: boolean
  aoConfirmar: () => void
  aoCancelar: () => void
}

export default function DialogoConfirmacao({
  aberto,
  titulo,
  children,
  textoConfirmar,
  textoCancelar = 'Cancelar',
  destrutivo = false,
  aoConfirmar,
  aoCancelar,
}: DialogoConfirmacaoProps) {
  const refDialogo = useRef<HTMLDialogElement>(null)
  const refCancelar = useRef<HTMLButtonElement>(null)
  const refElementoQueAbriu = useRef<HTMLElement | null>(null)

  useEffect(() => {
    const dialogo = refDialogo.current
    if (!dialogo) return

    if (aberto && !dialogo.open) {
      refElementoQueAbriu.current = document.activeElement as HTMLElement | null
      if (typeof dialogo.showModal === 'function') {
        dialogo.showModal()
      } else {
        // jsdom (ambiente de teste) não implementa showModal/close do <dialog> — abre via
        // atributo para o teste continuar verificando conteúdo, foco e os handlers de Esc/clique.
        dialogo.setAttribute('open', '')
      }
      refCancelar.current?.focus()
    } else if (!aberto && dialogo.open) {
      if (typeof dialogo.close === 'function') {
        dialogo.close() // dispara o evento nativo "close", que já refoca em `onClose` abaixo.
      } else {
        dialogo.removeAttribute('open')
        refElementoQueAbriu.current?.focus()
      }
    }
  }, [aberto])

  return (
    <dialog
      ref={refDialogo}
      aria-labelledby="dialogo-confirmacao-titulo"
      // Margem fixa de 16px de cada lado no celular (DESIGN.md), em px para não encolher o
      // diálogo quando a letra do aparelho aumenta; rola por dentro se a frase não couber.
      className="border-border bg-surface text-text m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-32px)] max-w-[480px] overflow-y-auto rounded-lg border-[1.5px] p-6 backdrop:bg-black/40"
      onCancel={(evento) => {
        // Esc dispara "cancel" (fecha nativamente) — intercepta para o estado ficar com quem
        // controla `aberto`, em vez de a própria tag <dialog> decidir por conta própria.
        evento.preventDefault()
        aoCancelar()
      }}
      onClose={() => {
        refElementoQueAbriu.current?.focus()
      }}
    >
      <h2 id="dialogo-confirmacao-titulo" className="text-md mb-2 font-semibold sm:text-lg">
        {titulo}
      </h2>
      {children && <div className="text-text-muted mb-4 text-base">{children}</div>}
      {/* Um botão por linha no celular: lado a lado, com letra grande, "Cancelar" saía da tela. */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-end">
        <Botao ref={refCancelar} variante="secundario" onClick={aoCancelar}>
          {textoCancelar}
        </Botao>
        <Botao variante={destrutivo ? 'perigo' : 'primario'} onClick={aoConfirmar}>
          {textoConfirmar}
        </Botao>
      </div>
    </dialog>
  )
}

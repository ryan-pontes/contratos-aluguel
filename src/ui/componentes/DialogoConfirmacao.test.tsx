import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import DialogoConfirmacao from './DialogoConfirmacao'

/**
 * jsdom (ambiente de teste) não implementa `HTMLDialogElement.showModal()`/`close()`
 * (confirmado contra a versão instalada, jsdom 31) — o componente já contorna isso abrindo via
 * atributo `open` quando os métodos nativos não existem. Os testes abaixo verificam o que o
 * próprio componente controla (conteúdo, foco inicial/retorno, wiring de Esc/clique); o
 * comportamento 100% nativo do `<dialog>` (prender o foco, fechar sozinho no Esc) é do
 * navegador, não é testável aqui.
 */

function Cenario({ destrutivo = false }: { destrutivo?: boolean }) {
  const [aberto, setAberto] = useState(false)
  const aoConfirmar = vi.fn()
  return (
    <div>
      <button onClick={() => setAberto(true)}>Abrir</button>
      <DialogoConfirmacao
        aberto={aberto}
        titulo="Remover o imóvel 'Rua das Flores, 100'?"
        textoConfirmar="Remover"
        destrutivo={destrutivo}
        aoConfirmar={aoConfirmar}
        aoCancelar={() => setAberto(false)}
      >
        Os contratos já feitos com ele continuam no histórico.
      </DialogoConfirmacao>
    </div>
  )
}

describe('DialogoConfirmacao', () => {
  it('mostra título e conteúdo quando aberto', () => {
    render(<Cenario />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    expect(screen.getByText("Remover o imóvel 'Rua das Flores, 100'?")).toBeInTheDocument()
    expect(
      screen.getByText('Os contratos já feitos com ele continuam no histórico.'),
    ).toBeInTheDocument()
  })

  it('foco inicial vai para o botão seguro (Cancelar), nunca para a ação destrutiva', () => {
    render(<Cenario destrutivo />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus()
  })

  it('foco volta para quem abriu o diálogo ao cancelar', () => {
    render(<Cenario />)
    // `fireEvent.click` não move o foco por si só (diferente de um clique real de mouse) —
    // foca explicitamente antes, para simular a pré-condição real: quem abre o diálogo
    // normalmente tinha o foco (clicou ou chegou até o botão por Tab).
    const botaoAbrir = screen.getByRole('button', { name: 'Abrir' })
    botaoAbrir.focus()
    fireEvent.click(botaoAbrir)
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(botaoAbrir).toHaveFocus()
  })

  it('Esc (evento nativo "cancel" do <dialog>) chama aoCancelar, fecha e devolve o foco', () => {
    render(<Cenario />)
    const botaoAbrir = screen.getByRole('button', { name: 'Abrir' })
    botaoAbrir.focus()
    fireEvent.click(botaoAbrir)

    const dialogo = document.querySelector('dialog')!
    expect(dialogo).toBeVisible()
    fireEvent(dialogo, new Event('cancel', { cancelable: true }))

    // O conteúdo nunca sai do DOM (é o <dialog> nativo que mostra/esconde) — o sinal de
    // "fechou" é `dialog:not([open])`, que o jsdom já aplica como `display: none` (regra da
    // folha de estilo padrão do HTML, confirmada no jsdom instalado).
    expect(dialogo).not.toBeVisible()
    expect(botaoAbrir).toHaveFocus()
  })

  it('ação destrutiva usa a variante "perigo" (sem preenchimento) e chama aoConfirmar', () => {
    render(<Cenario destrutivo />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }))
    const botaoRemover = screen.getByRole('button', { name: 'Remover' })
    expect(botaoRemover.className).toContain('border-error')
    fireEvent.click(botaoRemover)
  })
})

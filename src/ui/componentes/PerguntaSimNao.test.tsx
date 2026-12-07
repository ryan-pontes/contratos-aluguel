import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import PerguntaSimNao from './PerguntaSimNao'

describe('PerguntaSimNao', () => {
  it('mostra a pergunta e marca a opção selecionada', () => {
    render(
      <PerguntaSimNao rotulo="Tem um segundo dono do imóvel?" valor={true} aoMudar={() => {}} />,
    )
    expect(screen.getByText('Tem um segundo dono do imóvel?')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Sim' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'Não' })).toHaveAttribute('aria-checked', 'false')
  })

  it('a opção marcada mostra um sinal além da cor (ícone de check); a outra não', () => {
    render(<PerguntaSimNao rotulo="Pergunta" valor={false} aoMudar={() => {}} />)
    expect(screen.getByRole('radio', { name: 'Não' }).querySelector('svg')).not.toBeNull()
    expect(screen.getByRole('radio', { name: 'Sim' }).querySelector('svg')).toBeNull()
  })

  it('clicar em "Não" chama aoMudar(false)', () => {
    const aoMudar = vi.fn()
    render(<PerguntaSimNao rotulo="Pergunta" valor={null} aoMudar={aoMudar} />)
    fireEvent.click(screen.getByRole('radio', { name: 'Não' }))
    expect(aoMudar).toHaveBeenCalledWith(false)
  })

  it('com erro, o radiogroup fica aria-invalid, focável por script e mostra a mensagem', () => {
    render(
      <PerguntaSimNao
        rotulo="Pergunta"
        valor={null}
        aoMudar={() => {}}
        erro="Falta preencher este campo para continuar."
      />,
    )
    const grupo = screen.getByRole('radiogroup', { name: 'Pergunta' })
    expect(grupo).toHaveAttribute('aria-invalid', 'true')
    expect(grupo).toHaveAttribute('tabIndex', '-1')
    expect(screen.getByText('Falta preencher este campo para continuar.')).toBeInTheDocument()
  })

  it('seta move entre as duas opções', () => {
    const aoMudar = vi.fn()
    render(<PerguntaSimNao rotulo="Pergunta" valor={true} aoMudar={aoMudar} />)
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Sim' }), { key: 'ArrowRight' })
    expect(aoMudar).toHaveBeenCalledWith(false)
  })
})

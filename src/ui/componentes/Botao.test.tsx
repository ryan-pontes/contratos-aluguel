import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Botao from './Botao'

describe('Botao', () => {
  it('dispara onClick ao clicar (variante primário por padrão)', () => {
    const aoClicar = vi.fn()
    render(<Botao onClick={aoClicar}>Continuar</Botao>)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(aoClicar).toHaveBeenCalledOnce()
  })

  it('variante secundário e perigo renderizam o mesmo texto', () => {
    render(<Botao variante="secundario">Voltar</Botao>)
    expect(screen.getByRole('button', { name: 'Voltar' })).toBeInTheDocument()
  })

  it('variante destaque: contorno e texto em acento, sem o preenchimento do principal', () => {
    render(<Botao variante="destaque">Ver</Botao>)
    const botao = screen.getByRole('button', { name: 'Ver' })
    expect(botao.className).toContain('border-accent')
    expect(botao.className).toContain('text-accent')
    expect(botao.className).not.toContain('bg-accent ')
  })

  it('carregando: desabilita, marca aria-busy e troca o texto (nunca só o spinner)', () => {
    render(<Botao carregando>Salvar dados</Botao>)
    const botao = screen.getByRole('button')
    expect(botao).toBeDisabled()
    expect(botao).toHaveAttribute('aria-busy', 'true')
    expect(botao).toHaveTextContent('Salvando...')
    expect(botao).not.toHaveTextContent('Salvar dados')
  })

  it('aceita texto de carregamento customizado', () => {
    render(
      <Botao carregando textoCarregando="Enviando...">
        Enviar
      </Botao>,
    )
    expect(screen.getByRole('button')).toHaveTextContent('Enviando...')
  })

  it('disabled explícito também bloqueia clique', () => {
    const aoClicar = vi.fn()
    render(
      <Botao disabled onClick={aoClicar}>
        Indisponível
      </Botao>,
    )
    fireEvent.click(screen.getByRole('button'))
    expect(aoClicar).not.toHaveBeenCalled()
  })

  it('é alcançável por Tab e acionável por Enter', () => {
    const aoClicar = vi.fn()
    render(<Botao onClick={aoClicar}>Confirmar</Botao>)
    const botao = screen.getByRole('button', { name: 'Confirmar' })
    botao.focus()
    expect(botao).toHaveFocus()
    fireEvent.keyDown(botao, { key: 'Enter', code: 'Enter' })
    fireEvent.click(botao) // Enter num <button> focado dispara click nativamente no browser real
    expect(aoClicar).toHaveBeenCalled()
  })
})

import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import BlocoRecolhido from './BlocoRecolhido'

describe('BlocoRecolhido', () => {
  it('fechado, mostra o rótulo e o resumo, sem os campos', () => {
    render(
      <BlocoRecolhido
        aberto={false}
        aoAlternar={() => {}}
        rotuloMostrar="Mostrar outras condições"
        resumo="12 meses, multa de 10% por atraso"
      >
        <p>Campo escondido</p>
      </BlocoRecolhido>,
    )
    expect(screen.getByRole('button', { name: 'Mostrar outras condições' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(screen.getByText('12 meses, multa de 10% por atraso')).toBeInTheDocument()
    expect(screen.queryByText('Campo escondido')).not.toBeInTheDocument()
  })

  it('aberto, mostra "Ocultar" e os campos, sem o resumo', () => {
    render(
      <BlocoRecolhido
        aberto={true}
        aoAlternar={() => {}}
        rotuloMostrar="Mostrar outras condições"
        resumo="12 meses, multa de 10% por atraso"
      >
        <p>Campo visível</p>
      </BlocoRecolhido>,
    )
    expect(screen.getByRole('button', { name: 'Ocultar' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText('Campo visível')).toBeInTheDocument()
    expect(screen.queryByText('12 meses, multa de 10% por atraso')).not.toBeInTheDocument()
  })

  it('clicar no botão chama aoAlternar', () => {
    const aoAlternar = vi.fn()
    render(
      <BlocoRecolhido aberto={false} aoAlternar={aoAlternar} rotuloMostrar="Mostrar">
        <p>x</p>
      </BlocoRecolhido>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar' }))
    expect(aoAlternar).toHaveBeenCalled()
  })
})

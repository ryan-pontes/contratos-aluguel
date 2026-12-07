import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import IndicadorDePassos from './IndicadorDePassos'

const PASSOS = [
  { numero: 1, rotulo: 'Imóvel' },
  { numero: 2, rotulo: 'Inquilino' },
  { numero: 3, rotulo: 'Datas e valores' },
  { numero: 4, rotulo: 'Garantia' },
  { numero: 5, rotulo: 'Conferir' },
  { numero: 6, rotulo: 'Gerar' },
]

describe('IndicadorDePassos', () => {
  it('texto mobile no formato exato de UX.md §11 ("Passo 3 de 6 — Datas e valores")', () => {
    render(<IndicadorDePassos passos={PASSOS} passoAtual={3} />)
    expect(screen.getByText('Passo 3 de 6 — Datas e valores')).toBeInTheDocument()
  })

  it('marca o passo atual com aria-current="step"', () => {
    render(<IndicadorDePassos passos={PASSOS} passoAtual={4} />)
    const atual = screen.getByText('4')
    expect(atual).toHaveAttribute('aria-current', 'step')
  })

  it('passos concluídos mostram marca de check, não o número', () => {
    render(<IndicadorDePassos passos={PASSOS} passoAtual={3} />)
    expect(screen.queryByText('1')).not.toBeInTheDocument()
    expect(screen.queryByText('2')).not.toBeInTheDocument()
  })

  it('rótulo de cada passo aparece na trilha', () => {
    render(<IndicadorDePassos passos={PASSOS} passoAtual={1} />)
    PASSOS.forEach((p) => {
      expect(screen.getAllByText(p.rotulo).length).toBeGreaterThan(0)
    })
  })
})

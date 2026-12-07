import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import AvisoVersaoFutura from './AvisoVersaoFutura'

describe('AvisoVersaoFutura', () => {
  it('bloqueia a tela, sem nenhuma ação (não existe botão "Preencher agora" aqui)', () => {
    render(<AvisoVersaoFutura />)
    expect(
      screen.getByText('Os dados salvos aqui são de uma versão mais nova deste site'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

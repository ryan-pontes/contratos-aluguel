import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import AvisoSemArmazenamento from './AvisoSemArmazenamento'

describe('AvisoSemArmazenamento', () => {
  it('mostra o texto literal de UX.md §10 e não tem nenhuma ação', () => {
    render(<AvisoSemArmazenamento />)
    expect(
      screen.getByText(
        'Este navegador não vai guardar seus dados agora (aba anônima ou privada). Abra o site numa aba comum para continuar.',
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})

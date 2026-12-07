import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import Rodape from './Rodape'
import { templateVersion } from '../../conteudo/contrato-residencial'

describe('Rodape', () => {
  it('mostra a versão do app (semver) e a versão do modelo de contrato', () => {
    render(<Rodape />)
    const regex = new RegExp(`^Versão \\d+\\.\\d+\\.\\d+ · Modelo do contrato v${templateVersion}$`)
    expect(screen.getByText(regex)).toBeInTheDocument()
  })

  it('mostra o crédito "Desenvolvido por nodechat" como link externo para ryanpontes.com', () => {
    render(<Rodape />)
    const link = screen.getByRole('link', {
      name: 'Desenvolvido por nodechat (abre em outra aba)',
    })
    expect(link).toHaveTextContent(/^Desenvolvido por nodechat/)
    expect(link).toHaveAttribute('href', 'https://ryanpontes.com')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('o crédito e a versão nunca saem na impressão (bloco inteiro com print:hidden)', () => {
    const { container } = render(<Rodape />)
    const raiz = container.firstElementChild
    expect(raiz).toHaveClass('print:hidden')
    expect(raiz).toContainElement(screen.getByRole('link', { name: /nodechat/ }))
  })
})

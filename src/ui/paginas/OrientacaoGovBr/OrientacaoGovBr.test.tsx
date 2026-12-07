import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import OrientacaoGovBr from './OrientacaoGovBr'

describe('OrientacaoGovBr', () => {
  it('mostra os 5 passos literais de UX §7, assinatura física em primeiro lugar', () => {
    render(<OrientacaoGovBr />)
    const itens = screen.getAllByRole('listitem')
    expect(itens).toHaveLength(5)
    expect(itens[0]).toHaveTextContent(
      'Assinar com caneta, no papel, já vale. Isso é só para quem preferir assinar pela internet.',
    )
    expect(itens[1]).toHaveTextContent('gov.br/assinatura-eletronica')
    expect(itens[2]).toHaveTextContent('Envie o arquivo PDF deste contrato.')
    expect(itens[3]).toHaveTextContent('o fiador, se houver')
    expect(itens[4]).toHaveTextContent(
      'Guarde o arquivo assinado junto com sua cópia de segurança.',
    )
  })

  it('não numera o texto manualmente (o <ol> já numera)', () => {
    render(<OrientacaoGovBr />)
    for (const item of screen.getAllByRole('listitem')) {
      expect(item.textContent?.trimStart()).not.toMatch(/^\d\./)
    }
  })
})

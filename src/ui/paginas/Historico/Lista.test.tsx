import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Lista from './Lista'
import { contratoDadosFicticio } from '../../../armazenamento/fixtures.test-helpers'
import type { ContratoGerado } from '../../../armazenamento/esquema'

function contratoFicticio(id: string): ContratoGerado {
  return {
    id,
    geradoEm: '2026-03-01T12:00:00.000Z',
    templateVersion: 1,
    dados: contratoDadosFicticio(),
  }
}

describe('Lista (histórico)', () => {
  it('sem contratos, mostra o estado vazio com CTA "Novo contrato"', () => {
    const aoNovoContrato = vi.fn()
    render(
      <Lista
        itens={[]}
        aoNovoContrato={aoNovoContrato}
        aoVer={() => {}}
        aoRenovar={() => {}}
        aoDuplicar={() => {}}
      />,
    )
    expect(screen.getByText('Nenhum contrato gerado ainda')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Novo contrato' }))
    expect(aoNovoContrato).toHaveBeenCalled()
  })

  it('com 2 contratos, renderiza os 2 itens', () => {
    render(
      <Lista
        itens={[
          { contrato: contratoFicticio('a'), status: 'ativo' },
          { contrato: contratoFicticio('b'), status: 'vencido' },
        ]}
        aoNovoContrato={() => {}}
        aoVer={() => {}}
        aoRenovar={() => {}}
        aoDuplicar={() => {}}
      />,
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
  })

  it('"Ver" de um item chama aoVer com o contrato certo', () => {
    const aoVer = vi.fn()
    const contrato = contratoFicticio('x')
    render(
      <Lista
        itens={[{ contrato, status: 'ativo' }]}
        aoNovoContrato={() => {}}
        aoVer={aoVer}
        aoRenovar={() => {}}
        aoDuplicar={() => {}}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /^Ver contrato de/ }))
    expect(aoVer).toHaveBeenCalledWith(contrato)
  })
})

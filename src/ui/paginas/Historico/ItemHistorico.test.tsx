import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import ItemHistorico from './ItemHistorico'
import { contratoDadosFicticio } from '../../../armazenamento/fixtures.test-helpers'
import type { ContratoGerado } from '../../../armazenamento/esquema'

function contratoFicticio(
  overrides: Parameters<typeof contratoDadosFicticio>[0] = {},
): ContratoGerado {
  return {
    id: 'contrato-1',
    geradoEm: '2026-03-01T12:00:00.000Z',
    templateVersion: 1,
    dados: contratoDadosFicticio(overrides),
  }
}

describe('ItemHistorico', () => {
  it('mostra inquilino, imóvel, período e status "Ativo"', () => {
    render(
      <ItemHistorico
        contrato={contratoFicticio()}
        status="ativo"
        aoVer={() => {}}
        aoRenovar={() => {}}
        aoDuplicar={() => {}}
      />,
    )
    expect(screen.getByText('João de Souza Fictício')).toBeInTheDocument()
    expect(
      screen.getByText('Rua das Acácias, 10, kitnet 03 — aluguel de R$ 900,00.'),
    ).toBeInTheDocument()
    expect(screen.getByText('De 01/03/2026 a 28/02/2027')).toBeInTheDocument()
    expect(screen.getByText('Ativo')).toBeInTheDocument()
  })

  it('mostra status "Vencido" quando informado', () => {
    render(
      <ItemHistorico
        contrato={contratoFicticio()}
        status="vencido"
        aoVer={() => {}}
        aoRenovar={() => {}}
        aoDuplicar={() => {}}
      />,
    )
    expect(screen.getByText('Vencido')).toBeInTheDocument()
  })

  it('"Ver", "Renovar" e "Duplicar" chamam as respectivas ações', () => {
    const aoVer = vi.fn()
    const aoRenovar = vi.fn()
    const aoDuplicar = vi.fn()
    render(
      <ItemHistorico
        contrato={contratoFicticio()}
        status="ativo"
        aoVer={aoVer}
        aoRenovar={aoRenovar}
        aoDuplicar={aoDuplicar}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /^Ver contrato de/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Renovar contrato de/ }))
    fireEvent.click(screen.getByRole('button', { name: /^Duplicar contrato de/ }))
    expect(aoVer).toHaveBeenCalledTimes(1)
    expect(aoRenovar).toHaveBeenCalledTimes(1)
    expect(aoDuplicar).toHaveBeenCalledTimes(1)
  })

  it('as três ações ficam numa grade de colunas iguais, "Ver" primeiro e destacado, nenhuma principal', () => {
    render(
      <ItemHistorico
        contrato={contratoFicticio()}
        status="ativo"
        aoVer={() => {}}
        aoRenovar={() => {}}
        aoDuplicar={() => {}}
      />,
    )
    const ver = screen.getByRole('button', { name: /^Ver contrato/ })
    const grade = ver.parentElement!
    expect(grade.className).toMatch(/\bgrid\b/)
    expect(grade.className).toContain('grid-cols-1')
    expect(grade.className).toContain('sm:grid-cols-3')
    expect(Array.from(grade.children, (b) => b.textContent)).toEqual(['Ver', 'Renovar', 'Duplicar'])
    // Um botão principal por tela: no histórico há um item por contrato, então nenhum é principal.
    for (const botao of Array.from(grade.children)) {
      expect(botao.className).not.toContain('bg-accent ')
    }
    expect(ver.className).toContain('border-accent')
    expect(ver.className).toContain('text-accent')
    for (const nome of [/^Renovar contrato/, /^Duplicar contrato/]) {
      expect(screen.getByRole('button', { name: nome }).className).toContain('border-border')
    }
  })
})

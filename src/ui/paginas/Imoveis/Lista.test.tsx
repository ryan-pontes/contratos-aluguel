import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Lista from './Lista'
import { imovelFicticio } from '../../../armazenamento/fixtures.test-helpers'

describe('Lista', () => {
  it('sem imóveis, mostra o estado vazio com CTA', () => {
    const aoAdicionar = vi.fn()
    render(
      <Lista imoveis={[]} aoAdicionar={aoAdicionar} aoEditar={() => {}} aoRemover={() => {}} />,
    )
    expect(screen.getByText('Nenhum imóvel cadastrado ainda')).toBeInTheDocument()
    // Um único "Adicionar imóvel": o do estado vazio (um botão principal por tela).
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar imóvel' }))
    expect(aoAdicionar).toHaveBeenCalled()
  })

  it('com 3 imóveis em fixture, a lista renderiza os 3 sem exigir digitação (RF-02)', () => {
    const imoveis = [
      imovelFicticio('imovel-1'),
      { ...imovelFicticio('imovel-2'), tipo: 'casa' as const, identificacaoUnidade: undefined },
      imovelFicticio('imovel-3'),
    ]
    render(
      <Lista imoveis={imoveis} aoAdicionar={() => {}} aoEditar={() => {}} aoRemover={() => {}} />,
    )
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('mostra endereço, tipo (badge) e aluguel de referência em cada cartão (UX §3)', () => {
    render(
      <Lista
        imoveis={[imovelFicticio()]}
        aoAdicionar={() => {}}
        aoEditar={() => {}}
        aoRemover={() => {}}
      />,
    )
    expect(screen.getByText('Kitnet')).toBeInTheDocument()
    expect(screen.getByText('Rua das Acácias, 10 — kitnet 03')).toBeInTheDocument()
    expect(screen.getByText('Aluguel de referência: R$ 900,00')).toBeInTheDocument()
  })

  it('editar chama aoEditar com o id do imóvel', () => {
    const aoEditar = vi.fn()
    render(
      <Lista
        imoveis={[imovelFicticio('imovel-x')]}
        aoAdicionar={() => {}}
        aoEditar={aoEditar}
        aoRemover={() => {}}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Editar imóvel/ }))
    expect(aoEditar).toHaveBeenCalledWith('imovel-x')
  })

  it('remover pede confirmação com o texto exato de UX §3 e só chama aoRemover ao confirmar', () => {
    const aoRemover = vi.fn()
    render(
      <Lista
        imoveis={[imovelFicticio('imovel-x')]}
        aoAdicionar={() => {}}
        aoEditar={() => {}}
        aoRemover={aoRemover}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Remover imóvel/ }))
    expect(
      screen.getByText(
        "Remover o imóvel 'Rua das Acácias, 10'? Os contratos já feitos com ele continuam no histórico, só ele sai da lista para novos contratos.",
      ),
    ).toBeInTheDocument()
    expect(aoRemover).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Remover' }))
    expect(aoRemover).toHaveBeenCalledWith('imovel-x')
  })

  it('cancelar a confirmação não chama aoRemover', () => {
    const aoRemover = vi.fn()
    render(
      <Lista
        imoveis={[imovelFicticio('imovel-x')]}
        aoAdicionar={() => {}}
        aoEditar={() => {}}
        aoRemover={aoRemover}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: /Remover imóvel/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(aoRemover).not.toHaveBeenCalled()
  })

  it('Editar e Remover mostram a palavra ao lado do ícone, não só o ícone', () => {
    render(
      <Lista
        imoveis={[imovelFicticio()]}
        aoAdicionar={() => {}}
        aoEditar={() => {}}
        aoRemover={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: /^Editar imóvel/ })).toHaveTextContent('Editar')
    expect(screen.getByRole('button', { name: /^Remover imóvel/ })).toHaveTextContent('Remover')
  })
})

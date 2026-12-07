import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Home from './Home'
import { gravar, obterSnapshot, reiniciarCacheParaTestes } from '../../../armazenamento/store'
import { storeVazio } from '../../../armazenamento/esquema'
import {
  CPF_INQUILINO,
  pessoaFicticia,
  storeComDadosFicticio,
} from '../../../armazenamento/fixtures.test-helpers'
import * as navegacao from '../../navegacao'

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
  history.replaceState(null, '', '#')
})

describe('Home', () => {
  it('não mostra "Voltar para o início" (é o próprio início)', () => {
    gravar(storeComDadosFicticio())
    render(<Home />)
    expect(screen.queryByRole('button', { name: 'Voltar para o início' })).not.toBeInTheDocument()
  })

  it('mostra o botão principal "Novo contrato" e os 4 atalhos (UX §11 — 5 destinos)', () => {
    gravar(storeComDadosFicticio())
    render(<Home />)
    expect(screen.getByRole('button', { name: 'Novo contrato' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Meus dados' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Meus imóveis' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Contratos feitos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cópia de segurança' })).toBeInTheDocument()
  })

  it('cada atalho navega para a rota certa', () => {
    gravar(storeComDadosFicticio())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Home />)

    fireEvent.click(screen.getByRole('button', { name: 'Novo contrato' }))
    expect(espiao).toHaveBeenLastCalledWith('contrato/imovel')

    fireEvent.click(screen.getByRole('button', { name: 'Meus dados' }))
    expect(espiao).toHaveBeenLastCalledWith('meus-dados')

    fireEvent.click(screen.getByRole('button', { name: 'Meus imóveis' }))
    expect(espiao).toHaveBeenLastCalledWith('imoveis')

    fireEvent.click(screen.getByRole('button', { name: 'Contratos feitos' }))
    expect(espiao).toHaveBeenLastCalledWith('historico')

    fireEvent.click(screen.getByRole('button', { name: 'Cópia de segurança' }))
    expect(espiao).toHaveBeenLastCalledWith('copia-de-seguranca')
  })

  it('sem rascunho, não mostra a faixa de "contrato pela metade"', () => {
    gravar(storeComDadosFicticio())
    render(<Home />)
    expect(
      screen.queryByText('Você tem um contrato pela metade. Continuar?'),
    ).not.toBeInTheDocument()
  })

  it('com rascunho, mostra a faixa literal de UX.md §10 e "Continuar de onde parei" vai para o passo certo', () => {
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    gravar({
      ...storeComDadosFicticio(),
      rascunho: { passoAtual: 4, dados: {} },
    })
    render(<Home />)

    expect(screen.getByText('Você tem um contrato pela metade. Continuar?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar de onde parei' }))
    expect(espiao).toHaveBeenCalledWith('contrato/garantia')
  })

  it('um único botão principal: com rascunho, é "Continuar de onde parei"; sem, "Novo contrato"', () => {
    const principal = (nome: string) =>
      screen.getByRole('button', { name: nome }).className.includes('bg-accent ')
    gravar({ ...storeComDadosFicticio(), rascunho: { passoAtual: 4, dados: {} } })
    const { unmount } = render(<Home />)
    expect(principal('Continuar de onde parei')).toBe(true)
    expect(principal('Novo contrato')).toBe(false)
    unmount()

    gravar({ ...storeComDadosFicticio(), rascunho: null })
    render(<Home />)
    expect(principal('Novo contrato')).toBe(true)
  })

  it('"Começar um novo" pede confirmação com o nome do inquilino do rascunho, se já preenchido', () => {
    gravar({
      ...storeComDadosFicticio(),
      rascunho: {
        passoAtual: 2,
        dados: {
          inquilino: pessoaFicticia(CPF_INQUILINO, { nome: 'João Lima Fictício', genero: 'm' }),
        },
      },
    })
    render(<Home />)

    fireEvent.click(screen.getByRole('button', { name: 'Começar um novo' }))
    expect(
      screen.getByText(
        "Começar um novo contrato vai apagar o que você preencheu em 'Contrato de João Lima Fictício'. Quer mesmo começar de novo?",
      ),
    ).toBeInTheDocument()
  })

  it('confirmar "Começar um novo" descarta o rascunho (grava rascunho: null)', () => {
    gravar({
      ...storeComDadosFicticio(),
      rascunho: { passoAtual: 1, dados: {} },
    })
    render(<Home />)

    fireEvent.click(screen.getByRole('button', { name: 'Começar um novo' }))
    const botoesConfirmar = screen.getAllByRole('button', { name: 'Começar um novo' })
    fireEvent.click(botoesConfirmar[botoesConfirmar.length - 1])

    expect(obterSnapshot().rascunho).toBeNull()
  })

  it('sem meusDados, mostra aviso para finalizar o cadastro (defensivo — RF-01 já evita isto via App.tsx)', () => {
    gravar({ ...storeVazio(), meusDados: null })
    render(<Home />)
    expect(screen.getByText(/finalize seu cadastro/)).toBeInTheDocument()
  })
})

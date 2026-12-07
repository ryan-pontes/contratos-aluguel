import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import CabecalhoPassos from './CabecalhoPassos'
import * as navegacao from '../../navegacao'

describe('CabecalhoPassos', () => {
  it('mostra o indicador de progresso mobile com o passo e rótulo certos', () => {
    render(<CabecalhoPassos passoAtual={3} />)
    expect(screen.getByText('Passo 3 de 6 — Datas e valores')).toBeInTheDocument()
  })

  it('"Sair sem terminar" pede confirmação com o texto literal de UX §11', () => {
    render(<CabecalhoPassos passoAtual={1} />)
    fireEvent.click(screen.getByRole('button', { name: 'Sair sem terminar' }))
    expect(
      screen.getByText('O que você preencheu fica salvo. Quer sair mesmo?'),
    ).toBeInTheDocument()
  })

  it('confirmar a saída navega para a home', () => {
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<CabecalhoPassos passoAtual={1} />)
    fireEvent.click(screen.getByRole('button', { name: 'Sair sem terminar' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Sair sem terminar' })[1])
    expect(espiao).toHaveBeenCalledWith('home')
  })

  it('cancelar a saída não navega', () => {
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<CabecalhoPassos passoAtual={1} />)
    fireEvent.click(screen.getByRole('button', { name: 'Sair sem terminar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(espiao).not.toHaveBeenCalled()
  })
})

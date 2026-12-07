import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Passo1Imovel from './Passo1Imovel'
import { gravar, obterSnapshot, reiniciarCacheParaTestes } from '../../../armazenamento/store'
import { imovelFicticio, storeComDadosFicticio } from '../../../armazenamento/fixtures.test-helpers'
import * as navegacao from '../../navegacao'
import { marcarRetornoAConferir } from './retornoAConferir'
import { consumirRetornoAoAssistente } from './retornoAposImovel'

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
  history.replaceState(null, '', '#')
  consumirRetornoAoAssistente() // limpa qualquer marca deixada por outro teste.
})

describe('Passo1Imovel', () => {
  it('sem "Meus dados", mostra o estado vazio que leva a Meus dados', () => {
    gravar({ ...storeComDadosFicticio(), meusDados: null })
    render(<Passo1Imovel />)
    expect(screen.getByText('Finalize seu cadastro primeiro')).toBeInTheDocument()
  })

  it('sem imóvel cadastrado, mostra o estado vazio e marca o retorno ao escolher cadastrar', () => {
    gravar({ ...storeComDadosFicticio(), imoveis: [] })
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo1Imovel />)
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar primeiro imóvel' }))
    expect(espiao).toHaveBeenCalledWith('imoveis')
    expect(consumirRetornoAoAssistente()).toBe(true)
  })

  it('com só 1 imóvel, já vem selecionado com o atalho "Trocar"', () => {
    gravar(storeComDadosFicticio())
    render(<Passo1Imovel />)
    expect(screen.getByRole('button', { name: 'Trocar' })).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
  })

  it('"Trocar" revela a escolha em cartões', () => {
    gravar(storeComDadosFicticio())
    render(<Passo1Imovel />)
    fireEvent.click(screen.getByRole('button', { name: 'Trocar' }))
    expect(screen.getByRole('radiogroup')).toBeInTheDocument()
  })

  it('com 2+ imóveis, mostra a escolha em cartões direto', () => {
    const store = storeComDadosFicticio()
    gravar({ ...store, imoveis: [imovelFicticio('imovel-1'), imovelFicticio('imovel-2')] })
    render(<Passo1Imovel />)
    expect(screen.getByRole('radiogroup')).toBeInTheDocument()
  })

  it('continuar sem escolher nada mostra o erro e não avança', () => {
    const store = storeComDadosFicticio()
    gravar({ ...store, imoveis: [imovelFicticio('imovel-1'), imovelFicticio('imovel-2')] })
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo1Imovel />)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Falta preencher este campo para continuar.')).toBeInTheDocument()
    expect(espiao).not.toHaveBeenCalledWith('contrato/inquilino')
  })

  it('continuar com imóvel escolhido grava o patch no rascunho e avança para o passo 2', () => {
    gravar(storeComDadosFicticio())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo1Imovel />)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(espiao).toHaveBeenCalledWith('contrato/inquilino')
    const rascunho = obterSnapshot().rascunho
    expect(rascunho?.passoAtual).toBe(2)
    expect(rascunho?.dados.imovel?.id).toBe(imovelFicticio().id)
    expect(rascunho?.dados.aluguelCentavos).toBe(imovelFicticio().aluguelReferenciaCentavos)
  })

  it('vindo de "Corrigir" na conferência, continuar grava o patch e volta direto à conferência (sem passar pelo passo 2)', () => {
    gravar({ ...storeComDadosFicticio(), rascunho: { passoAtual: 5, dados: {} } })
    marcarRetornoAConferir()
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo1Imovel />)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(espiao).toHaveBeenCalledWith('contrato/conferir')
    expect(espiao).not.toHaveBeenCalledWith('contrato/inquilino')
    expect(obterSnapshot().rascunho?.passoAtual).toBe(5)
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Passo2Inquilino from './Passo2Inquilino'
import { gravar, obterSnapshot, reiniciarCacheParaTestes } from '../../../armazenamento/store'
import {
  CPF_INQUILINO,
  imovelFicticio,
  pessoaFicticia,
  storeComDadosFicticio,
} from '../../../armazenamento/fixtures.test-helpers'
import * as navegacao from '../../navegacao'
import { marcarRetornoAConferir } from './retornoAConferir'

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
  history.replaceState(null, '', '#')
})

function storeComImovelEscolhido() {
  return {
    ...storeComDadosFicticio(),
    rascunho: { passoAtual: 2, dados: { imovel: imovelFicticio() } },
  }
}

function preencherPessoa(): void {
  fireEvent.click(screen.getByRole('radio', { name: 'Senhor' }))
  fireEvent.change(screen.getByLabelText('Nome completo'), {
    target: { value: 'João de Souza Fictício' },
  })
  fireEvent.change(screen.getByLabelText('Estado civil'), { target: { value: 'solteiro' } })
  fireEvent.change(screen.getByLabelText('Profissão'), { target: { value: 'Pedreiro' } })
  fireEvent.change(screen.getByLabelText('RG'), { target: { value: '1234567' } })
  fireEvent.change(screen.getByLabelText('CPF'), { target: { value: CPF_INQUILINO } })
  fireEvent.blur(screen.getByLabelText('CPF'))
}

describe('Passo2Inquilino', () => {
  it('nome do inquilino quebra a linha (multilinha) em vez de esconder o sobrenome', () => {
    gravar(storeComImovelEscolhido())
    render(<Passo2Inquilino />)
    expect(screen.getByLabelText('Nome completo')).toBeInstanceOf(HTMLTextAreaElement)
  })

  it('sem imóvel escolhido no rascunho, redireciona para o passo 1', () => {
    gravar(storeComDadosFicticio())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo2Inquilino />)
    expect(espiao).toHaveBeenCalledWith('contrato/imovel')
  })

  it('escolher "Senhor" não mostra um erro falso de campo obrigatório (closure defasada no mesmo evento mudar+sair)', () => {
    gravar(storeComImovelEscolhido())
    render(<Passo2Inquilino />)
    fireEvent.click(screen.getByRole('radio', { name: 'Senhor' }))
    expect(screen.queryByText('Falta preencher este campo para continuar.')).not.toBeInTheDocument()
  })

  it('escolher "solteiro" no estado civil não mostra um erro falso de campo obrigatório', () => {
    gravar(storeComImovelEscolhido())
    render(<Passo2Inquilino />)
    fireEvent.change(screen.getByLabelText('Estado civil'), { target: { value: 'solteiro' } })
    expect(screen.queryByText('Falta preencher este campo para continuar.')).not.toBeInTheDocument()
  })

  it('CPF inválido bloqueia avanço com a mensagem de UX §11', () => {
    gravar(storeComImovelEscolhido())
    render(<Passo2Inquilino />)
    fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: 'Teste' } })
    fireEvent.change(screen.getByLabelText('CPF'), { target: { value: '12345678900' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Esse CPF não confere. Confira os números.')).toBeInTheDocument()
  })

  it('preencher os campos válidos avança para o passo 3 e grava o inquilino no rascunho', () => {
    gravar(storeComImovelEscolhido())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo2Inquilino />)
    preencherPessoa()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(espiao).toHaveBeenCalledWith('contrato/datas-valores')
    const rascunho = obterSnapshot().rascunho
    expect(rascunho?.passoAtual).toBe(3)
    expect(rascunho?.dados.inquilino?.nome).toBe('João de Souza Fictício')
    expect(rascunho?.dados.inquilino?.cpf).toBe(CPF_INQUILINO)
  })

  it('sair de um campo deixando o inquilino inteiro válido já grava no rascunho (sem clicar Continuar)', () => {
    gravar(storeComImovelEscolhido())
    render(<Passo2Inquilino />)
    preencherPessoa()
    expect(obterSnapshot().rascunho?.dados.inquilino?.cpf).toBe(CPF_INQUILINO)
  })

  it('fechar e reabrir no passo 2 recupera os dados já preenchidos', () => {
    const inquilino = pessoaFicticia(CPF_INQUILINO, { nome: 'Maria Fictícia', genero: 'f' })
    gravar({
      ...storeComDadosFicticio(),
      rascunho: { passoAtual: 2, dados: { imovel: imovelFicticio(), inquilino } },
    })
    render(<Passo2Inquilino />)
    expect(screen.getByLabelText('Nome completo')).toHaveValue('Maria Fictícia')
    expect(screen.getByLabelText('RG')).toHaveValue(inquilino.rg)
  })

  it('Voltar navega para o passo 1', () => {
    gravar(storeComImovelEscolhido())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo2Inquilino />)
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(espiao).toHaveBeenCalledWith('contrato/imovel')
  })

  it('vindo de "Corrigir" na conferência, continuar volta direto à conferência (sem passar pelo passo 3)', () => {
    gravar({
      ...storeComImovelEscolhido(),
      rascunho: { passoAtual: 5, dados: { imovel: imovelFicticio() } },
    })
    marcarRetornoAConferir()
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo2Inquilino />)
    preencherPessoa()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(espiao).toHaveBeenCalledWith('contrato/conferir')
    expect(espiao).not.toHaveBeenCalledWith('contrato/datas-valores')
    expect(obterSnapshot().rascunho?.passoAtual).toBe(5)
  })
})

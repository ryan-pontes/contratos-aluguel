import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import Passo5Conferir from './Passo5Conferir'
import { gravar, obterSnapshot, reiniciarCacheParaTestes } from '../../../armazenamento/store'
import type { Rascunho } from '../../../armazenamento/esquema'
import {
  CPF_INQUILINO,
  imovelFicticio,
  meusDadosFicticio,
  padroesFicticio,
  pessoaFicticia,
  storeComDadosFicticio,
} from '../../../armazenamento/fixtures.test-helpers'
import * as navegacao from '../../navegacao'
import { construirPatchImovel } from './patchImovel'
import { consumirRetornoAConferir } from './retornoAConferir'

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
  history.replaceState(null, '', '#')
  consumirRetornoAConferir()
})

function dadosCompletos(overrides: Partial<Rascunho['dados']> = {}): Rascunho['dados'] {
  const imovel = imovelFicticio()
  return {
    ...construirPatchImovel(imovel, padroesFicticio(), meusDadosFicticio()),
    inquilino: pessoaFicticia(CPF_INQUILINO, { nome: 'João Lima Fictício', genero: 'm' }),
    dataInicio: { ano: 2026, mes: 3, dia: 1 },
    garantia: { tipo: 'caucao', valorCentavos: 200000 },
    ...overrides,
  }
}

function storeNaConferencia(overrides: Partial<Rascunho['dados']> = {}) {
  return {
    ...storeComDadosFicticio(),
    rascunho: { passoAtual: 5, dados: dadosCompletos(overrides) },
  }
}

describe('Passo5Conferir', () => {
  it('sem garantia no rascunho, redireciona para o passo 4', () => {
    gravar({
      ...storeComDadosFicticio(),
      rascunho: {
        passoAtual: 5,
        dados: {
          imovel: imovelFicticio(),
          inquilino: pessoaFicticia(CPF_INQUILINO),
          dataInicio: { ano: 2026, mes: 3, dia: 1 },
        },
      },
    })
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo5Conferir />)
    expect(espiao).toHaveBeenCalledWith('contrato/garantia')
  })

  it('mostra os 4 blocos em frase simples (UX §6, literal) e "Gerar contrato" habilitado', () => {
    gravar(storeNaConferencia())
    render(<Passo5Conferir />)

    expect(
      screen.getByText('Rua das Acácias, 10, kitnet 03 — aluguel de R$ 900,00.'),
    ).toBeInTheDocument()
    expect(screen.getByText('João Lima Fictício, CPF 987.654.321-00.')).toBeInTheDocument()
    expect(
      screen.getByText('De 01/03/2026 a 28/02/2027, vencimento todo dia 5.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Caução de R$ 2.000,00 (dois mil reais).')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Gerar contrato' })).not.toBeDisabled()
  })

  it('"Corrigir" no bloco Inquilino marca o retorno e navega ao passo certo', () => {
    gravar(storeNaConferencia())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo5Conferir />)
    const bloco = screen.getByText('João Lima Fictício, CPF 987.654.321-00.').closest('div')! // o cartão do bloco
    fireEvent.click(within(bloco).getByRole('button', { name: 'Corrigir' }))
    expect(espiao).toHaveBeenCalledWith('contrato/inquilino')
    expect(consumirRetornoAConferir()).toBe(true)
  })

  it('bloco "Regras deste contrato" começa recolhido, com resumo e sem os campos', () => {
    gravar(storeNaConferencia())
    render(<Passo5Conferir />)
    expect(
      screen.getByRole('button', { name: 'Mostrar regras deste contrato' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('radiogroup', { name: 'Incluir regra sobre animais?' }),
    ).not.toBeInTheDocument()
  })

  it('regras deste contrato: "Não incluir" animais grava no rascunho e some do resumo', () => {
    gravar(storeNaConferencia())
    render(<Passo5Conferir />)
    expect(screen.getByText(/sem animais/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar regras deste contrato' }))
    const grupo = screen.getByRole('radiogroup', { name: 'Incluir regra sobre animais?' })
    expect(within(grupo).getByRole('radio', { name: 'Proibir' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    fireEvent.click(within(grupo).getByRole('radio', { name: 'Não incluir' }))
    expect(obterSnapshot().rascunho?.dados.regrasEfetivas?.animais).toBe('nao-mencionar')
    expect(screen.queryByText(/sem animais/)).not.toBeInTheDocument()
  })

  it('"+ Adicionar testemunha" revela nome e CPF, até o limite de 2', () => {
    gravar(storeNaConferencia())
    render(<Passo5Conferir />)
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar testemunhas' }))
    fireEvent.click(screen.getByRole('button', { name: '+ Adicionar testemunha' }))
    expect(screen.getByLabelText('Testemunha 1 — nome')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: '+ Adicionar testemunha' }))
    expect(screen.getByLabelText('Testemunha 2 — nome')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '+ Adicionar testemunha' })).not.toBeInTheDocument()
  })

  it('testemunha completa e válida grava no rascunho', () => {
    gravar(storeNaConferencia())
    render(<Passo5Conferir />)
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar testemunhas' }))
    fireEvent.click(screen.getByRole('button', { name: '+ Adicionar testemunha' }))
    fireEvent.change(screen.getByLabelText('Testemunha 1 — nome'), {
      target: { value: 'Carlos Testemunha Fictício' },
    })
    fireEvent.change(screen.getByLabelText('Testemunha 1 — CPF'), {
      target: { value: CPF_INQUILINO },
    })
    fireEvent.blur(screen.getByLabelText('Testemunha 1 — CPF'))
    expect(obterSnapshot().rascunho?.dados.testemunhas).toEqual([
      { nome: 'Carlos Testemunha Fictício', cpf: CPF_INQUILINO },
    ])
  })

  it('"Ver como vai ficar o contrato" abre a prévia; Esc fecha e devolve o foco', () => {
    gravar(storeNaConferencia())
    render(<Passo5Conferir />)
    const botaoAbrir = screen.getByRole('button', { name: 'Ver como vai ficar o contrato' })
    botaoAbrir.focus()
    fireEvent.click(botaoAbrir)

    const dialogo = screen.getByRole('dialog', { name: 'Prévia do contrato' })
    expect(within(dialogo).getByRole('heading', { level: 2 })).toHaveTextContent(
      'Contrato de Locação Residencial',
    )
    expect(dialogo).toBeVisible()
    fireEvent(dialogo, new Event('cancel', { cancelable: true }))
    expect(dialogo).not.toBeVisible()
    expect(botaoAbrir).toHaveFocus()
  })

  it('"Voltar à conferência" fecha a prévia e devolve o foco a quem abriu', () => {
    gravar(storeNaConferencia())
    render(<Passo5Conferir />)
    const botaoAbrir = screen.getByRole('button', { name: 'Ver como vai ficar o contrato' })
    botaoAbrir.focus()
    fireEvent.click(botaoAbrir)
    const dialogo = screen.getByRole('dialog', { name: 'Prévia do contrato' })
    fireEvent.click(screen.getByRole('button', { name: 'Voltar à conferência' }))
    expect(dialogo).not.toBeVisible()
    expect(botaoAbrir).toHaveFocus()
  })

  it('caução acima do limite legal (editado por fora) bloqueia "Gerar contrato" com aviso e "Corrigir"', () => {
    gravar(storeNaConferencia({ garantia: { tipo: 'caucao', valorCentavos: 400000 } }))
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo5Conferir />)
    expect(screen.getByRole('button', { name: 'Gerar contrato' })).toBeDisabled()
    const avisos = screen.getAllByRole('alert')
    expect(avisos.some((a) => /caução/i.test(a.textContent ?? ''))).toBe(true)
    fireEvent.click(screen.getAllByRole('button', { name: 'Corrigir' }).slice(-1)[0])
    expect(espiao).toHaveBeenCalledWith('contrato/garantia')
  })

  it('"Gerar contrato" avança para o passo 6 com o retrato de Meus dados salvo no rascunho', () => {
    gravar(storeNaConferencia())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo5Conferir />)
    fireEvent.click(screen.getByRole('button', { name: 'Gerar contrato' }))
    expect(espiao).toHaveBeenCalledWith('contrato/gerar')
    const rascunho = obterSnapshot().rascunho
    expect(rascunho?.passoAtual).toBe(6)
    expect(rascunho?.dados.meusDados).toEqual(meusDadosFicticio())
    expect(obterSnapshot().contratos).toHaveLength(1) // não grava em Store.contratos (é da story 10).
  })
})

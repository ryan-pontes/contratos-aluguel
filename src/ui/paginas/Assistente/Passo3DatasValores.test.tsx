import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Passo3DatasValores from './Passo3DatasValores'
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
import { marcarRetornoAConferir } from './retornoAConferir'

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
  history.replaceState(null, '', '#')
})

function dadosDoPasso3(): Rascunho['dados'] {
  const imovel = imovelFicticio()
  return {
    ...construirPatchImovel(imovel, padroesFicticio(), meusDadosFicticio()),
    inquilino: pessoaFicticia(CPF_INQUILINO, { nome: 'João Fictício', genero: 'm' }),
  }
}

function storeNoPasso3() {
  return {
    ...storeComDadosFicticio(),
    rascunho: { passoAtual: 3, dados: dadosDoPasso3() },
  }
}

describe('Passo3DatasValores', () => {
  it('sem inquilino no rascunho, redireciona para o passo 2', () => {
    gravar({
      ...storeComDadosFicticio(),
      rascunho: { passoAtual: 3, dados: { imovel: imovelFicticio() } },
    })
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo3DatasValores />)
    expect(espiao).toHaveBeenCalledWith('contrato/inquilino')
  })

  it('aluguel pré-preenchido mostra o valor por extenso', () => {
    gravar(storeNoPasso3())
    render(<Passo3DatasValores />)
    expect(screen.getByText('novecentos reais.')).toBeInTheDocument()
  })

  it('digitar a data de início mostra o término em linguagem simples', () => {
    gravar(storeNoPasso3())
    render(<Passo3DatasValores />)
    fireEvent.change(screen.getByLabelText('Data de início'), { target: { value: '01032026' } })
    expect(screen.getByText('Termina em 28 de fevereiro de 2027.')).toBeInTheDocument()
  })

  it('continuar sem data de início bloqueia com a mensagem de campo obrigatório', () => {
    gravar(storeNoPasso3())
    render(<Passo3DatasValores />)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByText('Falta preencher este campo para continuar.')).toBeInTheDocument()
  })

  it('taxa de pintura "sim" revela total e parcelas, com a parcela só calculada (nunca um campo)', () => {
    gravar(storeNoPasso3())
    render(<Passo3DatasValores />)
    fireEvent.click(
      screen.getByRole('radiogroup', { name: 'Vai cobrar taxa de pintura neste contrato?' }),
    )
    fireEvent.click(screen.getByRole('radio', { name: 'Sim' }))

    expect(screen.getByLabelText('Valor total da taxa de pintura')).toBeInTheDocument()
    expect(screen.getByLabelText('Em quantas parcelas')).toBeInTheDocument()
    expect(screen.queryByLabelText(/parcela.*r\$/i)).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Valor total da taxa de pintura'), {
      target: { value: '120000' },
    })
    fireEvent.change(screen.getByLabelText('Em quantas parcelas'), { target: { value: '3' } })
    expect(screen.getByText('Parcela de R$ 400,00.')).toBeInTheDocument()
  })

  it('continuar com tudo válido avança para a garantia e grava o patch no rascunho', () => {
    gravar(storeNoPasso3())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo3DatasValores />)
    fireEvent.change(screen.getByLabelText('Data de início'), { target: { value: '01032026' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(espiao).toHaveBeenCalledWith('contrato/garantia')
    const rascunho = obterSnapshot().rascunho
    expect(rascunho?.passoAtual).toBe(4)
    expect(rascunho?.dados.dataInicio).toEqual({ ano: 2026, mes: 3, dia: 1 })
    expect(rascunho?.dados.aluguelCentavos).toBe(90000)
  })

  it('mudar o prazo neste contrato não altera Store.padroes (só a cópia no rascunho)', () => {
    gravar(storeNoPasso3())
    render(<Passo3DatasValores />)
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar outras condições' }))
    fireEvent.change(screen.getByLabelText('Prazo do contrato (meses)'), {
      target: { value: '24' },
    })
    fireEvent.blur(screen.getByLabelText('Prazo do contrato (meses)'))

    expect(obterSnapshot().rascunho?.dados.prazoMeses).toBe(24)
    expect(obterSnapshot().padroes).toEqual(padroesFicticio())
  })

  it('juros "1,5" digitado tecla a tecla grava 1,5 no rascunho, nunca 15', () => {
    gravar(storeNoPasso3())
    render(<Passo3DatasValores />)
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar outras condições' }))
    const juros = screen.getByLabelText('Juros por mês de atraso (%)')
    fireEvent.change(juros, { target: { value: '' } })
    for (const prefixo of ['1', '1,', '1,5'])
      fireEvent.change(juros, { target: { value: prefixo } })
    fireEvent.blur(juros)

    expect(juros).toHaveValue('1,5')
    expect(obterSnapshot().rascunho?.dados.jurosMesPercentual).toBe(1.5)
    expect(obterSnapshot().padroes).toEqual(padroesFicticio())
  })

  it('juros "1 5" digitado tecla a tecla mostra o erro, não grava nada e não deixa continuar', () => {
    gravar(storeNoPasso3())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo3DatasValores />)
    const antes = obterSnapshot().rascunho?.dados
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar outras condições' }))
    const juros = screen.getByLabelText('Juros por mês de atraso (%)')
    fireEvent.change(juros, { target: { value: '' } })
    for (const prefixo of ['1', '1 ', '1 5'])
      fireEvent.change(juros, { target: { value: prefixo } })
    fireEvent.blur(juros)

    expect(
      screen.getByText('Use só números, com vírgula se precisar, como 1,5.'),
    ).toBeInTheDocument()
    expect(obterSnapshot().rascunho?.dados.jurosMesPercentual).toBe(antes?.jurosMesPercentual)

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(espiao).not.toHaveBeenCalledWith('contrato/garantia')
    expect(obterSnapshot().rascunho?.dados.jurosMesPercentual).toBe(antes?.jurosMesPercentual)
  })

  it.each(['', '%', '   '])(
    'multa "%s": tratada como campo vazio — pede para preencher e não avança',
    (texto) => {
      // Com a data de início preenchida, a multa é o único campo que pode barrar o avanço.
      const store = storeNoPasso3()
      gravar({
        ...store,
        rascunho: {
          ...store.rascunho,
          dados: { ...store.rascunho.dados, dataInicio: { ano: 2026, mes: 3, dia: 1 } },
        },
      })
      const espiao = vi.spyOn(navegacao, 'navegarPara')
      render(<Passo3DatasValores />)
      fireEvent.click(screen.getByRole('button', { name: 'Mostrar outras condições' }))
      const multa = screen.getByLabelText('Multa por atraso (%)')
      fireEvent.change(multa, { target: { value: texto } })
      fireEvent.blur(multa)
      fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

      expect(multa).toHaveAttribute('aria-invalid', 'true')
      expect(document.getElementById(multa.getAttribute('aria-describedby')!)).toHaveTextContent(
        'Falta preencher este campo para continuar.',
      )
      expect(screen.queryByText('Digite só números.')).not.toBeInTheDocument()
      expect(espiao).not.toHaveBeenCalledWith('contrato/garantia')
      expect(obterSnapshot().rascunho?.passoAtual).toBe(3)
      // Mesmo resultado de apagar o campo: nenhum número inventado vai para o rascunho.
      expect(obterSnapshot().rascunho?.dados.multaAtrasoPercentual).toBeUndefined()
    },
  )

  it('resumo das outras condições usa o número lido: "10%" e "1.5" viram "10%" e "1,5%"', () => {
    gravar(storeNoPasso3())
    render(<Passo3DatasValores />)
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar outras condições' }))
    const multa = screen.getByLabelText('Multa por atraso (%)')
    fireEvent.change(multa, { target: { value: '10%' } })
    fireEvent.blur(multa)
    const juros = screen.getByLabelText('Juros por mês de atraso (%)')
    fireEvent.change(juros, { target: { value: '1.5' } })
    fireEvent.blur(juros)
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar' }))

    expect(screen.getByText(/multa de 10% por atraso, juros de 1,5% ao mês/)).toBeInTheDocument()
    expect(screen.queryByText(/%%/)).not.toBeInTheDocument()
  })

  it('Voltar navega para o passo 2', () => {
    gravar(storeNoPasso3())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo3DatasValores />)
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(espiao).toHaveBeenCalledWith('contrato/inquilino')
  })

  it('vindo de "Corrigir" na conferência, continuar volta direto à conferência (sem passar pela garantia)', () => {
    gravar({
      ...storeComDadosFicticio(),
      rascunho: { passoAtual: 5, dados: dadosDoPasso3() },
    })
    marcarRetornoAConferir()
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo3DatasValores />)
    fireEvent.change(screen.getByLabelText('Data de início'), { target: { value: '01032026' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(espiao).toHaveBeenCalledWith('contrato/conferir')
    expect(espiao).not.toHaveBeenCalledWith('contrato/garantia')
    expect(obterSnapshot().rascunho?.passoAtual).toBe(5)
  })
})

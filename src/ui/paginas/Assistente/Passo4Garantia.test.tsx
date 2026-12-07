import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import Passo4Garantia from './Passo4Garantia'
import { gravar, obterSnapshot, reiniciarCacheParaTestes } from '../../../armazenamento/store'
import type { Rascunho } from '../../../armazenamento/esquema'
import {
  CPF_INQUILINO,
  enderecoFicticio,
  gerarCPF,
  imovelFicticio,
  meusDadosFicticio,
  padroesFicticio,
  pessoaFicticia,
  storeComDadosFicticio,
} from '../../../armazenamento/fixtures.test-helpers'
import * as navegacao from '../../navegacao'
import { CARTOES_GARANTIA } from './garantiaCampos'
import { construirPatchImovel } from './patchImovel'

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
  history.replaceState(null, '', '#')
})

/** O nome acessível do cartão junta rótulo + descrição (`EscolhaEmCartoes` não tem
 * `aria-label` próprio) — por isso "Sem garantia" e "Sem garantia, com aluguel adiantado" não
 * dão pra distinguir só pelo prefixo; usa o par exato de `CARTOES_GARANTIA`. */
function radioDoCartao(rotulo: string) {
  const cartao = CARTOES_GARANTIA.find((c) => c.rotulo === rotulo)
  if (!cartao) throw new Error(`Cartão "${rotulo}" não encontrado`)
  return screen.getByRole('radio', { name: `${cartao.rotulo}${cartao.descricao}` })
}

const CPF_FIADOR = gerarCPF([5, 5, 5, 4, 4, 4, 3, 3, 3])
const CPF_CONJUGE = gerarCPF([1, 1, 1, 2, 2, 2, 3, 3, 3])

function dadosDoPasso4(overrides: Partial<Rascunho['dados']> = {}): Rascunho['dados'] {
  const imovel = imovelFicticio()
  return {
    ...construirPatchImovel(imovel, padroesFicticio(), meusDadosFicticio()),
    inquilino: pessoaFicticia(CPF_INQUILINO, { nome: 'João Fictício', genero: 'm' }),
    dataInicio: { ano: 2026, mes: 3, dia: 1 },
    ...overrides,
  }
}

function storeNoPasso4(overrides: Partial<Rascunho['dados']> = {}) {
  return {
    ...storeComDadosFicticio(),
    rascunho: { passoAtual: 4, dados: dadosDoPasso4(overrides) },
  }
}

describe('Passo4Garantia', () => {
  it('sem data de início no rascunho, redireciona para o passo 3', () => {
    gravar({
      ...storeComDadosFicticio(),
      rascunho: {
        passoAtual: 4,
        dados: { imovel: imovelFicticio(), inquilino: pessoaFicticia(CPF_INQUILINO) },
      },
    })
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo4Garantia />)
    expect(espiao).toHaveBeenCalledWith('contrato/datas-valores')
  })

  it('mostra os 4 cartões, pré-marcado o padrão do casal (caução)', () => {
    gravar(storeNoPasso4())
    render(<Passo4Garantia />)
    expect(radioDoCartao('Fiador')).toBeInTheDocument()
    expect(radioDoCartao('Caução')).toBeInTheDocument()
    expect(radioDoCartao('Sem garantia, com aluguel adiantado')).toBeInTheDocument()
    expect(radioDoCartao('Sem garantia')).toHaveAttribute('aria-checked', 'false')
    expect(radioDoCartao('Caução')).toHaveAttribute('aria-checked', 'true')
  })

  it('caução acima de 3 aluguéis bloqueia o avanço com a mensagem exata de UX §5', () => {
    gravar(storeNoPasso4())
    render(<Passo4Garantia />)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    fireEvent.change(screen.getByLabelText('Valor da caução'), { target: { value: '270001' } })
    fireEvent.blur(screen.getByLabelText('Valor da caução'))

    expect(
      screen.getByText(
        'O valor da caução não pode passar de 3 aluguéis (neste contrato, R$ 2.700,00). Diminua o valor ou escolha outra garantia.',
      ),
    ).toBeInTheDocument()

    const espiao = vi.spyOn(navegacao, 'navegarPara')
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(espiao).not.toHaveBeenCalledWith('contrato/conferir')
  })

  it('sugestão de "3 aluguéis" preenche o valor exato e não bloqueia', () => {
    gravar(storeNoPasso4())
    render(<Passo4Garantia />)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    fireEvent.click(screen.getByRole('button', { name: /3 aluguéis \(R\$ 2\.700,00\)/ }))
    expect(screen.queryByText(/não pode passar de 3 aluguéis/)).not.toBeInTheDocument()
  })

  it('sair do campo com caução dentro do limite não acusa excesso (o evento de foco não vira valor)', () => {
    gravar(storeNoPasso4())
    render(<Passo4Garantia />)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    const campo = screen.getByLabelText('Valor da caução')
    fireEvent.change(campo, { target: { value: '180000' } })
    fireEvent.blur(campo)

    expect(screen.queryByText(/não pode passar de 3 aluguéis/)).not.toBeInTheDocument()
    expect(obterSnapshot().rascunho?.dados.garantia).toEqual({
      tipo: 'caucao',
      valorCentavos: 180000,
    })
  })

  it('caução válida avança para a conferência e grava a garantia no rascunho', () => {
    gravar(storeNoPasso4())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo4Garantia />)
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    fireEvent.change(screen.getByLabelText('Valor da caução'), { target: { value: '180000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(espiao).toHaveBeenCalledWith('contrato/conferir')
    const rascunho = obterSnapshot().rascunho
    expect(rascunho?.passoAtual).toBe(5)
    expect(rascunho?.dados.garantia).toEqual({ tipo: 'caucao', valorCentavos: 180000 })
  })

  it('fiador casado revela nome e CPF do cônjuge; completo avança e grava a cláusula de fiança', () => {
    gravar(storeNoPasso4())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo4Garantia />)

    fireEvent.click(radioDoCartao('Fiador'))
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    fireEvent.click(screen.getByRole('radio', { name: 'Senhor' }))
    expect(screen.queryByText('Falta preencher este campo para continuar.')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Nome completo'), {
      target: { value: 'Pedro Fiador Fictício' },
    })
    fireEvent.change(screen.getByLabelText('Estado civil'), { target: { value: 'casado' } })
    expect(screen.queryByText('Falta preencher este campo para continuar.')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Nome do cônjuge')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Profissão'), { target: { value: 'Comerciante' } })
    fireEvent.change(screen.getByLabelText('RG'), { target: { value: '7654321' } })
    fireEvent.change(screen.getByLabelText('CPF'), { target: { value: CPF_FIADOR } })

    const endereco = enderecoFicticio()
    fireEvent.change(screen.getByLabelText('CEP'), { target: { value: endereco.cep } })
    fireEvent.change(screen.getByLabelText('Rua'), { target: { value: endereco.logradouro } })
    fireEvent.change(screen.getByLabelText('Número'), { target: { value: endereco.numero } })
    fireEvent.change(screen.getByLabelText('Bairro'), { target: { value: endereco.bairro } })
    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: endereco.cidade } })
    fireEvent.change(screen.getByLabelText('UF'), { target: { value: endereco.uf } })

    fireEvent.change(screen.getByLabelText('Nome do cônjuge'), {
      target: { value: 'Ana Cônjuge Fictícia' },
    })
    fireEvent.change(screen.getByLabelText('CPF do cônjuge'), { target: { value: CPF_CONJUGE } })

    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(espiao).toHaveBeenCalledWith('contrato/conferir')
    const rascunho = obterSnapshot().rascunho
    expect(rascunho?.passoAtual).toBe(5)
    expect(rascunho?.dados.garantia?.tipo).toBe('fiador')
    if (rascunho?.dados.garantia?.tipo === 'fiador') {
      expect(rascunho.dados.garantia.fiador.nome).toBe('Pedro Fiador Fictício')
      expect(rascunho.dados.garantia.fiador.conjuge?.nome).toBe('Ana Cônjuge Fictícia')
    }
  })

  it('trocar o tipo depois de preencher dados pede confirmação antes de descartar', () => {
    gravar(storeNoPasso4())
    render(<Passo4Garantia />)

    fireEvent.click(radioDoCartao('Fiador'))
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    fireEvent.change(screen.getByLabelText('Nome completo'), {
      target: { value: 'Pedro Fiador Fictício' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    fireEvent.click(radioDoCartao('Caução'))
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(
      screen.getByText(
        'Trocar o tipo de garantia vai apagar os dados já preenchidos. Quer continuar?',
      ),
    ).toBeInTheDocument()

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Trocar' }))
    expect(screen.getByLabelText('Valor da caução')).toBeInTheDocument()
  })

  it('sem garantia (antecipado) mostra a confirmação do valor de 1 mês e avança', () => {
    gravar(storeNoPasso4())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo4Garantia />)
    fireEvent.click(radioDoCartao('Sem garantia, com aluguel adiantado'))
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(
      screen.getByText(
        'O inquilino paga R$ 900,00 (valor de um mês de aluguel) antes de se mudar.',
      ),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(espiao).toHaveBeenCalledWith('contrato/conferir')
    expect(obterSnapshot().rascunho?.dados.garantia).toEqual({ tipo: 'antecipado' })
  })
})

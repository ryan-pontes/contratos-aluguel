import { describe, expect, it } from 'vitest'
import {
  imovelFicticio,
  pessoaFicticia,
  CPF_INQUILINO,
} from '../../../armazenamento/fixtures.test-helpers'
import {
  resumoDatasValores,
  resumoGarantia,
  resumoImovel,
  resumoInquilino,
} from './resumoConferencia'

describe('resumoImovel', () => {
  it('endereço + identificação da unidade + aluguel (UX §6, literal)', () => {
    const imovel = {
      ...imovelFicticio(),
      endereco: { ...imovelFicticio().endereco, logradouro: 'Rua das Flores', numero: '100' },
    }
    expect(resumoImovel(imovel, 90000)).toBe(
      'Rua das Flores, 100, kitnet 03 — aluguel de R$ 900,00.',
    )
  })
})

describe('resumoInquilino', () => {
  it('nome + CPF formatado (UX §6, literal)', () => {
    const inquilino = pessoaFicticia(CPF_INQUILINO, { nome: 'João Lima' })
    expect(resumoInquilino(inquilino)).toBe(
      `João Lima, CPF ${inquilino.cpf.slice(0, 3)}.${inquilino.cpf.slice(3, 6)}.${inquilino.cpf.slice(6, 9)}-${inquilino.cpf.slice(9)}.`,
    )
  })
})

describe('resumoDatasValores', () => {
  it('data de início a término + vencimento (UX §6, literal)', () => {
    expect(resumoDatasValores({ ano: 2026, mes: 3, dia: 1 }, 12, 5)).toBe(
      'De 01/03/2026 a 28/02/2027, vencimento todo dia 5.',
    )
  })
})

describe('resumoGarantia', () => {
  it('caução com o valor por extenso (UX §6, literal)', () => {
    expect(resumoGarantia({ tipo: 'caucao', valorCentavos: 200000 }, 90000)).toBe(
      'Caução de R$ 2.000,00 (dois mil reais).',
    )
  })

  it('sem garantia', () => {
    expect(resumoGarantia({ tipo: 'nenhuma' }, 90000)).toBe('Sem garantia.')
  })

  it('aluguel adiantado', () => {
    expect(resumoGarantia({ tipo: 'antecipado' }, 90000)).toBe(
      'Aluguel adiantado de R$ 900,00 (novecentos reais) (um mês).',
    )
  })

  it('caução fora do domínio de valorPorExtenso (aluguel grande o bastante) não quebra — cai sem o extenso', () => {
    expect(resumoGarantia({ tipo: 'caucao', valorCentavos: 150_000_000 }, 50_000_000)).toBe(
      'Caução de R$ 1.500.000,00.',
    )
  })
})

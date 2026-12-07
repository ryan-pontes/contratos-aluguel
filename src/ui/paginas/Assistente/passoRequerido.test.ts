import { describe, expect, it } from 'vitest'
import {
  imovelFicticio,
  pessoaFicticia,
  CPF_INQUILINO,
} from '../../../armazenamento/fixtures.test-helpers'
import { primeiroPassoIncompleto } from './passoRequerido'

describe('primeiroPassoIncompleto', () => {
  it('sem nada, falta o passo 1', () => {
    expect(primeiroPassoIncompleto({})).toBe(1)
  })

  it('com imóvel mas sem inquilino, falta o passo 2', () => {
    expect(primeiroPassoIncompleto({ imovel: imovelFicticio() })).toBe(2)
  })

  it('com imóvel e inquilino mas sem dataInicio, falta o passo 3', () => {
    expect(
      primeiroPassoIncompleto({
        imovel: imovelFicticio(),
        inquilino: pessoaFicticia(CPF_INQUILINO),
      }),
    ).toBe(3)
  })

  it('com datas preenchidas mas sem garantia, falta o passo 4', () => {
    expect(
      primeiroPassoIncompleto({
        imovel: imovelFicticio(),
        inquilino: pessoaFicticia(CPF_INQUILINO),
        dataInicio: { ano: 2026, mes: 3, dia: 1 },
      }),
    ).toBe(4)
  })

  it('com tudo preenchido, não falta nada', () => {
    expect(
      primeiroPassoIncompleto({
        imovel: imovelFicticio(),
        inquilino: pessoaFicticia(CPF_INQUILINO),
        dataInicio: { ano: 2026, mes: 3, dia: 1 },
        garantia: { tipo: 'nenhuma' },
      }),
    ).toBe(null)
  })
})

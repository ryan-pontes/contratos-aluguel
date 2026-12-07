import { describe, expect, it } from 'vitest'
import {
  calcularParcelaPintura,
  datasValoresCamposDoRascunho,
  datasValoresValido,
  erroDoCampoDatasValores,
  patchDeDatasValores,
  todosOsErrosDatasValores,
  type DatasValoresCampos,
} from './datasValoresCampos'

function camposValidos(overrides: Partial<DatasValoresCampos> = {}): DatasValoresCampos {
  return {
    dataInicio: { ano: 2026, mes: 3, dia: 1 },
    aluguelCentavos: 90000,
    diaVencimento: '5',
    prazoMeses: '12',
    multaAtrasoPercentual: '10',
    jurosMesPercentual: '1',
    indiceReajuste: 'IGPM',
    temTaxaPintura: false,
    taxaPinturaTotalCentavos: 0,
    taxaPinturaParcelas: '',
    ...overrides,
  }
}

describe('datasValoresCamposDoRascunho', () => {
  it('converte os campos do rascunho, incluindo o número de parcelas derivado da taxa de pintura', () => {
    const campos = datasValoresCamposDoRascunho({
      dataInicio: { ano: 2026, mes: 3, dia: 1 },
      aluguelCentavos: 90000,
      diaVencimento: 5,
      prazoMeses: 12,
      multaAtrasoPercentual: 10,
      jurosMesPercentual: 1,
      indiceReajuste: 'IGPM',
      taxaPintura: { totalCentavos: 120000, parcelaCentavos: 40000 },
    })
    expect(campos.temTaxaPintura).toBe(true)
    expect(campos.taxaPinturaTotalCentavos).toBe(120000)
    expect(campos.taxaPinturaParcelas).toBe('3')
  })

  it('sem nada no rascunho, devolve campos vazios', () => {
    const campos = datasValoresCamposDoRascunho({})
    expect(campos.dataInicio).toBe(null)
    expect(campos.temTaxaPintura).toBe(false)
  })
})

describe('erroDoCampoDatasValores', () => {
  it('dia de vencimento fora de 1-31 usa a mensagem do esquema', () => {
    const campos = camposValidos({ diaVencimento: '40' })
    expect(erroDoCampoDatasValores(campos, 'diaVencimento')).toBe(
      'O dia do vencimento vai de 1 a 31.',
    )
  })

  it('data de início vazia é obrigatória', () => {
    const campos = camposValidos({ dataInicio: null })
    expect(erroDoCampoDatasValores(campos, 'dataInicio')).toBe(
      'Falta preencher este campo para continuar.',
    )
  })

  it('data de início inexistente usa a mensagem do esquema', () => {
    const campos = camposValidos({ dataInicio: { ano: 2026, mes: 2, dia: 30 } })
    expect(erroDoCampoDatasValores(campos, 'dataInicio')).toBe(
      'Essa data não existe. Confira o dia, o mês e o ano.',
    )
  })

  it('aluguel zerado é obrigatório', () => {
    const campos = camposValidos({ aluguelCentavos: 0 })
    expect(erroDoCampoDatasValores(campos, 'aluguelCentavos')).toBe(
      'Falta preencher este campo para continuar.',
    )
  })

  it('com taxa de pintura, total e parcelas ficam obrigatórios', () => {
    const campos = camposValidos({ temTaxaPintura: true })
    expect(erroDoCampoDatasValores(campos, 'taxaPinturaTotalCentavos')).toBe(
      'Falta preencher este campo para continuar.',
    )
    expect(erroDoCampoDatasValores(campos, 'taxaPinturaParcelas')).toBe(
      'Falta preencher este campo para continuar.',
    )
  })

  it('sem taxa de pintura, total e parcelas nunca são obrigatórios', () => {
    const campos = camposValidos({ temTaxaPintura: false })
    expect(erroDoCampoDatasValores(campos, 'taxaPinturaTotalCentavos')).toBe(null)
    expect(erroDoCampoDatasValores(campos, 'taxaPinturaParcelas')).toBe(null)
  })

  it('campos válidos não geram nenhum erro', () => {
    expect(todosOsErrosDatasValores(camposValidos())).toEqual({})
    expect(datasValoresValido(camposValidos())).toBe(true)
  })
})

describe('calcularParcelaPintura', () => {
  it('divide o total pelas parcelas, arredondando', () => {
    expect(calcularParcelaPintura(120000, 3)).toBe(40000)
    expect(calcularParcelaPintura(100000, 3)).toBe(33333)
  })

  it('zero parcelas devolve zero (evita dividir por zero)', () => {
    expect(calcularParcelaPintura(120000, 0)).toBe(0)
  })
})

describe('patchDeDatasValores', () => {
  it('monta o patch completo, incluindo a taxa de pintura calculada', () => {
    const patch = patchDeDatasValores(
      camposValidos({
        temTaxaPintura: true,
        taxaPinturaTotalCentavos: 120000,
        taxaPinturaParcelas: '3',
      }),
    )
    expect(patch.taxaPintura).toEqual({ totalCentavos: 120000, parcelaCentavos: 40000 })
    expect(patch.dataInicio).toEqual({ ano: 2026, mes: 3, dia: 1 })
    expect(patch.prazoMeses).toBe(12)
  })

  it('sem taxa de pintura, o patch não inclui o campo', () => {
    const patch = patchDeDatasValores(camposValidos())
    expect(patch.taxaPintura).toBeUndefined()
  })
})

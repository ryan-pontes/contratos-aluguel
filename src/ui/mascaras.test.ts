import { describe, expect, it } from 'vitest'
import {
  aplicarMascaraCEP,
  aplicarMascaraCPF,
  aplicarMascaraData,
  aplicarMascaraTelefone,
  analisarColagemMoeda,
  dataCivilParaDigitos,
  dataDigitosParaCivil,
  digitosParaCentavos,
  formatarCentavos,
  somenteDigitos,
} from './mascaras'

describe('somenteDigitos', () => {
  it('remove tudo que não é número', () => {
    expect(somenteDigitos('123.456.789-09')).toBe('12345678909')
  })
})

describe('aplicarMascaraCPF', () => {
  it('formata progressivamente enquanto digita', () => {
    expect(aplicarMascaraCPF('1')).toBe('1')
    expect(aplicarMascaraCPF('123')).toBe('123')
    expect(aplicarMascaraCPF('1234')).toBe('123.4')
    expect(aplicarMascaraCPF('123456789')).toBe('123.456.789')
    expect(aplicarMascaraCPF('12345678909')).toBe('123.456.789-09')
  })

  it('ignora dígito além do 11º', () => {
    expect(aplicarMascaraCPF('123456789091234')).toBe('123.456.789-09')
  })

  it('aceita texto já mascarado (reaplica sobre os próprios dígitos)', () => {
    expect(aplicarMascaraCPF('123.456.789-09')).toBe('123.456.789-09')
  })
})

describe('aplicarMascaraCEP', () => {
  it('formata progressivamente', () => {
    expect(aplicarMascaraCEP('880')).toBe('880')
    expect(aplicarMascaraCEP('88000000')).toBe('88000-000')
  })
})

describe('aplicarMascaraTelefone', () => {
  it('celular (9 dígitos locais, começa com 9)', () => {
    expect(aplicarMascaraTelefone('11987654321')).toBe('(11) 98765-4321')
  })

  it('fixo (8 dígitos locais, não começa com 9)', () => {
    expect(aplicarMascaraTelefone('1133334444')).toBe('(11) 3333-4444')
  })

  it('progressivo com poucos dígitos', () => {
    expect(aplicarMascaraTelefone('1')).toBe('(1')
    expect(aplicarMascaraTelefone('11')).toBe('(11')
    expect(aplicarMascaraTelefone('119')).toBe('(11) 9')
  })
})

describe('aplicarMascaraData', () => {
  it('formata progressivamente dd/mm/aaaa', () => {
    expect(aplicarMascaraData('1')).toBe('1')
    expect(aplicarMascaraData('15')).toBe('15')
    expect(aplicarMascaraData('1512')).toBe('15/12')
    expect(aplicarMascaraData('15122025')).toBe('15/12/2025')
  })
})

describe('dataDigitosParaCivil / dataCivilParaDigitos', () => {
  it('converte 8 dígitos completos em DataCivil', () => {
    expect(dataDigitosParaCivil('15122025')).toEqual({ dia: 15, mes: 12, ano: 2025 })
  })

  it('devolve null enquanto a data está incompleta', () => {
    expect(dataDigitosParaCivil('1512')).toBeNull()
  })

  it('é a inversa de dataCivilParaDigitos', () => {
    const digitos = dataCivilParaDigitos({ dia: 1, mes: 3, ano: 2026 })
    expect(digitos).toBe('01032026')
    expect(dataDigitosParaCivil(digitos)).toEqual({ dia: 1, mes: 3, ano: 2026 })
  })
})

describe('formatarCentavos', () => {
  it('agrupa milhares e sempre mostra 2 casas decimais', () => {
    expect(formatarCentavos(0)).toBe('0,00')
    expect(formatarCentavos(175000)).toBe('1.750,00')
    expect(formatarCentavos(17500000)).toBe('175.000,00')
    expect(formatarCentavos(5)).toBe('0,05')
  })

  it('nunca devolve negativo', () => {
    expect(formatarCentavos(-100)).toBe('0,00')
  })
})

describe('digitosParaCentavos — estilo caixa (dígito entra pela direita)', () => {
  it('cada tecla empurra o valor anterior uma casa para a esquerda', () => {
    // Simula a sequência de telas que o usuário vê digitando "175000" tecla a tecla.
    const sequenciaDigitada = ['1', '17', '175', '1750', '17500', '175000']
    const centavosEsperados = [1, 17, 175, 1750, 17500, 175000]
    sequenciaDigitada.forEach((digitado, indice) => {
      expect(digitosParaCentavos(digitado)).toBe(centavosEsperados[indice])
    })
  })

  it('lê o texto já formatado (com pontuação) do próprio campo controlado', () => {
    expect(digitosParaCentavos('1.750,00')).toBe(175000)
  })

  it('texto vazio é zero', () => {
    expect(digitosParaCentavos('')).toBe(0)
  })
})

describe('analisarColagemMoeda', () => {
  it('"1750" colado equivale a mil setecentos e cinquenta reais', () => {
    expect(analisarColagemMoeda('1750')).toBe(175000)
  })

  it('"1.750,00" colado dá o mesmo valor que "1750"', () => {
    expect(analisarColagemMoeda('1.750,00')).toBe(175000)
  })

  it('formato americano "1,750.00" é lido como mil setecentos e cinquenta, não R$ 1,75', () => {
    expect(analisarColagemMoeda('1,750.00')).toBe(175000)
    expect(analisarColagemMoeda('$1,250,000.5')).toBe(125000050)
  })

  it('vírgula com três dígitos sem ponto continua sendo decimal brasileiro truncado', () => {
    expect(analisarColagemMoeda('1,750')).toBe(175)
  })

  it('"900,00" (exemplo de UX.md §11) dá 900 reais', () => {
    expect(analisarColagemMoeda('900,00')).toBe(90000)
  })

  it('centavos com um dígito só é completado com zero à direita', () => {
    expect(analisarColagemMoeda('1.750,5')).toBe(175050)
  })

  it('texto sem nenhum dígito devolve null', () => {
    expect(analisarColagemMoeda('abc')).toBeNull()
    expect(analisarColagemMoeda('')).toBeNull()
  })
})

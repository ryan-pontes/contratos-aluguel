import { describe, expect, it } from 'vitest'
import {
  imovelFicticio,
  meusDadosFicticio,
  padroesFicticio,
} from '../../../armazenamento/fixtures.test-helpers'
import { construirPatchImovel } from './patchImovel'

describe('construirPatchImovel', () => {
  it('copia o imóvel, o aluguel de referência e os padrões do casal', () => {
    const imovel = imovelFicticio()
    const padroes = padroesFicticio()
    const patch = construirPatchImovel(imovel, padroes, meusDadosFicticio())

    expect(patch.imovel).toEqual(imovel)
    expect(patch.aluguelCentavos).toBe(imovel.aluguelReferenciaCentavos)
    expect(patch.prazoMeses).toBe(padroes.prazoMeses)
    expect(patch.diaVencimento).toBe(padroes.diaVencimento)
    expect(patch.multaAtrasoPercentual).toBe(padroes.multaAtrasoPercentual)
    expect(patch.jurosMesPercentual).toBe(padroes.jurosMesPercentual)
    expect(patch.indiceReajuste).toBe(padroes.indiceReajuste)
    expect(patch.regrasEfetivas).toEqual({
      animais: padroes.animais,
      veiculoVisitante: padroes.veiculoVisitante,
      limiteMoradores: undefined,
      foro: padroes.foro,
    })
    expect(patch.cidadeAssinatura).toBe(meusDadosFicticio().cidadeAssinatura)
    // Contrato novo não traz data de assinatura: ela é escrita à mão ou vem do gov.br.
    expect(patch).not.toHaveProperty('dataAssinatura')
  })

  it('sem Padroes, usa o padrão de fábrica e o foro da cidade do imóvel', () => {
    const imovel = imovelFicticio()
    const patch = construirPatchImovel(imovel, null, meusDadosFicticio())

    expect(patch.prazoMeses).toBe(12)
    expect(patch.diaVencimento).toBe(5)
    expect(patch.indiceReajuste).toBe('IGPM')
    expect(patch.regrasEfetivas?.animais).toBe('nao-mencionar')
    expect(patch.regrasEfetivas?.veiculoVisitante).toBe('nao-mencionar')
    expect(patch.regrasEfetivas?.foro).toEqual({
      cidade: imovel.endereco.cidade,
      uf: imovel.endereco.uf,
    })
  })

  it('sem MeusDados, cidade de assinatura cai na cidade do imóvel', () => {
    const imovel = imovelFicticio()
    const patch = construirPatchImovel(imovel, padroesFicticio(), null)
    expect(patch.cidadeAssinatura).toBe(imovel.endereco.cidade)
  })
})

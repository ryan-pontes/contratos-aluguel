import { beforeEach, describe, expect, it } from 'vitest'
import { gravar, obterSnapshot, reiniciarCacheParaTestes } from '../../../armazenamento/store'
import { storeComDadosFicticio } from '../../../armazenamento/fixtures.test-helpers'
import { avancarPasso, mesclarDadosRascunho, rascunhoOuNovo } from './rascunhoAssistente'

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
})

describe('rascunhoOuNovo', () => {
  it('sem rascunho, devolve um rascunho novo no passo 1', () => {
    expect(rascunhoOuNovo(storeComDadosFicticio())).toEqual({ passoAtual: 1, dados: {} })
  })

  it('com rascunho, devolve o existente', () => {
    const store = { ...storeComDadosFicticio(), rascunho: { passoAtual: 3, dados: {} } }
    expect(rascunhoOuNovo(store)).toEqual({ passoAtual: 3, dados: {} })
  })
})

describe('mesclarDadosRascunho', () => {
  it('mescla o patch sem mudar passoAtual', () => {
    const store = {
      ...storeComDadosFicticio(),
      rascunho: { passoAtual: 2, dados: { prazoMeses: 12 } },
    }
    gravar(store)
    mesclarDadosRascunho(store, { diaVencimento: 10 })
    expect(obterSnapshot().rascunho).toEqual({
      passoAtual: 2,
      dados: { prazoMeses: 12, diaVencimento: 10, testemunhas: [] },
    })
  })
})

describe('avancarPasso', () => {
  it('mescla o patch e grava o novo passoAtual', () => {
    const store = {
      ...storeComDadosFicticio(),
      rascunho: { passoAtual: 1, dados: { prazoMeses: 12 } },
    }
    gravar(store)
    avancarPasso(store, 2, { diaVencimento: 10 })
    expect(obterSnapshot().rascunho).toEqual({
      passoAtual: 2,
      dados: { prazoMeses: 12, diaVencimento: 10, testemunhas: [] },
    })
  })
})

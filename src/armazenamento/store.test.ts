import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import {
  CHAVE_BRUTO_CORROMPIDO,
  CHAVE_STORE,
  GravacaoIndisponivel,
  GravacaoInvalida,
  assinar,
  gravar,
  obterSituacao,
  obterSnapshot,
  reiniciarCacheParaTestes,
} from './store'
import { SCHEMA_VERSION_ATUAL, storeSchema, storeVazio } from './esquema'
import {
  storeComDadosFicticio,
  storeComRascunhoFicticio,
  storeV1Ficticio,
} from './fixtures.test-helpers'

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
})

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  reiniciarCacheParaTestes()
})

describe('obterSnapshot / obterSituacao — carregamento inicial', () => {
  it('sem nada salvo, devolve o Store vazio e situação ok', () => {
    expect(obterSnapshot()).toEqual(storeVazio())
    expect(obterSituacao()).toEqual({ tipo: 'ok' })
  })

  it('devolve a mesma referência em chamadas repetidas sem gravar (estável para useSyncExternalStore)', () => {
    expect(obterSnapshot()).toBe(obterSnapshot())
  })
})

describe('gravar — valida com Zod antes de qualquer localStorage.setItem', () => {
  it('grava um Store válido e localStorage.setItem é chamado', () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')
    const store = storeComDadosFicticio()
    const resultado = gravar(store)
    expect(resultado).toEqual({ ok: true })
    expect(setItemSpy).toHaveBeenCalledWith(CHAVE_STORE, expect.any(String))
    expect(obterSnapshot()).toEqual(store)
  })

  it('rejeita Store inválido e NUNCA chama localStorage.setItem', () => {
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem')
    const storeInvalido = { ...storeVazio(), schemaVersion: 999 }
    // @ts-expect-error -- propositalmente inválido para testar o bloqueio do Zod
    const resultado = gravar(storeInvalido)
    expect(resultado).toBeInstanceOf(GravacaoInvalida)
    expect(setItemSpy).not.toHaveBeenCalled()
  })

  it('devolve GravacaoIndisponivel quando localStorage.setItem lança (cota/aba anônima)', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError')
    })
    const resultado = gravar(storeComDadosFicticio())
    expect(resultado).toBeInstanceOf(GravacaoIndisponivel)
  })
})

describe('assinar — notifica mudanças', () => {
  it('chama o ouvinte depois de uma gravação bem-sucedida', () => {
    const ouvinte = vi.fn()
    assinar(ouvinte)
    gravar(storeComDadosFicticio())
    expect(ouvinte).toHaveBeenCalledTimes(1)
  })

  it('não chama o ouvinte depois de cancelar a assinatura', () => {
    const ouvinte = vi.fn()
    const cancelar = assinar(ouvinte)
    cancelar()
    gravar(storeComDadosFicticio())
    expect(ouvinte).not.toHaveBeenCalled()
  })

  it('não notifica quando a gravação falha (Store inválido)', () => {
    const ouvinte = vi.fn()
    assinar(ouvinte)
    // @ts-expect-error -- propositalmente inválido
    gravar({ ...storeVazio(), schemaVersion: 999 })
    expect(ouvinte).not.toHaveBeenCalled()
  })
})

describe('situação: armazenamento indisponível (aba anônima/cota)', () => {
  it('detecta localStorage inacessível e devolve Store vazio sem lançar', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('SecurityError')
    })
    expect(() => obterSnapshot()).not.toThrow()
    expect(obterSnapshot()).toEqual(storeVazio())
    expect(obterSituacao()).toEqual({ tipo: 'indisponivel' })
  })
})

describe('situação: dado salvo corrompido', () => {
  it('JSON malformado: preserva o bruto em chave separada e reporta "corrompido", sem apagar', () => {
    localStorage.setItem(CHAVE_STORE, '{ isso não é json')
    expect(obterSituacao().tipo).toBe('corrompido')
    expect(obterSnapshot()).toEqual(storeVazio())
    expect(localStorage.getItem(CHAVE_BRUTO_CORROMPIDO)).toBe('{ isso não é json')
    // o bruto corrompido continua na chave original também — nada foi apagado.
    expect(localStorage.getItem(CHAVE_STORE)).toBe('{ isso não é json')
  })

  it('JSON válido mas que não passa no esquema: reporta "corrompido" e preserva o bruto', () => {
    const bruto = JSON.stringify({ schemaVersion: 1, imoveis: 'não deveria ser string' })
    localStorage.setItem(CHAVE_STORE, bruto)
    expect(obterSituacao().tipo).toBe('corrompido')
    expect(localStorage.getItem(CHAVE_BRUTO_CORROMPIDO)).toBe(bruto)
  })
})

describe('situação: dado salvo pela v1', () => {
  it('migra na leitura (IPTU em toda cópia do imóvel) sem reescrever o que está salvo', () => {
    const bruto = JSON.stringify(storeV1Ficticio())
    localStorage.setItem(CHAVE_STORE, bruto)
    expect(obterSituacao()).toEqual({ tipo: 'ok' })
    const store = obterSnapshot()
    expect(store.schemaVersion).toBe(2)
    expect(store.imoveis[0].impostoTerritorial).toBe('IPTU')
    expect(store.contratos[0].dados.imovel.impostoTerritorial).toBe('IPTU')
    expect(store.rascunho?.dados.imovel?.impostoTerritorial).toBe('IPTU')
    expect(store).toEqual(storeSchema.parse(storeComRascunhoFicticio()))
    expect(localStorage.getItem(CHAVE_STORE)).toBe(bruto)
  })

  it('a próxima gravação salva no formato da v2', () => {
    localStorage.setItem(CHAVE_STORE, JSON.stringify(storeV1Ficticio()))
    expect(gravar(obterSnapshot())).toEqual({ ok: true })
    const salvo = JSON.parse(localStorage.getItem(CHAVE_STORE) ?? 'null')
    expect(salvo.schemaVersion).toBe(2)
    expect(salvo.imoveis[0].impostoTerritorial).toBe('IPTU')
  })
})

describe('situação: versão mais nova que a do app', () => {
  it('aborta sem tocar nos dados — não grava em CHAVE_BRUTO_CORROMPIDO nem altera CHAVE_STORE', () => {
    const bruto = JSON.stringify({
      schemaVersion: SCHEMA_VERSION_ATUAL + 1,
      algumCampoFuturo: true,
    })
    localStorage.setItem(CHAVE_STORE, bruto)
    const situacao = obterSituacao()
    expect(situacao).toEqual({ tipo: 'versao-futura', versaoArquivo: SCHEMA_VERSION_ATUAL + 1 })
    expect(localStorage.getItem(CHAVE_STORE)).toBe(bruto)
    expect(localStorage.getItem(CHAVE_BRUTO_CORROMPIDO)).toBeNull()
  })
})

describe('gravação feita em outra aba', () => {
  function avisarOutraAba(chave: string | null): void {
    window.dispatchEvent(new StorageEvent('storage', { key: chave }))
  }

  it('relê o Store e avisa os assinantes, para a aba antiga não gravar por cima', () => {
    expect(obterSnapshot()).toEqual(storeVazio())
    const ouvinte = vi.fn()
    const cancelar = assinar(ouvinte)

    // A outra aba grava direto no localStorage; esta aba só fica sabendo pelo evento.
    const daOutraAba = storeComDadosFicticio()
    localStorage.setItem(CHAVE_STORE, JSON.stringify(daOutraAba))
    expect(obterSnapshot()).toEqual(storeVazio())

    avisarOutraAba(CHAVE_STORE)

    expect(ouvinte).toHaveBeenCalledTimes(1)
    expect(obterSnapshot().imoveis).toHaveLength(daOutraAba.imoveis.length)
    expect(obterSnapshot().meusDados).not.toBeNull()
    cancelar()
  })

  it('ignora mudança em outra chave do localStorage', () => {
    obterSnapshot()
    const ouvinte = vi.fn()
    const cancelar = assinar(ouvinte)
    avisarOutraAba('outra-chave-qualquer')
    expect(ouvinte).not.toHaveBeenCalled()
    cancelar()
  })

  it('trata `localStorage.clear()` da outra aba (chave nula) como mudança', () => {
    gravar(storeComDadosFicticio())
    localStorage.clear()
    avisarOutraAba(null)
    expect(obterSnapshot()).toEqual(storeVazio())
  })
})

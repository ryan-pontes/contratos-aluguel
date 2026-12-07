import { beforeEach, describe, expect, it } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { NOMES_ROTA, navegarPara, obterRotaAtual, useRota } from './navegacao'

beforeEach(() => {
  history.replaceState(null, '', '#')
})

describe('obterRotaAtual', () => {
  it('devolve null para hash vazio (sem navegação explícita ainda)', () => {
    expect(obterRotaAtual()).toBeNull()
  })

  it('lê uma rota válida do hash', () => {
    history.replaceState(null, '', '#/meus-dados')
    expect(obterRotaAtual()).toBe('meus-dados')
  })

  it('lê rota com segmento composto (passo do assistente)', () => {
    history.replaceState(null, '', '#/contrato/garantia')
    expect(obterRotaAtual()).toBe('contrato/garantia')
  })

  it('hash desconhecido cai na Home', () => {
    history.replaceState(null, '', '#/pagina-que-nao-existe')
    expect(obterRotaAtual()).toBe('home')
  })

  it('nunca aceita dado digitado ou id como nome de rota válido', () => {
    history.replaceState(null, '', '#/123.456.789-09')
    expect(obterRotaAtual()).toBe('home')
  })
})

describe('registro de rotas', () => {
  it('cobre as 13 rotas nomeadas (10 telas de UX.md §1 + histórico + cópia de segurança + revisão)', () => {
    expect(NOMES_ROTA).toHaveLength(13)
    expect(NOMES_ROTA).toContain('antes-de-comecar')
    expect(NOMES_ROTA).toContain('home')
    expect(NOMES_ROTA).toContain('revisao')
  })
})

describe('navegarPara', () => {
  it('muda o hash e é reativo via useRota', () => {
    const { result } = renderHook(() => useRota())
    expect(result.current).toBeNull()

    act(() => navegarPara('imoveis'))
    expect(result.current).toBe('imoveis')
    expect(location.hash).toBe('#/imoveis')
  })

  it('cria entrada no histórico por padrão (Voltar do navegador troca de tela)', async () => {
    const { result } = renderHook(() => useRota())
    act(() => navegarPara('home'))
    act(() => navegarPara('meus-dados'))
    expect(result.current).toBe('meus-dados')

    // `history.back()` é assíncrono tanto no jsdom quanto no HTML Living Standard (despachado
    // como task) — por isso espera (`waitFor`) em vez de assumir um número fixo de ticks.
    act(() => history.back())
    await waitFor(() => expect(result.current).toBe('home'))
  })

  it('substituir:true não cria entrada no histórico', () => {
    const tamanhoAntes = history.length
    act(() => navegarPara('antes-de-comecar', { substituir: true }))
    expect(history.length).toBe(tamanhoAntes)
    expect(location.hash).toBe('#/antes-de-comecar')
  })
})

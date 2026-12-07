import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import App from './App'
import { gravar, reiniciarCacheParaTestes } from './armazenamento/store'
import { storeComDadosFicticio } from './armazenamento/fixtures.test-helpers'

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
  history.replaceState(null, '', '#')
})

describe('App', () => {
  it('sem meusDados, abre em "Antes de começar" (RF-01)', () => {
    render(<App />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Bem-vindo ao Contratos de Aluguel' }),
    ).toBeInTheDocument()
    expect(location.hash).toBe('#/antes-de-comecar')
  })

  it('com meusDados salvo, abre direto na Home (RF-01)', () => {
    gravar(storeComDadosFicticio())
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument()
    expect(location.hash).toBe('#/home')
  })

  it('com meusDados salvo, o endereço antigo das boas-vindas leva ao Início', () => {
    gravar(storeComDadosFicticio())
    history.replaceState(null, '', '#/antes-de-comecar')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument()
    expect(location.hash).toBe('#/home')
  })

  it('hash explícito é respeitado mesmo sem meusDados', () => {
    history.replaceState(null, '', '#/revisao')
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Modo revisão' })).toBeInTheDocument()
  })

  it('hash desconhecido cai na Home', () => {
    gravar(storeComDadosFicticio())
    history.replaceState(null, '', '#/pagina-que-nao-existe')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument()
  })

  it('rotas ainda não implementadas caem na tela simples (título + Voltar para o início)', () => {
    gravar(storeComDadosFicticio())
    history.replaceState(null, '', '#/historico')
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Contratos feitos' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Voltar para o início' })).toBeInTheDocument()
  })
})

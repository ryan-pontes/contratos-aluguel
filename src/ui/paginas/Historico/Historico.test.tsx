import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Historico from './Historico'
import { gravar, obterSnapshot, reiniciarCacheParaTestes } from '../../../armazenamento/store'
import {
  contratoDadosFicticio,
  imovelFicticio,
  meusDadosFicticio,
  storeComDadosFicticio,
} from '../../../armazenamento/fixtures.test-helpers'
import * as navegacao from '../../navegacao'
import * as impressao from '../../../plataforma/impressao'
import { nomeDoArquivoDoContrato } from '../../../plataforma/impressao'
import type { ContratoGerado, Store } from '../../../armazenamento/esquema'

function storeComContrato(dados: Parameters<typeof contratoDadosFicticio>[0] = {}): Store {
  const contrato: ContratoGerado = {
    id: 'contrato-1',
    geradoEm: '2026-03-01T12:00:00.000Z',
    templateVersion: 1,
    dados: contratoDadosFicticio(dados),
  }
  return { ...storeComDadosFicticio(), rascunho: null, contratos: [contrato] }
}

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
  history.replaceState(null, '', '#')
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Historico', () => {
  it('sem contratos, mostra o estado vazio', () => {
    gravar({ ...storeComDadosFicticio(), contratos: [], rascunho: null })
    render(<Historico />)
    expect(screen.getByText('Nenhum contrato gerado ainda')).toBeInTheDocument()
  })

  it('com 1 contrato, mostra o item na lista', () => {
    gravar(storeComContrato())
    render(<Historico />)
    expect(screen.getByText('João de Souza Fictício')).toBeInTheDocument()
  })

  it('"Ver" mostra a prévia do contrato a partir do snapshot, mesmo se "Meus dados"/imóvel mudaram depois', () => {
    const store = storeComContrato()
    gravar(store)
    // Muda "Meus dados" e o imóvel ATUAIS depois de gerado — a prévia não pode refletir isso.
    gravar({
      ...obterSnapshot(),
      meusDados: { ...meusDadosFicticio(), cidadeAssinatura: 'Outra Cidade Depois' },
      imoveis: [{ ...imovelFicticio(), apelido: 'Mudou depois' }],
    })

    render(<Historico />)
    fireEvent.click(screen.getByRole('button', { name: /^Ver contrato de/ }))

    expect(
      screen.getByRole('heading', { level: 1, name: 'Contrato de João de Souza Fictício' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Contrato de Locação Residencial')).toBeInTheDocument()
    expect(screen.queryByText(/Outra Cidade Depois/)).not.toBeInTheDocument()
    expect(screen.queryByText(/Mudou depois/)).not.toBeInTheDocument()
  })

  it('"Ver" imprime só o contrato: cabeçalho, título da tela, "Voltar à lista" e rodapé ficam fora do papel', () => {
    gravar(storeComContrato())
    const { container } = render(<Historico />)
    fireEvent.click(screen.getByRole('button', { name: /^Ver contrato de/ }))

    const foraDoPapel = (elemento: Element) => elemento.closest('.print\\:hidden') !== null
    expect(foraDoPapel(container.querySelector('header')!)).toBe(true)
    expect(foraDoPapel(container.querySelector('footer')!)).toBe(true)
    expect(foraDoPapel(screen.getByRole('heading', { level: 1 }))).toBe(true)
    expect(foraDoPapel(screen.getByRole('button', { name: 'Voltar à lista' }))).toBe(true)
    expect(foraDoPapel(screen.getByRole('button', { name: 'Abrir impressão' }))).toBe(true)
    expect(foraDoPapel(screen.getByText('Contrato de Locação Residencial'))).toBe(false)
  })

  it('"Abrir impressão" na prévia abre o diálogo com o nome "Contrato - <inquilino> - <data>"', () => {
    const espiao = vi.spyOn(impressao, 'abrirImpressao').mockResolvedValue(undefined)
    gravar(storeComContrato())
    render(<Historico />)
    fireEvent.click(screen.getByRole('button', { name: /^Ver contrato de/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    // Data da geração (snapshot), não a de hoje: é o dia em que o contrato saiu.
    expect(espiao).toHaveBeenCalledWith(
      nomeDoArquivoDoContrato('João de Souza Fictício', new Date('2026-03-01T12:00:00.000Z')),
    )
  })

  it('"Voltar à lista" sai da prévia e volta para a lista', () => {
    gravar(storeComContrato())
    render(<Historico />)
    fireEvent.click(screen.getByRole('button', { name: /^Ver contrato de/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Voltar à lista' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Contratos feitos' })).toBeInTheDocument()
  })

  it('"Renovar" sem rascunho em andamento: inicia o rascunho no passo 3 e navega direto', () => {
    gravar(storeComContrato())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Historico />)
    fireEvent.click(screen.getByRole('button', { name: /^Renovar contrato de/ }))

    expect(espiao).toHaveBeenCalledWith('contrato/datas-valores')
    const rascunho = obterSnapshot().rascunho
    expect(rascunho?.passoAtual).toBe(3)
    expect(rascunho?.dados.inquilino?.nome).toBe('João de Souza Fictício')
    expect(rascunho?.dados.garantia).toEqual({ tipo: 'caucao', valorCentavos: 180000 })
    expect(obterSnapshot().contratos).toHaveLength(1) // o contrato antigo não muda.
  })

  it('"Duplicar" sem rascunho em andamento: inicia o rascunho no passo 1, tudo copiado e editável', () => {
    gravar(storeComContrato())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Historico />)
    fireEvent.click(screen.getByRole('button', { name: /^Duplicar contrato de/ }))

    expect(espiao).toHaveBeenCalledWith('contrato/imovel')
    const rascunho = obterSnapshot().rascunho
    expect(rascunho?.passoAtual).toBe(1)
    expect(rascunho?.dados.imovel?.apelido).toBe('Kitnet 3')
    expect(obterSnapshot().contratos).toHaveLength(1)
  })

  it('com um rascunho já em andamento, "Renovar" pede confirmação antes de substituí-lo', () => {
    const store = storeComContrato()
    gravar({
      ...store,
      rascunho: {
        passoAtual: 2,
        dados: {
          inquilino: { ...contratoDadosFicticio().inquilino, nome: 'Rascunho Antigo Fictício' },
        },
      },
    })
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Historico />)
    fireEvent.click(screen.getByRole('button', { name: /^Renovar contrato de/ }))

    expect(espiao).not.toHaveBeenCalledWith('contrato/datas-valores')
    expect(
      screen.getByText(
        "Começar um novo contrato vai apagar o que você preencheu em 'Contrato de Rascunho Antigo Fictício'. Quer mesmo começar de novo?",
      ),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Renovar' }))
    expect(espiao).toHaveBeenCalledWith('contrato/datas-valores')
    expect(obterSnapshot().rascunho?.passoAtual).toBe(3)
  })

  it('"Cancelar" na confirmação não altera o rascunho em andamento', () => {
    const store = storeComContrato()
    gravar({
      ...store,
      rascunho: { passoAtual: 2, dados: {} },
    })
    render(<Historico />)
    fireEvent.click(screen.getByRole('button', { name: /^Duplicar contrato de/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(obterSnapshot().rascunho?.passoAtual).toBe(2)
  })
})

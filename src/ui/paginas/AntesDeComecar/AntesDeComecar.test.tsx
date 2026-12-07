import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import AntesDeComecar from './AntesDeComecar'
import { exportar } from '../../../armazenamento/backup'
import { CHAVE_STORE, obterSnapshot, reiniciarCacheParaTestes } from '../../../armazenamento/store'
import { storeVazio } from '../../../armazenamento/esquema'
import * as navegacao from '../../navegacao'

function arquivoDeTexto(texto: string, nome = 'config.json'): File {
  return new File([texto], nome, { type: 'application/json' })
}

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
  history.replaceState(null, '', '#')
})

describe('AntesDeComecar', () => {
  it('mostra o título, a ajuda e o aviso de "já usou este site antes" (textos literais de UX.md §11/§10)', () => {
    render(<AntesDeComecar />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Bem-vindo ao Contratos de Aluguel' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Se alguém já preparou seus dados em um arquivo, traga essa cópia. Senão, preenchemos agora, com calma.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Já usou este site antes? Se o navegador apagou seus dados, traga sua cópia de segurança.',
      ),
    ).toBeInTheDocument()
  })

  it('não mostra "Voltar para o início" (é a primeira tela)', () => {
    render(<AntesDeComecar />)
    expect(screen.queryByRole('button', { name: 'Voltar para o início' })).not.toBeInTheDocument()
  })

  it('"Preencher agora" navega para meus-dados', () => {
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<AntesDeComecar />)
    fireEvent.click(screen.getByRole('button', { name: 'Preencher agora' }))
    expect(espiao).toHaveBeenCalledWith('meus-dados')
  })

  it('importar um arquivo válido grava o Store e navega para Home', async () => {
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    const storeImportado = { ...storeVazio(), rascunho: null }
    const arquivo = arquivoDeTexto(JSON.stringify(exportar(storeImportado)))

    render(<AntesDeComecar />)
    const input = screen.getByLabelText('Arquivo de cópia de configuração')
    fireEvent.change(input, { target: { files: [arquivo] } })

    await waitFor(() => expect(espiao).toHaveBeenCalledWith('home'))
    expect(obterSnapshot()).toEqual(storeImportado)
  })

  it('arquivo inválido mostra o aviso literal de UX.md §10, sem navegar', async () => {
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    const arquivo = arquivoDeTexto('isto não é um JSON de configuração')

    render(<AntesDeComecar />)
    const input = screen.getByLabelText('Arquivo de cópia de configuração')
    fireEvent.change(input, { target: { files: [arquivo] } })

    await waitFor(() =>
      expect(
        screen.getByText(
          'Esse arquivo não parece ser uma cópia deste site. Confira se escolheu o arquivo certo (termina em .json) e tente de novo.',
        ),
      ).toBeInTheDocument(),
    )
    expect(espiao).not.toHaveBeenCalledWith('home')
  })

  it('dados corrompidos no armazenamento mostram o aviso correspondente', () => {
    localStorage.setItem(CHAVE_STORE, '{ json quebrado')
    reiniciarCacheParaTestes()

    render(<AntesDeComecar />)
    expect(screen.getByText('Não conseguimos ler os dados salvos aqui')).toBeInTheDocument()
  })
})

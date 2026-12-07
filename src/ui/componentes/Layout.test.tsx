import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Layout from './Layout'
import * as navegacao from '../navegacao'
import { templateVersion } from '../../conteudo/contrato-residencial'

beforeEach(() => {
  history.replaceState(null, '', '#')
})

describe('Layout', () => {
  it('título vira h1 com tabIndex=-1 e recebe foco ao montar', () => {
    render(<Layout titulo="Meus imóveis">conteúdo</Layout>)
    const titulo = screen.getByRole('heading', { level: 1, name: 'Meus imóveis' })
    expect(titulo).toHaveAttribute('tabindex', '-1')
    expect(titulo).toHaveFocus()
  })

  it('atualiza document.title ao montar', () => {
    render(<Layout titulo="Meus imóveis">conteúdo</Layout>)
    expect(document.title).toBe('Meus imóveis · Contratos de Aluguel')
  })

  it('mostra "Voltar para o início" por padrão e navega para home ao clicar', () => {
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Layout titulo="Histórico">conteúdo</Layout>)
    fireEvent.click(screen.getByRole('button', { name: 'Voltar para o início' }))
    expect(espiao).toHaveBeenCalledWith('home')
  })

  it('mostrarVoltar=false esconde o botão (Home e Antes de começar)', () => {
    render(
      <Layout titulo="Início" mostrarVoltar={false}>
        conteúdo
      </Layout>,
    )
    expect(screen.queryByRole('button', { name: 'Voltar para o início' })).not.toBeInTheDocument()
  })

  it('renderiza o conteúdo (children)', () => {
    render(<Layout titulo="Tela">Conteúdo da tela</Layout>)
    expect(screen.getByText('Conteúdo da tela')).toBeInTheDocument()
  })

  it('mostra no rodapé a versão do app e do modelo de contrato (shell comum a toda tela)', () => {
    render(<Layout titulo="Tela">conteúdo</Layout>)
    expect(
      screen.getByText(new RegExp(`Modelo do contrato v${templateVersion}`)),
    ).toBeInTheDocument()
  })
})

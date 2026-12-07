import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import LimiteDeErro from './LimiteDeErro'

let deveQuebrar = true

function TelaQueQuebra() {
  if (deveQuebrar) throw new Error('falha de teste')
  return <p>Tela normal</p>
}

describe('LimiteDeErro', () => {
  beforeEach(() => {
    deveQuebrar = true
    // O React registra no console o erro capturado pelo limite; aqui ele é esperado.
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('mostra os filhos quando nada quebra', () => {
    deveQuebrar = false
    render(
      <LimiteDeErro>
        <TelaQueQuebra />
      </LimiteDeErro>,
    )
    expect(screen.getByText('Tela normal')).toBeInTheDocument()
  })

  it('troca a tela quebrada por uma explicação, sem página em branco', () => {
    render(
      <LimiteDeErro>
        <TelaQueQuebra />
      </LimiteDeErro>,
    )
    expect(screen.getByRole('heading', { name: 'Esta tela teve um problema' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Seus dados salvos continuam aqui')
  })

  it('"Voltar para o início" apaga rascunhos de formulário, vai para o início e volta a desenhar', () => {
    localStorage.setItem('contratos-aluguel.v1.rascunho-formulario.meus-dados', '{"a":1}')
    localStorage.setItem('contratos-aluguel.v1', '{"guardado":true}')
    render(
      <LimiteDeErro>
        <TelaQueQuebra />
      </LimiteDeErro>,
    )
    deveQuebrar = false
    fireEvent.click(screen.getByRole('button', { name: 'Voltar para o início' }))

    expect(screen.getByText('Tela normal')).toBeInTheDocument()
    expect(location.hash).toBe('#/home')
    expect(localStorage.getItem('contratos-aluguel.v1.rascunho-formulario.meus-dados')).toBeNull()
    expect(localStorage.getItem('contratos-aluguel.v1')).toBe('{"guardado":true}')
  })
})

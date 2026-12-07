import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import Adicionar1 from './Adicionar1'
import { camposVazios } from './imovelCampos'

function renderizar(
  valor = camposVazios(),
  erros: Parameters<typeof Adicionar1>[0]['erros'] = { endereco: {} },
) {
  const aoMudarCampo = vi.fn()
  const aoMudarEndereco = vi.fn()
  const aoSairEndereco = vi.fn()
  const aoContinuar = vi.fn()
  const aoCancelar = vi.fn()
  render(
    <Adicionar1
      valor={valor}
      erros={erros}
      tentativaValidacao={0}
      aoMudarCampo={aoMudarCampo}
      aoMudarEndereco={aoMudarEndereco}
      aoSairEndereco={aoSairEndereco}
      aoContinuar={aoContinuar}
      aoCancelar={aoCancelar}
    />,
  )
  return { aoMudarCampo, aoMudarEndereco, aoSairEndereco, aoContinuar, aoCancelar }
}

describe('Adicionar1', () => {
  it('tipo é o primeiro campo, em cartões grandes', () => {
    renderizar()
    const grupo = screen.getByRole('radiogroup', { name: 'Tipo de imóvel' })
    expect(screen.getByRole('radio', { name: 'Casa' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Kitnet' })).toBeInTheDocument()
    expect(grupo.compareDocumentPosition(screen.getByLabelText('CEP'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
  })

  it('identificação da unidade só aparece quando tipo=kitnet', () => {
    renderizar()
    expect(screen.queryByLabelText('Identificação da unidade')).not.toBeInTheDocument()
  })

  it('escolher Kitnet revela "Identificação da unidade"', () => {
    const { aoMudarCampo } = renderizar()
    fireEvent.click(screen.getByRole('radio', { name: 'Kitnet' }))
    expect(aoMudarCampo).toHaveBeenCalledWith('tipo', 'kitnet')
  })

  it('tipo=kitnet mostra o campo de identificação da unidade', () => {
    renderizar({ ...camposVazios(), tipo: 'kitnet' })
    expect(screen.getByLabelText('Identificação da unidade')).toBeInTheDocument()
  })

  it('erro do tipo fica no grupo de cartões: aria-invalid e mensagem ligada a ele', () => {
    renderizar(camposVazios(), { endereco: {}, tipo: 'Falta preencher este campo para continuar.' })
    const grupo = screen.getByRole('radiogroup', { name: 'Tipo de imóvel' })
    expect(grupo).toHaveAttribute('aria-invalid', 'true')
    expect(grupo.getAttribute('aria-describedby')).toBe(screen.getByRole('alert').id)
  })

  it('clicar "Continuar" chama aoContinuar', () => {
    const { aoContinuar } = renderizar()
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(aoContinuar).toHaveBeenCalled()
  })

  it('clicar "Cancelar" chama aoCancelar', () => {
    const { aoCancelar } = renderizar()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(aoCancelar).toHaveBeenCalled()
  })
})

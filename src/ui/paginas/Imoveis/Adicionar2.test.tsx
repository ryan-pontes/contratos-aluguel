import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import Adicionar2 from './Adicionar2'
import { camposVazios, contasPadrao } from './imovelCampos'

function renderizar(valor = { ...camposVazios(), contas: contasPadrao('casa') }) {
  const aoMudarCampo = vi.fn()
  const aoMudarConta = vi.fn()
  const aoVoltar = vi.fn()
  const aoSalvar = vi.fn()
  render(
    <Adicionar2
      valor={valor}
      erros={{ endereco: {} }}
      tentativaValidacao={0}
      aoMudarCampo={aoMudarCampo}
      aoMudarConta={aoMudarConta}
      aoVoltar={aoVoltar}
      aoSalvar={aoSalvar}
    />,
  )
  return { aoMudarCampo, aoMudarConta, aoVoltar, aoSalvar }
}

describe('Adicionar2', () => {
  it('renderiza quartos, banheiros, cozinha, sala, vaga de garagem e aluguel de referência', () => {
    renderizar()
    expect(screen.getByLabelText('Quartos')).toBeInTheDocument()
    expect(screen.getByLabelText('Banheiros')).toBeInTheDocument()
    expect(screen.getByLabelText('Cozinha')).toBeInTheDocument()
    expect(screen.getByText('Tem sala?')).toBeInTheDocument()
    expect(screen.getByText('Tem vaga de garagem?')).toBeInTheDocument()
    expect(screen.getByLabelText('Aluguel de referência')).toBeInTheDocument()
  })

  it('mostra as 4 contas pelo nome, cada uma com as 4 opções em linguagem do dia a dia', () => {
    renderizar()
    ;['Conta de luz', 'Conta de água', 'Taxa de lixo', 'IPTU'].forEach((rotulo) => {
      const campo = screen.getByLabelText(rotulo)
      expect(
        within(campo).getByRole('option', { name: 'O inquilino paga direto' }),
      ).toBeInTheDocument()
      expect(
        within(campo).getByRole('option', { name: 'Dividida entre as unidades' }),
      ).toBeInTheDocument()
      expect(within(campo).getByRole('option', { name: 'Eu pago' })).toBeInTheDocument()
      expect(within(campo).getByRole('option', { name: 'Não tem essa conta' })).toBeInTheDocument()
    })
  })

  it('"Não tem essa conta" na água chama aoMudarConta("agua", "nao-se-aplica")', () => {
    const { aoMudarConta } = renderizar()
    fireEvent.change(screen.getByLabelText('Conta de água'), {
      target: { value: 'nao-se-aplica' },
    })
    expect(aoMudarConta).toHaveBeenCalledWith('agua', 'nao-se-aplica')
  })

  it('pergunta onde fica o imóvel num grupo de escolha única, com "Na cidade" marcado por padrão', () => {
    renderizar()
    const grupo = screen.getByRole('radiogroup', { name: 'Onde fica o imóvel?' })
    expect(within(grupo).getByRole('radio', { name: /Na cidade/ })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    expect(within(grupo).getByRole('radio', { name: /Na zona rural/ })).toHaveAttribute(
      'aria-checked',
      'false',
    )
  })

  it('escolher a zona rural chama aoMudarCampo("impostoTerritorial", "ITR")', () => {
    const { aoMudarCampo } = renderizar()
    fireEvent.click(screen.getByRole('radio', { name: /Na zona rural/ }))
    expect(aoMudarCampo).toHaveBeenCalledWith('impostoTerritorial', 'ITR')
  })

  it('na zona rural a linha do imposto se chama ITR, e não existe linha de IPTU', () => {
    renderizar({ ...camposVazios(), contas: contasPadrao('casa'), impostoTerritorial: 'ITR' })
    expect(screen.getByLabelText('ITR')).toBeInTheDocument()
    expect(screen.queryByLabelText('IPTU')).not.toBeInTheDocument()
  })

  it('escolher a conta de luz chama aoMudarConta("luz", ...)', () => {
    const { aoMudarConta } = renderizar()
    fireEvent.change(screen.getByLabelText('Conta de luz'), { target: { value: 'dono' } })
    expect(aoMudarConta).toHaveBeenCalledWith('luz', 'dono')
  })

  it('digitar o aluguel chama aoMudarCampo com o valor em centavos', () => {
    const { aoMudarCampo } = renderizar()
    fireEvent.change(screen.getByLabelText('Aluguel de referência'), { target: { value: '900' } })
    expect(aoMudarCampo).toHaveBeenCalledWith('aluguelReferenciaCentavos', 900)
  })

  it('"Voltar" e "Salvar imóvel" chamam os callbacks certos', () => {
    const { aoVoltar, aoSalvar } = renderizar()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(aoVoltar).toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Salvar imóvel' }))
    expect(aoSalvar).toHaveBeenCalled()
  })
})

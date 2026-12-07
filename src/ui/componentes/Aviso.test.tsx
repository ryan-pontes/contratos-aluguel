import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import Aviso from './Aviso'

describe('Aviso', () => {
  it('erro usa role="alert" (nunca só a cor — sempre ícone + texto)', () => {
    render(<Aviso tipo="erro">Esse CEP não parece completo. Confira os 8 números.</Aviso>)
    const alerta = screen.getByRole('alert')
    expect(alerta).toHaveTextContent('Esse CEP não parece completo. Confira os 8 números.')
    expect(alerta.querySelector('svg')).toBeInTheDocument()
  })

  it('info/atenção/sucesso usam role="status"', () => {
    render(<Aviso tipo="sucesso">Salvo.</Aviso>)
    expect(screen.getByRole('status')).toHaveTextContent('Salvo.')
  })

  it('título é opcional e aparece em destaque quando presente', () => {
    render(
      <Aviso tipo="atencao" titulo="Rascunho pendente">
        Você tem um contrato pela metade.
      </Aviso>,
    )
    expect(screen.getByText('Rascunho pendente')).toBeInTheDocument()
    expect(screen.getByText('Você tem um contrato pela metade.')).toBeInTheDocument()
  })
})

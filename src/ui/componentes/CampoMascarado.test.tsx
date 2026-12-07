import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import CampoMascarado from './CampoMascarado'
import type { DataCivil } from '../../dominio/datas'

/** Envolve o campo de moeda num estado local, para poder simular digitação real tecla a tecla
 * (cada tecla depende do valor já formatado pela tecla anterior — exige um componente
 * controlado de verdade, não só trocar a prop `valor` de fora a cada `fireEvent`). */
function CampoMoedaControlado({ rotulo, inicial }: { rotulo: string; inicial: number }) {
  const [valor, setValor] = useState(inicial)
  return <CampoMascarado mascara="moeda" rotulo={rotulo} valor={valor} aoMudar={setValor} />
}

describe('CampoMascarado — cpf', () => {
  it('formata progressivamente e guarda só dígitos', () => {
    const aoMudar = vi.fn()
    render(<CampoMascarado mascara="cpf" rotulo="CPF" valor="" aoMudar={aoMudar} />)
    fireEvent.change(screen.getByLabelText('CPF'), { target: { value: '12345678909' } })
    expect(aoMudar).toHaveBeenCalledWith('12345678909')
  })

  it('exibe mascarado a partir do valor guardado (só dígitos)', () => {
    render(<CampoMascarado mascara="cpf" rotulo="CPF" valor="12345678909" aoMudar={() => {}} />)
    expect(screen.getByLabelText('CPF')).toHaveValue('123.456.789-09')
  })
})

describe('CampoMascarado — cep', () => {
  it('formata "88000-000"', () => {
    render(<CampoMascarado mascara="cep" rotulo="CEP" valor="88000000" aoMudar={() => {}} />)
    expect(screen.getByLabelText('CEP')).toHaveValue('88000-000')
  })
})

describe('CampoMascarado — telefone', () => {
  it('celular: "(47) 99876-5432"', () => {
    render(
      <CampoMascarado
        mascara="telefone"
        rotulo="Telefone"
        valor="47998765432"
        aoMudar={() => {}}
      />,
    )
    expect(screen.getByLabelText('Telefone')).toHaveValue('(47) 99876-5432')
  })

  it('fixo: "(47) 3344-5566"', () => {
    render(
      <CampoMascarado mascara="telefone" rotulo="Telefone" valor="4733445566" aoMudar={() => {}} />,
    )
    expect(screen.getByLabelText('Telefone')).toHaveValue('(47) 3344-5566')
  })
})

describe('CampoMascarado — data', () => {
  it('exibe dd/mm/aaaa a partir de uma DataCivil', () => {
    render(
      <CampoMascarado
        mascara="data"
        rotulo="Data de nascimento"
        valor={{ dia: 5, mes: 3, ano: 1990 }}
        aoMudar={() => {}}
      />,
    )
    expect(screen.getByLabelText('Data de nascimento')).toHaveValue('05/03/1990')
  })

  it('campo vazio quando valor é null', () => {
    render(<CampoMascarado mascara="data" rotulo="Data" valor={null} aoMudar={() => {}} />)
    expect(screen.getByLabelText('Data')).toHaveValue('')
  })

  it('converte para DataCivil só quando os 8 dígitos são completados', () => {
    const aoMudar = vi.fn()
    render(<CampoMascarado mascara="data" rotulo="Data" valor={null} aoMudar={aoMudar} />)
    const campo = screen.getByLabelText('Data')

    fireEvent.change(campo, { target: { value: '15/12' } })
    expect(aoMudar).toHaveBeenLastCalledWith(null)

    fireEvent.change(campo, { target: { value: '15/12/2025' } })
    expect(aoMudar).toHaveBeenLastCalledWith({ dia: 15, mes: 12, ano: 2025 })
  })
})

function CampoDataControlado({ aoMudarEspiao }: { aoMudarEspiao?: (v: DataCivil | null) => void }) {
  const [valor, setValor] = useState<DataCivil | null>(null)
  return (
    <CampoMascarado
      mascara="data"
      rotulo="Data de início"
      valor={valor}
      aoMudar={(v) => {
        aoMudarEspiao?.(v)
        setValor(v)
      }}
    />
  )
}

describe('CampoMascarado — data digitada tecla a tecla', () => {
  it('mantém o que já foi digitado enquanto a data está incompleta', () => {
    const espiao = vi.fn()
    render(<CampoDataControlado aoMudarEspiao={espiao} />)
    const campo = screen.getByLabelText('Data de início') as HTMLInputElement

    const teclas = ['0', '1', '0', '3', '2', '0', '2', '6']
    const esperado = ['0', '01', '01/0', '01/03', '01/03/2', '01/03/20', '01/03/202', '01/03/2026']

    for (let i = 0; i < teclas.length; i++) {
      fireEvent.change(campo, { target: { value: campo.value + teclas[i] } })
      expect(campo).toHaveValue(esperado[i])
    }
    expect(espiao).toHaveBeenLastCalledWith({ dia: 1, mes: 3, ano: 2026 })
  })

  it('apagar um dígito de uma data completa mostra a data parcial, não o campo vazio', () => {
    render(<CampoDataControlado />)
    const campo = screen.getByLabelText('Data de início') as HTMLInputElement
    fireEvent.change(campo, { target: { value: '01032026' } })
    expect(campo).toHaveValue('01/03/2026')
    fireEvent.change(campo, { target: { value: '01/03/202' } })
    expect(campo).toHaveValue('01/03/202')
  })
})

describe('CampoMascarado — moeda (estilo caixa)', () => {
  it('cada dígito digitado entra pela direita, deslocando o valor anterior', () => {
    render(<CampoMoedaControlado rotulo="Aluguel" inicial={0} />)
    const campo = screen.getByLabelText('Aluguel')
    expect(campo).toHaveValue('0,00')

    const sequencia = ['1', '7', '5', '0', '0', '0']
    const esperado = ['0,01', '0,17', '1,75', '17,50', '175,00', '1.750,00']

    for (let i = 0; i < sequencia.length; i++) {
      const valorAtual = (campo as HTMLInputElement).value
      fireEvent.change(campo, { target: { value: valorAtual + sequencia[i] } })
      expect(campo).toHaveValue(esperado[i])
    }
  })

  it('backspace no fim remove um dígito (divide por 10)', () => {
    render(<CampoMoedaControlado rotulo="Aluguel" inicial={175000} />)
    const campo = screen.getByLabelText('Aluguel')
    expect(campo).toHaveValue('1.750,00')

    const valorAtual = (campo as HTMLInputElement).value
    fireEvent.change(campo, { target: { value: valorAtual.slice(0, -1) } })
    expect(campo).toHaveValue('175,00')
  })

  it('colar "1750" dá o mesmo valor que colar "1.750,00"', () => {
    const aoMudarA = vi.fn()
    const aoMudarB = vi.fn()
    render(
      <>
        <CampoMascarado mascara="moeda" rotulo="A" valor={0} aoMudar={aoMudarA} />
        <CampoMascarado mascara="moeda" rotulo="B" valor={0} aoMudar={aoMudarB} />
      </>,
    )
    fireEvent.paste(screen.getByLabelText('A'), { clipboardData: { getData: () => '1750' } })
    fireEvent.paste(screen.getByLabelText('B'), { clipboardData: { getData: () => '1.750,00' } })
    expect(aoMudarA).toHaveBeenCalledWith(175000)
    expect(aoMudarB).toHaveBeenCalledWith(175000)
  })

  it('cursor sempre no fim do texto (não dá para editar no meio do valor)', () => {
    render(<CampoMoedaControlado rotulo="Aluguel" inicial={175000} />)
    const campo = screen.getByLabelText('Aluguel') as HTMLInputElement
    expect(campo.selectionStart).toBe(campo.value.length)
    expect(campo.selectionEnd).toBe(campo.value.length)
  })
})

describe('CampoMascarado — erro', () => {
  it('propaga aria-invalid e aria-describedby como CampoTexto', () => {
    render(
      <CampoMascarado
        mascara="cpf"
        rotulo="CPF"
        valor="123"
        aoMudar={() => {}}
        erro="Esse CPF não confere. Confira os números."
      />,
    )
    const campo = screen.getByLabelText('CPF')
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('alert')).toHaveTextContent('não confere')
  })

  it('data mostra a dica de formato fora do campo, ligada a ele', () => {
    render(
      <CampoMascarado mascara="data" rotulo="Data de início" valor={null} aoMudar={() => {}} />,
    )
    const dica = screen.getByText('Dia, mês e ano, como 01/03/2026.')
    expect(screen.getByLabelText('Data de início').getAttribute('aria-describedby')).toContain(
      dica.id,
    )
  })
})

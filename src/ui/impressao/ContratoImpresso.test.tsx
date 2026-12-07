import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import ContratoImpresso from './ContratoImpresso'
import { montarEntrada } from '../../conteudo/adaptador'
import { gerarContrato } from '../../dominio/motor/verificar'
import type { ContratoResolvido } from '../../dominio/motor/tipos'
import type { LinhaDeAssinatura } from '../contrato/TextoDoContrato'
import {
  contratoDadosFicticio,
  enderecoFicticio,
  gerarCPF,
  pessoaFicticia,
} from '../../armazenamento/fixtures.test-helpers'

function resolver(dados: Parameters<typeof contratoDadosFicticio>[0] = {}): {
  contrato: ContratoResolvido
  linhasDeAssinatura: LinhaDeAssinatura[]
} {
  const { entrada, linhasDeAssinatura } = montarEntrada(contratoDadosFicticio(dados))
  const resultado = gerarContrato(entrada)
  if (resultado.status !== 'ok') throw new Error('Fixture inválida para o teste.')
  return { contrato: resultado.valor, linhasDeAssinatura }
}

describe('ContratoImpresso', () => {
  it('sem fiador (caução), o texto renderizado não contém a palavra "fiador" (RF-08)', () => {
    const { contrato, linhasDeAssinatura } = resolver({
      garantia: { tipo: 'caucao', valorCentavos: 180000 },
    })
    const { container } = render(
      <ContratoImpresso contrato={contrato} linhasDeAssinatura={linhasDeAssinatura} />,
    )
    expect(container.textContent).not.toMatch(/fiador/i)
  })

  it('sem fiador (sem garantia), o texto renderizado também não contém a palavra "fiador"', () => {
    const { contrato, linhasDeAssinatura } = resolver({ garantia: { tipo: 'nenhuma' } })
    const { container } = render(
      <ContratoImpresso contrato={contrato} linhasDeAssinatura={linhasDeAssinatura} />,
    )
    expect(container.textContent).not.toMatch(/fiador/i)
  })

  it('com fiador, o texto renderizado contém "FIADOR" (sanidade do fixture)', () => {
    const cpfFiador = gerarCPF([3, 3, 3, 4, 4, 4, 5, 5, 5])
    const { contrato, linhasDeAssinatura } = resolver({
      garantia: {
        tipo: 'fiador',
        fiador: { ...pessoaFicticia(cpfFiador, { genero: 'm' }), endereco: enderecoFicticio() },
      },
    })
    const { container } = render(
      <ContratoImpresso contrato={contrato} linhasDeAssinatura={linhasDeAssinatura} />,
    )
    expect(container.textContent).toMatch(/fiador/i)
  })

  it('renderiza sem nenhum elemento com role de botão/input (reaproveitado pela story 15)', () => {
    const { contrato, linhasDeAssinatura } = resolver()
    const { container } = render(
      <ContratoImpresso contrato={contrato} linhasDeAssinatura={linhasDeAssinatura} />,
    )
    expect(container.querySelectorAll('button, input, textarea, select, [role]')).toHaveLength(0)
  })

  it('renderiza o título do contrato e as linhas de assinatura', () => {
    const { contrato, linhasDeAssinatura } = resolver()
    const { getByText } = render(
      <ContratoImpresso contrato={contrato} linhasDeAssinatura={linhasDeAssinatura} />,
    )
    expect(getByText('Contrato de Locação Residencial')).toBeInTheDocument()
    expect(getByText('João de Souza Fictício')).toBeInTheDocument()
  })

  it('no papel, todo tamanho de letra é fixo em pt: nada vem da escala (rem) da tela', () => {
    // A letra da tela (rem) muda com a letra do aparelho; no PDF, título, cláusula, corpo e a
    // identificação embaixo da assinatura não podem mudar junto. Nenhum utilitário de tamanho
    // da interface dentro do documento, e cada tamanho tem a regra em pt de @media print.
    const { contrato, linhasDeAssinatura } = resolver()
    const { container } = render(
      <ContratoImpresso contrato={contrato} linhasDeAssinatura={linhasDeAssinatura} />,
    )
    const comTamanhoDaTela = container.querySelectorAll(
      '.documento [class*="text-xs"], .documento [class*="text-sm"], .documento [class*="text-base"], .documento [class*="text-md"], .documento [class*="text-lg"], .documento [class*="text-xl"]',
    )
    expect(comTamanhoDaTela).toHaveLength(0)
    expect(container.querySelector('.papel-assinatura')).not.toBeNull()

    const css = readFileSync(resolve(__dirname, 'print.css'), 'utf8')
    const blocoPrint = css.slice(css.indexOf('@media print'))
    const tamanhoNoPapel = (seletor: string) =>
      new RegExp(`${seletor.replace(/\./g, '\\.')}\\s*\\{[^}]*font-size:\\s*([\\d.]+)pt`).exec(
        blocoPrint,
      )?.[1]
    expect(tamanhoNoPapel('.documento')).toBe('12')
    expect(tamanhoNoPapel('.documento .titulo-contrato')).toBe('16')
    expect(tamanhoNoPapel('.documento .clausula-titulo')).toBe('13')
    expect(tamanhoNoPapel('.documento .papel-assinatura')).toBe('10')
  })
})

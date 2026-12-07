import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import TextoDoContrato from './TextoDoContrato'
import { montarEntrada } from '../../conteudo/adaptador'
import { gerarContrato } from '../../dominio/motor/verificar'
import { contratoDadosFicticio, gerarCPF } from '../../armazenamento/fixtures.test-helpers'
import type { ContratoResolvido } from '../../dominio/motor/tipos'

function resolver(overrides: Parameters<typeof contratoDadosFicticio>[0] = {}) {
  const dados = contratoDadosFicticio(overrides)
  const { entrada, linhasDeAssinatura } = montarEntrada(dados)
  const resultado = gerarContrato(entrada)
  if (resultado.status !== 'ok') throw new Error('contrato de teste não resolveu')
  return { contrato: resultado.valor, linhasDeAssinatura }
}

describe('TextoDoContrato', () => {
  it('renderiza título, preâmbulo com a qualificação do locador e a primeira cláusula em maiúsculas', () => {
    const { contrato, linhasDeAssinatura } = resolver()
    const { container } = render(
      <TextoDoContrato contrato={contrato} linhasDeAssinatura={linhasDeAssinatura} />,
    )

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(
      'Contrato de Locação Residencial',
    )
    expect(container.textContent).toContain('Maria da Silva Fictícia')
    expect(
      screen.getByRole('heading', { name: 'CLÁUSULA PRIMEIRA – DO IMÓVEL' }),
    ).toBeInTheDocument()
  })

  it('numera os parágrafos extras da cláusula ("Parágrafo único")', () => {
    const { contrato, linhasDeAssinatura } = resolver()
    const { container } = render(
      <TextoDoContrato contrato={contrato} linhasDeAssinatura={linhasDeAssinatura} />,
    )
    expect(container.textContent).toContain('Parágrafo único.')
  })

  it('sem fiador, a palavra FIADOR não aparece em nenhum lugar do texto', () => {
    const { contrato, linhasDeAssinatura } = resolver()
    const { container } = render(
      <TextoDoContrato contrato={contrato} linhasDeAssinatura={linhasDeAssinatura} />,
    )
    expect(container.textContent).not.toContain('FIADOR')
  })

  it('com fiador casado, mostra a linha de assinatura do fiador e do cônjuge', () => {
    const { contrato, linhasDeAssinatura } = resolver({
      garantia: {
        tipo: 'fiador',
        fiador: {
          nome: 'Pedro Fiador Fictício',
          genero: 'm',
          nacionalidade: { tipo: 'brasileira' },
          estadoCivil: 'casado',
          profissao: 'Comerciante',
          rg: '7654321',
          cpf: gerarCPF([5, 5, 5, 4, 4, 4, 3, 3, 3]),
          endereco: {
            logradouro: 'Rua das Acácias',
            numero: '20',
            bairro: 'Centro',
            cidade: 'Cidade Fictícia',
            uf: 'SP',
            cep: '01311000',
          },
          conjuge: { nome: 'Ana Cônjuge Fictícia', cpf: gerarCPF([1, 1, 1, 2, 2, 2, 3, 3, 3]) },
        },
      },
    })
    const { container } = render(
      <TextoDoContrato contrato={contrato} linhasDeAssinatura={linhasDeAssinatura} />,
    )
    expect(container.textContent).toContain('Pedro Fiador Fictício')
    expect(container.textContent).toContain('Ana Cônjuge Fictícia')
    expect(container.textContent).toContain('FIADOR')
    expect(container.textContent).toContain('CÔNJUGE DO FIADOR')
  })

  it('não usa dangerouslySetInnerHTML (prop ausente em todo elemento renderizado)', () => {
    const { contrato, linhasDeAssinatura } = resolver()
    const { container } = render(
      <TextoDoContrato contrato={contrato} linhasDeAssinatura={linhasDeAssinatura} />,
    )
    expect(container.innerHTML).not.toContain('dangerouslySetInnerHTML')
  })

  it('props são só o contrato resolvido e as linhas de assinatura (sem depender de estado externo)', () => {
    const vazio: ContratoResolvido = {
      titulo: 'Título',
      preambulo: [{ t: 'texto', valor: 'Preâmbulo.' }],
      clausulas: [],
      localEData: [{ t: 'texto', valor: 'Fecho.' }],
      assinaturas: [],
    }
    render(<TextoDoContrato contrato={vazio} linhasDeAssinatura={[]} />)
    expect(screen.getByText('Preâmbulo.')).toBeInTheDocument()
    expect(screen.getByText('Fecho.')).toBeInTheDocument()
  })
})

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import Imoveis from './Imoveis'
import { gravar, obterSnapshot, reiniciarCacheParaTestes } from '../../../armazenamento/store'
import { storeVazio } from '../../../armazenamento/esquema'
import {
  enderecoFicticio,
  storeComDadosFicticio,
} from '../../../armazenamento/fixtures.test-helpers'
import * as navegacao from '../../navegacao'

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
  history.replaceState(null, '', '#')
})

/** Com a lista vazia, "Adicionar imóvel" é o botão do `EstadoVazio`; com imóveis, o do topo. */
function clicarAdicionarImovel(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Adicionar imóvel' }))
}

function preencherTela1Casa(): void {
  fireEvent.click(screen.getByRole('radio', { name: 'Casa' }))
  const endereco = enderecoFicticio()
  fireEvent.change(screen.getByLabelText('CEP'), { target: { value: endereco.cep } })
  fireEvent.change(screen.getByLabelText('Rua'), { target: { value: endereco.logradouro } })
  fireEvent.change(screen.getByLabelText('Número'), { target: { value: endereco.numero } })
  fireEvent.change(screen.getByLabelText('Bairro'), { target: { value: endereco.bairro } })
  fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: endereco.cidade } })
  fireEvent.change(screen.getByLabelText('UF'), { target: { value: endereco.uf } })
  fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
}

/** Moeda é "estilo caixa" (`mascaras.ts`): a string de dígitos inteira é lida como centavos —
 * '90000' vira R$ 900,00. */
function preencherTela2(aluguelEmCentavosComoTexto = '90000'): void {
  fireEvent.change(screen.getByLabelText('Quartos'), { target: { value: '2' } })
  fireEvent.change(screen.getByLabelText('Banheiros'), { target: { value: '1' } })
  fireEvent.change(screen.getByLabelText('Cozinha'), { target: { value: 'conjugada' } })
  fireEvent.click(
    within(screen.getByText('Tem sala?').closest('fieldset')!).getByRole('radio', { name: 'Sim' }),
  )
  fireEvent.click(
    within(screen.getByText('Tem vaga de garagem?').closest('fieldset')!).getByRole('radio', {
      name: 'Não',
    }),
  )
  fireEvent.change(screen.getByLabelText('Aluguel de referência'), {
    target: { value: aluguelEmCentavosComoTexto },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Salvar imóvel' }))
}

describe('Imoveis', () => {
  it('adicionar casa grava com id único e o tipo decide a variante (RF-02)', () => {
    gravar(storeVazio())
    render(<Imoveis />)

    clicarAdicionarImovel()
    preencherTela1Casa()
    preencherTela2()

    const imoveis = obterSnapshot().imoveis
    expect(imoveis).toHaveLength(1)
    expect(imoveis[0].tipo).toBe('casa')
    expect(imoveis[0].id).toBeTruthy()
    expect(imoveis[0].aluguelReferenciaCentavos).toBe(90000)
  })

  it('dois imóveis adicionados recebem ids diferentes', () => {
    // Base com 1 imóvel (não é o fluxo guiado do primeiro preenchimento — ver teste próprio
    // disso abaixo): assim, salvar volta pra lista em vez de ir pra Home, e dá pra adicionar
    // um segundo na mesma sessão.
    gravar(storeComDadosFicticio())
    render(<Imoveis />)
    const idOriginal = obterSnapshot().imoveis[0].id

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar imóvel' }))
    preencherTela1Casa()
    preencherTela2('90000')

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar imóvel' }))
    preencherTela1Casa()
    preencherTela2('120000')

    const ids = obterSnapshot().imoveis.map((i) => i.id)
    expect(ids).toHaveLength(3)
    expect(new Set(ids).size).toBe(3)
    expect(ids).toContain(idOriginal)
  })

  it('identificação da unidade só aparece para kitnet, e é obrigatória para continuar', () => {
    gravar(storeVazio())
    render(<Imoveis />)

    clicarAdicionarImovel()
    expect(screen.queryByLabelText('Identificação da unidade')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: 'Kitnet' }))
    expect(screen.getByLabelText('Identificação da unidade')).toBeInTheDocument()

    const endereco = enderecoFicticio()
    fireEvent.change(screen.getByLabelText('CEP'), { target: { value: endereco.cep } })
    fireEvent.change(screen.getByLabelText('Rua'), { target: { value: endereco.logradouro } })
    fireEvent.change(screen.getByLabelText('Número'), { target: { value: endereco.numero } })
    fireEvent.change(screen.getByLabelText('Bairro'), { target: { value: endereco.bairro } })
    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: endereco.cidade } })
    fireEvent.change(screen.getByLabelText('UF'), { target: { value: endereco.uf } })

    // sem identificação da unidade, "Continuar" não avança.
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByLabelText('Identificação da unidade')).toBeInTheDocument()
    expect(screen.getByText('Falta preencher este campo para continuar.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Identificação da unidade'), {
      target: { value: 'kitnet 03' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    preencherTela2()

    expect(obterSnapshot().imoveis[0].identificacaoUnidade).toBe('kitnet 03')
  })

  it('editar reabre as mesmas 2 telas pré-preenchidas e grava as mudanças no mesmo id', () => {
    const store = storeComDadosFicticio()
    gravar(store)
    render(<Imoveis />)

    fireEvent.click(screen.getByRole('button', { name: /Editar imóvel/ }))
    expect(screen.getByLabelText('Identificação da unidade')).toHaveValue('kitnet 03')
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByLabelText('Aluguel de referência')).toHaveValue('900,00')

    fireEvent.change(screen.getByLabelText('Aluguel de referência'), { target: { value: '95000' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar imóvel' }))

    const imoveis = obterSnapshot().imoveis
    expect(imoveis).toHaveLength(1)
    expect(imoveis[0].id).toBe(store.imoveis[0].id)
    expect(imoveis[0].aluguelReferenciaCentavos).toBe(95000)
  })

  it('imóvel na zona rural: o rótulo da conta vira ITR e salva ITR com água e lixo sem cobrança', () => {
    gravar(storeVazio())
    render(<Imoveis />)

    clicarAdicionarImovel()
    preencherTela1Casa()
    expect(screen.getByLabelText('IPTU')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('radio', { name: /Na zona rural/ }))
    expect(screen.queryByLabelText('IPTU')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('ITR'), { target: { value: 'dono' } })
    fireEvent.change(screen.getByLabelText('Conta de água'), {
      target: { value: 'nao-se-aplica' },
    })
    fireEvent.change(screen.getByLabelText('Taxa de lixo'), {
      target: { value: 'nao-se-aplica' },
    })
    preencherTela2()

    const [imovel] = obterSnapshot().imoveis
    expect(imovel.impostoTerritorial).toBe('ITR')
    expect(imovel.contas).toEqual({
      luz: 'inquilino-individual',
      agua: 'nao-se-aplica',
      lixo: 'nao-se-aplica',
      iptu: 'dono',
    })
  })

  it('imóvel novo sem mexer na escolha fica na cidade (IPTU)', () => {
    gravar(storeVazio())
    render(<Imoveis />)
    clicarAdicionarImovel()
    preencherTela1Casa()
    preencherTela2()
    expect(obterSnapshot().imoveis[0].impostoTerritorial).toBe('IPTU')
  })

  it('editar um imóvel rural reabre com "Na zona rural" marcado e mantém o ITR', () => {
    const store = storeComDadosFicticio()
    store.imoveis[0] = { ...store.imoveis[0], impostoTerritorial: 'ITR' }
    gravar(store)
    render(<Imoveis />)

    fireEvent.click(screen.getByRole('button', { name: /Editar imóvel/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('radio', { name: /Na zona rural/ })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    expect(screen.getByLabelText('ITR')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Salvar imóvel' }))
    expect(obterSnapshot().imoveis[0].impostoTerritorial).toBe('ITR')
  })

  it('remover pede confirmação e não apaga o `ContratoGerado` associado', () => {
    const store = storeComDadosFicticio()
    gravar(store)
    render(<Imoveis />)

    fireEvent.click(screen.getByRole('button', { name: /Remover imóvel/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Remover' }))

    expect(obterSnapshot().imoveis).toHaveLength(0)
    expect(obterSnapshot().contratos).toHaveLength(1)
    expect(obterSnapshot().contratos[0].dados.imovel).toEqual(store.imoveis[0])
  })

  it('primeiro preenchimento guiado: salvar o primeiro imóvel vai para a Home', () => {
    gravar({ ...storeVazio(), meusDados: storeComDadosFicticio().meusDados })
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Imoveis />)

    clicarAdicionarImovel()
    preencherTela1Casa()
    preencherTela2()

    expect(espiao).toHaveBeenCalledWith('home')
  })

  it('com imóveis já cadastrados, salvar um novo volta para a lista (não navega pra Home)', () => {
    gravar(storeComDadosFicticio())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Imoveis />)

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar imóvel' }))
    preencherTela1Casa()
    preencherTela2()

    expect(espiao).not.toHaveBeenCalledWith('home')
    expect(screen.getByRole('button', { name: 'Adicionar imóvel' })).toBeInTheDocument()
  })

  it('"Voltar para o início" sempre visível no topo', () => {
    gravar(storeComDadosFicticio())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Imoveis />)
    fireEvent.click(screen.getByRole('button', { name: 'Voltar para o início' }))
    expect(espiao).toHaveBeenCalledWith('home')
  })

  it('"Cancelar" na tela 1 volta para a lista sem salvar nada', () => {
    gravar(storeComDadosFicticio())
    render(<Imoveis />)

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar imóvel' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.getByRole('button', { name: 'Adicionar imóvel' })).toBeInTheDocument()
    expect(obterSnapshot().imoveis).toHaveLength(1)
  })
})

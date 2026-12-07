import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import MeusDados from './MeusDados'
import { gravar, obterSnapshot, reiniciarCacheParaTestes } from '../../../armazenamento/store'
import { storeVazio } from '../../../armazenamento/esquema'
import {
  CPF_LOCADOR,
  enderecoFicticio,
  gerarCPF,
  meusDadosFicticio,
  padroesFicticio,
  storeComDadosFicticio,
} from '../../../armazenamento/fixtures.test-helpers'
import * as navegacao from '../../navegacao'

const CPF_SEGUNDO_LOCADOR = gerarCPF([2, 3, 4, 5, 6, 7, 8, 9, 1])

const PERGUNTA_SEGUNDO_DONO = 'Tem um segundo dono do imóvel com você (por exemplo, seu cônjuge)?'

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
  history.replaceState(null, '', '#')
})

/** Card "Dono(s) do imóvel" — preenche o locador 1 + endereço com os dados fictícios do CPF
 * dado, sem tocar no recebimento (esse fica por fora, cada teste decide se preenche). */
function preencherLocador1(cpf: string, nome: string): void {
  fireEvent.click(screen.getByRole('radio', { name: 'Senhor' }))
  fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: nome } })
  fireEvent.blur(screen.getByLabelText('Nome completo'))
  fireEvent.change(screen.getByLabelText('Estado civil'), { target: { value: 'solteiro' } })
  fireEvent.change(screen.getByLabelText('Profissão'), { target: { value: 'Autônomo' } })
  fireEvent.blur(screen.getByLabelText('Profissão'))
  fireEvent.change(screen.getByLabelText('RG'), { target: { value: '7654321' } })
  fireEvent.blur(screen.getByLabelText('RG'))
  fireEvent.change(screen.getByLabelText('CPF'), { target: { value: cpf } })
  fireEvent.blur(screen.getByLabelText('CPF'))

  const endereco = enderecoFicticio()
  fireEvent.change(screen.getByLabelText('CEP'), { target: { value: endereco.cep } })
  fireEvent.blur(screen.getByLabelText('CEP'))
  fireEvent.change(screen.getByLabelText('Rua'), { target: { value: endereco.logradouro } })
  fireEvent.blur(screen.getByLabelText('Rua'))
  fireEvent.change(screen.getByLabelText('Número'), { target: { value: endereco.numero } })
  fireEvent.blur(screen.getByLabelText('Número'))
  fireEvent.change(screen.getByLabelText('Bairro'), { target: { value: endereco.bairro } })
  fireEvent.blur(screen.getByLabelText('Bairro'))
  fireEvent.change(screen.getByLabelText('Cidade', { selector: '#endereco-donos-cidade' }), {
    target: { value: endereco.cidade },
  })
  fireEvent.blur(screen.getByLabelText('Cidade', { selector: '#endereco-donos-cidade' }))
  fireEvent.change(screen.getByLabelText('UF', { selector: '#endereco-donos-uf' }), {
    target: { value: endereco.uf },
  })
}

function preencherRecebimentoPix(chave: string): void {
  fireEvent.click(screen.getByRole('radio', { name: 'Pix' }))
  fireEvent.change(screen.getByLabelText('Chave Pix'), { target: { value: chave } })
  fireEvent.blur(screen.getByLabelText('Chave Pix'))
}

function preencherCondicoesPadrao(): ReturnType<typeof padroesFicticio> {
  const padroes = padroesFicticio()
  fireEvent.change(screen.getByLabelText('Prazo do contrato (meses)'), {
    target: { value: String(padroes.prazoMeses) },
  })
  fireEvent.blur(screen.getByLabelText('Prazo do contrato (meses)'))
  fireEvent.change(screen.getByLabelText('Dia de vencimento'), {
    target: { value: String(padroes.diaVencimento) },
  })
  fireEvent.blur(screen.getByLabelText('Dia de vencimento'))
  fireEvent.change(screen.getByLabelText('Multa por atraso (%)'), {
    target: { value: String(padroes.multaAtrasoPercentual) },
  })
  fireEvent.blur(screen.getByLabelText('Multa por atraso (%)'))
  fireEvent.change(screen.getByLabelText('Juros por mês de atraso (%)'), {
    target: { value: String(padroes.jurosMesPercentual) },
  })
  fireEvent.blur(screen.getByLabelText('Juros por mês de atraso (%)'))
  fireEvent.change(screen.getByLabelText('Índice de reajuste'), {
    target: { value: padroes.indiceReajuste },
  })
  fireEvent.change(screen.getByLabelText('Garantia habitual'), {
    target: { value: padroes.garantiaHabitual },
  })
  fireEvent.click(
    within(screen.getByRole('radiogroup', { name: 'Incluir regra sobre animais?' })).getByRole(
      'radio',
      { name: 'Proibir' },
    ),
  )
  fireEvent.click(
    within(
      screen.getByRole('radiogroup', { name: 'Incluir regra sobre veículo de visitante?' }),
    ).getByRole('radio', { name: 'Proibir' }),
  )
  fireEvent.change(screen.getByLabelText('Cidade', { selector: '#padroes-foro-cidade' }), {
    target: { value: padroes.foro.cidade },
  })
  fireEvent.blur(screen.getByLabelText('Cidade', { selector: '#padroes-foro-cidade' }))
  fireEvent.change(screen.getByLabelText('UF', { selector: '#padroes-foro-uf' }), {
    target: { value: padroes.foro.uf },
  })
  return padroes
}

describe('MeusDados', () => {
  it('sem dados ainda, segundo dono não aparece até responder "Sim"', () => {
    gravar(storeVazio())
    render(<MeusDados />)

    const grupo = screen.getByRole('radiogroup', { name: PERGUNTA_SEGUNDO_DONO })
    expect(screen.queryByText('Segundo dono')).not.toBeInTheDocument()

    fireEvent.click(within(grupo).getByRole('radio', { name: 'Sim' }))
    expect(screen.getByText('Segundo dono')).toBeInTheDocument()
  })

  it('responder "Não" depois de "Sim" esconde de novo o segundo dono', () => {
    gravar(storeVazio())
    render(<MeusDados />)
    const grupo = screen.getByRole('radiogroup', { name: PERGUNTA_SEGUNDO_DONO })

    fireEvent.click(within(grupo).getByRole('radio', { name: 'Sim' }))
    expect(screen.getByText('Segundo dono')).toBeInTheDocument()

    fireEvent.click(within(grupo).getByRole('radio', { name: 'Não' }))
    expect(screen.queryByText('Segundo dono')).not.toBeInTheDocument()
  })

  it('seleção Pix/conta troca os campos visíveis', () => {
    gravar(storeVazio())
    render(<MeusDados />)

    expect(screen.queryByLabelText('Chave Pix')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Banco')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: 'Pix' }))
    expect(screen.getByLabelText('Chave Pix')).toBeInTheDocument()
    expect(screen.queryByLabelText('Banco')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: 'Conta bancária' }))
    expect(screen.queryByLabelText('Chave Pix')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Banco')).toBeInTheDocument()
    expect(screen.getByLabelText('Agência')).toBeInTheDocument()
    expect(screen.getByLabelText('Conta')).toBeInTheDocument()
    expect(screen.getByLabelText('Titular da conta')).toBeInTheDocument()
  })

  it('preencher tudo do card "Dono(s) do imóvel" grava meusDados no Store, sem botão "Salvar"', () => {
    gravar(storeVazio())
    render(<MeusDados />)

    expect(screen.queryByRole('button', { name: /^Salvar$/ })).not.toBeInTheDocument()

    preencherLocador1(CPF_LOCADOR, 'Maria da Silva Fictícia')

    // ainda falta o recebimento — meusDados exige os dois juntos (mesmo documento no esquema).
    expect(obterSnapshot().meusDados).toBeNull()

    preencherRecebimentoPix('chave@exemplo-ficticio.br')

    const salvo = obterSnapshot().meusDados
    expect(salvo).not.toBeNull()
    expect(salvo?.locadores).toHaveLength(1)
    expect(salvo?.locadores[0].cpf).toBe(CPF_LOCADOR)
    expect(salvo?.recebimento).toEqual({ tipo: 'pix', chave: 'chave@exemplo-ficticio.br' })
    expect(screen.getAllByText('Salvo.').length).toBeGreaterThan(0)
  })

  it('cidade de assinatura vem pré-preenchida com a cidade do endereço e é alterável', () => {
    gravar(storeVazio())
    render(<MeusDados />)

    const cidadeEndereco = screen.getByLabelText('Cidade', { selector: '#endereco-donos-cidade' })
    fireEvent.change(cidadeEndereco, { target: { value: 'Cidade Fictícia' } })
    fireEvent.blur(cidadeEndereco)
    expect(screen.getByLabelText('Cidade onde o contrato é assinado')).toHaveValue(
      'Cidade Fictícia',
    )

    fireEvent.change(screen.getByLabelText('Cidade onde o contrato é assinado'), {
      target: { value: 'Outra Cidade Fictícia' },
    })
    expect(screen.getByLabelText('Cidade onde o contrato é assinado')).toHaveValue(
      'Outra Cidade Fictícia',
    )

    // depois de alterada à mão, não volta a seguir a cidade do endereço.
    fireEvent.change(cidadeEndereco, { target: { value: 'Terceira Cidade' } })
    expect(screen.getByLabelText('Cidade onde o contrato é assinado')).toHaveValue(
      'Outra Cidade Fictícia',
    )
  })

  it('CPF inválido não é gravado e mostra o erro; o que já estava salvo permanece', () => {
    gravar(storeComDadosFicticio())
    render(<MeusDados />)

    const cpfOriginal = obterSnapshot().meusDados?.locadores[0].cpf

    fireEvent.change(screen.getByLabelText('CPF'), { target: { value: '11111111111' } })
    fireEvent.blur(screen.getByLabelText('CPF'))

    expect(screen.getByText('Esse CPF não confere. Confira os números.')).toBeInTheDocument()
    expect(obterSnapshot().meusDados?.locadores[0].cpf).toBe(cpfOriginal)
  })

  it('campo obrigatório vazio mostra "Falta preencher este campo para continuar."', () => {
    gravar(storeComDadosFicticio())
    render(<MeusDados />)

    fireEvent.change(screen.getByLabelText('Nome completo'), { target: { value: '' } })
    fireEvent.blur(screen.getByLabelText('Nome completo'))

    expect(screen.getByText('Falta preencher este campo para continuar.')).toBeInTheDocument()
  })

  /** Digita tecla a tecla (um `change` por prefixo, como o teclado do celular) e sai do campo. */
  function digitarTeclaATecla(campo: HTMLElement, texto: string): void {
    fireEvent.change(campo, { target: { value: '' } })
    for (let i = 1; i <= texto.length; i++) {
      fireEvent.change(campo, { target: { value: texto.slice(0, i) } })
    }
    fireEvent.blur(campo)
  }

  it('percentual com vírgula: "1,5" de juros e "0,33" de multa gravam 1,5 e 0,33, nunca 15', () => {
    gravar(storeComDadosFicticio())
    render(<MeusDados />)

    const juros = screen.getByLabelText('Juros por mês de atraso (%)')
    const multa = screen.getByLabelText('Multa por atraso (%)')
    expect(juros).toHaveAttribute('inputmode', 'decimal')
    digitarTeclaATecla(juros, '1,5')
    digitarTeclaATecla(multa, '0,33')

    expect(juros).toHaveValue('1,5')
    expect(multa).toHaveValue('0,33')
    expect(obterSnapshot().padroes?.jurosMesPercentual).toBe(1.5)
    expect(obterSnapshot().padroes?.multaAtrasoPercentual).toBe(0.33)
  })

  it('percentual que não dá para ler ("1,555") mostra o erro e não grava', () => {
    gravar(storeComDadosFicticio())
    render(<MeusDados />)

    digitarTeclaATecla(screen.getByLabelText('Juros por mês de atraso (%)'), '1,555')

    expect(
      screen.getByText('Use só números, com vírgula se precisar, como 1,5.'),
    ).toBeInTheDocument()
    expect(obterSnapshot().padroes?.jurosMesPercentual).toBe(padroesFicticio().jurosMesPercentual)
  })

  it.each(['multa', 'juros'] as const)(
    '%s "1 5" (espaço no lugar da vírgula) mostra o erro e não grava 15',
    (qual) => {
      gravar(storeComDadosFicticio())
      render(<MeusDados />)
      const rotulo = qual === 'multa' ? 'Multa por atraso (%)' : 'Juros por mês de atraso (%)'

      digitarTeclaATecla(screen.getByLabelText(rotulo), '1 5')

      expect(
        screen.getByText('Use só números, com vírgula se precisar, como 1,5.'),
      ).toBeInTheDocument()
      expect(obterSnapshot().padroes).toEqual(padroesFicticio())
    },
  )

  it.each(['%', '   '])(
    'percentual só com "%s" é campo vazio: pede para preencher e não grava',
    (texto) => {
      gravar(storeComDadosFicticio())
      render(<MeusDados />)

      digitarTeclaATecla(screen.getByLabelText('Multa por atraso (%)'), texto)

      expect(screen.getByText('Falta preencher este campo para continuar.')).toBeInTheDocument()
      expect(screen.queryByText('Digite só números.')).not.toBeInTheDocument()
      expect(obterSnapshot().padroes).toEqual(padroesFicticio())
    },
  )

  it('percentual salvo com fração aparece com vírgula no campo', () => {
    gravar({
      ...storeComDadosFicticio(),
      padroes: { ...padroesFicticio(), jurosMesPercentual: 0.5 },
    })
    render(<MeusDados />)
    expect(screen.getByLabelText('Juros por mês de atraso (%)')).toHaveValue('0,5')
  })

  it('nome do dono, chave Pix e endereço quebram a linha (multilinha) com letra grande', () => {
    gravar(storeComDadosFicticio())
    render(<MeusDados />)
    const areaDeTexto = (rotulo: string, seletor?: string) =>
      expect(
        screen.getByLabelText(rotulo, seletor ? { selector: seletor } : undefined),
      ).toBeInstanceOf(HTMLTextAreaElement)
    areaDeTexto('Nome completo')
    areaDeTexto('Chave Pix')
    areaDeTexto('Rua')
    areaDeTexto('Complemento')
    areaDeTexto('Bairro')
    areaDeTexto('Cidade', '#endereco-donos-cidade')
    areaDeTexto('Cidade onde o contrato é assinado')
  })

  it('"Condições padrão" grava padroes no Store quando completo', () => {
    gravar({ ...storeVazio(), meusDados: meusDadosFicticio() })
    render(<MeusDados />)

    const padroes = preencherCondicoesPadrao()

    expect(obterSnapshot().padroes).toEqual(padroes)
  })

  it('cadastro novo: regras de animais e veículo começam em "Não incluir" e salvam assim', () => {
    gravar({ ...storeVazio(), meusDados: meusDadosFicticio() })
    render(<MeusDados />)
    for (const rotulo of [
      'Incluir regra sobre animais?',
      'Incluir regra sobre veículo de visitante?',
    ]) {
      const grupo = screen.getByRole('radiogroup', { name: rotulo })
      expect(within(grupo).getByRole('radio', { name: 'Não incluir' })).toHaveAttribute(
        'aria-checked',
        'true',
      )
      expect(
        within(grupo)
          .getAllByRole('radio')
          .map((r) => r.textContent),
      ).toEqual(['Não incluir', 'Proibir', 'Permitir'])
    }

    const padroes = preencherCondicoesPadrao()
    fireEvent.click(
      within(screen.getByRole('radiogroup', { name: 'Incluir regra sobre animais?' })).getByRole(
        'radio',
        { name: 'Não incluir' },
      ),
    )
    fireEvent.click(
      within(
        screen.getByRole('radiogroup', { name: 'Incluir regra sobre veículo de visitante?' }),
      ).getByRole('radio', { name: 'Permitir' }),
    )
    expect(obterSnapshot().padroes).toEqual({
      ...padroes,
      animais: 'nao-mencionar',
      veiculoVisitante: 'permitido',
    })
  })

  it.each([
    [true, false, 'Permitir', 'Proibir'],
    [false, true, 'Proibir', 'Permitir'],
    [null, undefined, 'Não incluir', 'Não incluir'],
  ])(
    'rascunho de digitação da v1 (animais %s, veículo %s) volta com a escolha antiga',
    (animaisPermitidos, veiculoVisitantePermitido, marcadoAnimais, marcadoVeiculo) => {
      gravar({ ...storeVazio(), meusDados: meusDadosFicticio() })
      localStorage.setItem(
        'contratos-aluguel.v1.rascunho-formulario.padroes',
        JSON.stringify({ prazoMeses: '12', animaisPermitidos, veiculoVisitantePermitido }),
      )
      render(<MeusDados />)
      const marcado = (rotulo: string) =>
        within(screen.getByRole('radiogroup', { name: rotulo })).getByRole('radio', {
          checked: true,
        })
      expect(marcado('Incluir regra sobre animais?')).toHaveTextContent(marcadoAnimais)
      expect(marcado('Incluir regra sobre veículo de visitante?')).toHaveTextContent(marcadoVeiculo)
      expect(screen.getByLabelText('Prazo do contrato (meses)')).toHaveValue(12)
    },
  )

  it('mudar um padrão aqui não altera contrato nenhum do histórico (snapshot antigo intocado)', () => {
    const store = storeComDadosFicticio()
    gravar(store)
    const contratoAntesDaEdicao = obterSnapshot().contratos[0]
    render(<MeusDados />)

    fireEvent.change(screen.getByLabelText('Prazo do contrato (meses)'), {
      target: { value: '24' },
    })
    fireEvent.blur(screen.getByLabelText('Prazo do contrato (meses)'))

    // "Prazo do contrato (meses)" por si só não torna `padroes` completo de novo (falta validar
    // o resto do mesmo jeito) — mas o que já estava salvo em `contratos` nunca é tocado por essa
    // tela, completo ou não: `ContratoGerado.dados` é cópia própria, nunca referência a `Padroes`.
    expect(obterSnapshot().contratos[0]).toEqual(contratoAntesDaEdicao)
  })

  it('"Voltar para o início" sempre visível no topo', () => {
    gravar(storeComDadosFicticio())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<MeusDados />)
    fireEvent.click(screen.getByRole('button', { name: 'Voltar para o início' }))
    expect(espiao).toHaveBeenCalledWith('home')
  })

  it('primeiro preenchimento guiado: completar os dois documentos navega para "imoveis"', () => {
    gravar(storeVazio())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<MeusDados />)

    preencherLocador1(CPF_SEGUNDO_LOCADOR, 'João Fictício')
    preencherRecebimentoPix('chave@ficticia.br')

    expect(obterSnapshot().meusDados).not.toBeNull()
    expect(espiao).not.toHaveBeenCalledWith('imoveis')

    preencherCondicoesPadrao()

    expect(espiao).toHaveBeenCalledWith('imoveis')
  })

  it('editar quem já tinha os dois documentos não navega para "imoveis" ao salvar de novo', () => {
    gravar(storeComDadosFicticio())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<MeusDados />)

    fireEvent.change(screen.getByLabelText('Profissão'), { target: { value: 'Advogada' } })
    fireEvent.blur(screen.getByLabelText('Profissão'))

    expect(obterSnapshot().meusDados?.locadores[0].profissao).toBe('Advogada')
    expect(espiao).not.toHaveBeenCalledWith('imoveis')
  })
})

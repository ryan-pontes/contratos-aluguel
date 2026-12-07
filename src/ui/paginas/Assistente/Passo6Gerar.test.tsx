import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import Passo6Gerar from './Passo6Gerar'
import { templateVersion } from '../../../conteudo/contrato-residencial'
import { gravar, obterSnapshot, reiniciarCacheParaTestes } from '../../../armazenamento/store'
import type { Rascunho } from '../../../armazenamento/esquema'
import {
  CPF_INQUILINO,
  contratoDadosFicticio,
  imovelFicticio,
  meusDadosFicticio,
  padroesFicticio,
  pessoaFicticia,
  storeComDadosFicticio,
} from '../../../armazenamento/fixtures.test-helpers'
import * as navegacao from '../../navegacao'
import * as impressao from '../../../plataforma/impressao'
import { nomeDoArquivoDoContrato } from '../../../plataforma/impressao'
import { construirPatchImovel } from './patchImovel'
import {
  reiniciarLembreteDeCopiaParaTestes,
  marcarLembreteDeCopiaComoVisto,
} from '../../lembreteCopiaVisita'
import { baixarArquivo } from '../../baixarArquivo'
import { lerUltimaCopia } from '../../ultimaCopia'
import { iniciarRascunhoDoHistorico } from '../../useStore'

vi.mock('../../baixarArquivo', () => ({ baixarArquivo: vi.fn() }))

// App Android: `ehAppNativo` controlável e plugins do Capacitor falsos para o "Compartilhar".
const plataforma = vi.hoisted(() => ({ nativo: false, share: vi.fn() }))
vi.mock('../../../plataforma/nativo', () => ({ ehAppNativo: () => plataforma.nativo }))
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: {
    rmdir: () => Promise.resolve(),
    writeFile: () => Promise.resolve({ uri: 'file:///cache/copias/copia.json' }),
  },
}))
vi.mock('@capacitor/share', () => ({ Share: { share: plataforma.share } }))

function dadosCompletos(overrides: Partial<Rascunho['dados']> = {}): Rascunho['dados'] {
  const imovel = imovelFicticio()
  return {
    ...construirPatchImovel(imovel, padroesFicticio(), meusDadosFicticio()),
    // No fluxo real, `meusDados` só entra no rascunho quando o Passo 5 avança para o Passo 6
    // (`Passo5Conferir.tsx`, `avancarPasso(store, 6, { meusDados: ... })`) — reproduzido aqui
    // porque o fixture monta o rascunho direto no passo 6, sem passar pelo Passo 5.
    meusDados: meusDadosFicticio(),
    inquilino: pessoaFicticia(CPF_INQUILINO, { nome: 'João Lima Fictício', genero: 'm' }),
    dataInicio: { ano: 2026, mes: 3, dia: 1 },
    garantia: { tipo: 'caucao', valorCentavos: 200000 },
    testemunhas: [],
    ...overrides,
  }
}

function storeNoPasso6(overrides: Partial<Rascunho['dados']> = {}) {
  return {
    ...storeComDadosFicticio(),
    contratos: [],
    rascunho: { passoAtual: 6, dados: dadosCompletos(overrides) },
  }
}

beforeEach(() => {
  plataforma.nativo = false
  plataforma.share.mockReset().mockResolvedValue({ activityType: 'com.google.android.gm' })
  localStorage.clear()
  reiniciarCacheParaTestes()
  reiniciarLembreteDeCopiaParaTestes()
  history.replaceState(null, '', '#')
  vi.stubGlobal('print', vi.fn())
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Passo6Gerar', () => {
  it('rascunho sem inquilino: redireciona para o passo 2', () => {
    gravar({
      ...storeComDadosFicticio(),
      contratos: [],
      rascunho: { passoAtual: 6, dados: { imovel: imovelFicticio() } },
    })
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo6Gerar />)
    expect(espiao).toHaveBeenCalledWith('contrato/inquilino')
  })

  it('caução acima do teto legal (editada por fora): volta para a conferência', () => {
    gravar(storeNoPasso6({ garantia: { tipo: 'caucao', valorCentavos: 5000000 } }))
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo6Gerar />)
    expect(espiao).toHaveBeenCalledWith('contrato/conferir')
  })

  it('preparar: mostra "Passo 6 de 6", sai com confirmação e volta para a conferência', () => {
    gravar(storeNoPasso6())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo6Gerar />)
    expect(screen.getByText('Passo 6 de 6 — Gerar')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sair sem terminar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Voltar para o início' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(espiao).toHaveBeenCalledWith('contrato/conferir')
  })

  it('instruções de impressão valem no celular: "Toque em", sem "computador" nem "clique"', () => {
    gravar(storeNoPasso6())
    const { container } = render(<Passo6Gerar />)
    const texto = container.querySelector('main')!.textContent ?? ''
    expect(texto).toContain('Toque em Abrir impressão.')
    expect(texto).toContain('Salvar como PDF')
    expect(texto).not.toMatch(/computador|clique/i)
  })

  it('"Abrir impressão" chama window.print e mostra "Deu tudo certo?"', async () => {
    gravar(storeNoPasso6())
    render(<Passo6Gerar />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Preparar para imprimir' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))

    expect(window.print).toHaveBeenCalledTimes(1)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Deu tudo certo?' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sim, terminei' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Quero tentar de novo' })).toBeInTheDocument()
  })

  it('"Abrir impressão" sugere o nome "Contrato - <inquilino> - <data de hoje>" para o PDF', async () => {
    const espiao = vi.spyOn(impressao, 'abrirImpressao').mockResolvedValue(undefined)
    gravar(storeNoPasso6())
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    expect(espiao).toHaveBeenCalledWith(nomeDoArquivoDoContrato('João Lima Fictício', new Date()))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Deu tudo certo?' }),
    ).toBeInTheDocument()
  })

  it('se o diálogo de impressão nem abrir, pergunta "Deu tudo certo?" do mesmo jeito', async () => {
    vi.spyOn(impressao, 'abrirImpressao').mockRejectedValue(new Error('sem PrintManager'))
    gravar(storeNoPasso6())
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    expect(await screen.findByRole('button', { name: 'Quero tentar de novo' })).toBeInTheDocument()
  })

  it('o contrato que vai para a impressão não leva o crédito nem a versão do rodapé', () => {
    gravar(storeNoPasso6())
    const { container } = render(<Passo6Gerar />)

    // Só o bloco `print:block` aparece no papel; a tela (com o `Layout` e o rodapé) fica em
    // `print:hidden`.
    const impresso = container.querySelector('.print\\:block')
    expect(impresso).not.toBeNull()
    expect(impresso).toHaveTextContent(/CONTRATO/i)
    expect(impresso).not.toHaveTextContent(/nodechat/i)
    expect(impresso).not.toHaveTextContent(/Modelo do contrato v/)
    expect(impresso?.querySelector('a')).toBeNull()

    const credito = screen.getByRole('link', { name: /Desenvolvido por nodechat/ })
    expect(credito.closest('.print\\:hidden')).not.toBeNull()
  })

  it('"Quero tentar de novo" chama window.print outra vez e permanece em "Deu tudo certo?"', async () => {
    gravar(storeNoPasso6())
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Quero tentar de novo' }))
    await waitFor(() => expect(window.print).toHaveBeenCalledTimes(2))
    expect(screen.getByRole('heading', { level: 1, name: 'Deu tudo certo?' })).toBeInTheDocument()
  })

  it('"Sim, terminei" grava o snapshot, descarta o rascunho e mostra "Contrato gerado"', async () => {
    gravar(storeNoPasso6())
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, terminei' }))

    expect(screen.getByRole('heading', { level: 1, name: 'Contrato gerado' })).toBeInTheDocument()
    expect(
      screen.getByText('Contrato de João Lima Fictício pronto e salvo neste aparelho.'),
    ).toBeInTheDocument()

    const snapshot = obterSnapshot()
    expect(snapshot.contratos).toHaveLength(1)
    expect(snapshot.contratos[0].dados.inquilino.nome).toBe('João Lima Fictício')
    expect(snapshot.contratos[0].templateVersion).toBe(templateVersion)
    expect(snapshot.rascunho).toBeNull()
  })

  it('não redireciona para fora da tela "Contrato gerado" depois do rascunho ser descartado', async () => {
    gravar(storeNoPasso6())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, terminei' }))
    expect(espiao).not.toHaveBeenCalledWith('contrato/imovel')
    expect(screen.getByRole('heading', { level: 1, name: 'Contrato gerado' })).toBeInTheDocument()
  })

  it('snapshot gravado é imutável a mudanças posteriores no imóvel usado para montá-lo', async () => {
    const imovelOriginal = imovelFicticio()
    gravar({
      ...storeComDadosFicticio(),
      contratos: [],
      rascunho: {
        passoAtual: 6,
        dados: {
          ...construirPatchImovel(imovelOriginal, padroesFicticio(), meusDadosFicticio()),
          meusDados: meusDadosFicticio(),
          inquilino: pessoaFicticia(CPF_INQUILINO, { nome: 'João Lima Fictício', genero: 'm' }),
          dataInicio: { ano: 2026, mes: 3, dia: 1 },
          garantia: { tipo: 'caucao', valorCentavos: 200000 },
          testemunhas: [],
        },
      },
    })
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, terminei' }))

    // Mesma referência de objeto usada para montar o rascunho — mutá-la depois de gerado não
    // pode mudar o snapshot já gravado (RF-07: "renovar/duplicar partem do snapshot", não de
    // uma referência viva a `Padroes`/`Imovel`).
    imovelOriginal.apelido = 'Mudou depois de gerar'
    expect(obterSnapshot().contratos[0].dados.imovel.apelido).not.toBe('Mudou depois de gerar')
    expect(obterSnapshot().contratos[0].dados.imovel.apelido).toBe('Kitnet 3')
  })

  it('lembrete de cópia de segurança aparece na primeira vez e some ao "Depois eu guardo"', async () => {
    gravar(storeNoPasso6())
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, terminei' }))

    expect(
      screen.getByText(/Contrato salvo neste aparelho\. Para não perder seus dados/),
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Depois eu guardo' }))
    expect(
      screen.queryByText(/Contrato salvo neste aparelho\. Para não perder seus dados/),
    ).not.toBeInTheDocument()
  })

  it('lembrete de cópia fala do celular e do computador', async () => {
    gravar(storeNoPasso6())
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, terminei' }))
    expect(
      screen.getByText(/se o celular ou o computador tiver algum problema, guarde uma cópia/),
    ).toBeInTheDocument()
  })

  it('lembrete não aparece de novo na mesma visita (já visto)', async () => {
    marcarLembreteDeCopiaComoVisto()
    gravar(storeNoPasso6())
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, terminei' }))
    expect(
      screen.queryByText(/Contrato salvo neste aparelho\. Para não perder seus dados/),
    ).not.toBeInTheDocument()
  })

  it('"Guardar cópia agora" baixa a cópia e esconde o lembrete', async () => {
    gravar(storeNoPasso6())
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, terminei' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia agora' }))
    expect(baixarArquivo).toHaveBeenCalledTimes(1)
    await waitFor(() =>
      expect(
        screen.queryByText(/Contrato salvo neste aparelho\. Para não perder seus dados/),
      ).not.toBeInTheDocument(),
    )
  })

  it('mostra a orientação gov.br e os botões finais', async () => {
    gravar(storeNoPasso6())
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, terminei' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
    expect(screen.getByRole('button', { name: 'Ver no histórico' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Voltar para o início' })).toBeInTheDocument()
  })

  it('"Ver no histórico" navega para o histórico', async () => {
    gravar(storeNoPasso6())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, terminei' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ver no histórico' }))
    expect(espiao).toHaveBeenCalledWith('historico')
  })
})

describe('Passo6Gerar — contrato sem data de assinatura', () => {
  function textoImpresso(container: HTMLElement): string {
    return container.querySelector('.print\\:block')?.textContent ?? ''
  }

  it('rascunho sem data: gera sem bloquear e sai com as lacunas para a data', async () => {
    gravar(storeNoPasso6())
    const espiao = vi.spyOn(navegacao, 'navegarPara')
    const { container } = render(<Passo6Gerar />)
    expect(espiao).not.toHaveBeenCalled()
    expect(textoImpresso(container)).toContain('Cidade Fictícia, _____\u00a0de\u00a0')

    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, terminei' }))
    expect(obterSnapshot().contratos[0].dados).not.toHaveProperty('dataAssinatura')
  })

  it('rascunho importado com data antiga: a data não vai para o papel nem para o snapshot', async () => {
    gravar(storeNoPasso6({ dataAssinatura: { ano: 2026, mes: 11, dia: 23 } }))
    const { container } = render(<Passo6Gerar />)
    expect(textoImpresso(container)).not.toContain('23 de novembro de 2026')
    expect(textoImpresso(container)).toContain('_____\u00a0de\u00a0')

    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, terminei' }))
    expect(obterSnapshot().contratos[0].dados).not.toHaveProperty('dataAssinatura')
  })

  it('Renovar/Duplicar não levam a data do contrato de origem para o rascunho', () => {
    gravar({ ...storeComDadosFicticio(), contratos: [], rascunho: null })
    iniciarRascunhoDoHistorico(obterSnapshot(), contratoDadosFicticio(), 3)
    expect(obterSnapshot().rascunho?.dados).not.toHaveProperty('dataAssinatura')
  })
})

describe('Passo6Gerar — lembrete de cópia no app Android', () => {
  /** Chega em "Contrato gerado" no caminho web e só então liga o app (a impressão não importa
   * aqui). */
  async function chegarAoLembrete(): Promise<void> {
    gravar(storeNoPasso6())
    render(<Passo6Gerar />)
    fireEvent.click(screen.getByRole('button', { name: 'Abrir impressão' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, terminei' }))
    plataforma.nativo = true
  }

  const LEMBRETE = /Contrato salvo neste aparelho\. Para não perder seus dados/

  it('"Guardar cópia agora" abre o compartilhar e pergunta se chegou, sem gravar ainda', async () => {
    await chegarAoLembrete()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia agora' }))

    expect(await screen.findByText('A cópia chegou onde você mandou?')).toBeInTheDocument()
    expect(plataforma.share).toHaveBeenCalledTimes(1)
    expect(baixarArquivo).not.toHaveBeenCalled()
    expect(lerUltimaCopia()).toBeNull()
    expect(screen.getByText(LEMBRETE)).toBeInTheDocument()
  })

  it('"Sim, chegou" grava a data da cópia e esconde o lembrete', async () => {
    await chegarAoLembrete()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia agora' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, chegou' }))

    expect(lerUltimaCopia()).not.toBeNull()
    expect(screen.queryByText(LEMBRETE)).not.toBeInTheDocument()
  })

  it('"Não, tentar de novo" abre o compartilhar outra vez e continua sem gravar', async () => {
    await chegarAoLembrete()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia agora' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Não, tentar de novo' }))

    await waitFor(() => expect(plataforma.share).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('A cópia chegou onde você mandou?')).toBeInTheDocument()
    expect(lerUltimaCopia()).toBeNull()
  })

  it('"Não, tentar de novo" que falha mostra o erro e sai da pergunta: sem "Sim, chegou"', async () => {
    await chegarAoLembrete()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia agora' }))
    const tentarDeNovo = await screen.findByRole('button', { name: 'Não, tentar de novo' })
    // A segunda tentativa falha (o compartilhar não abre).
    plataforma.share.mockRejectedValueOnce(new Error('No Activity found to handle Intent'))
    fireEvent.click(tentarDeNovo)

    expect(
      await screen.findByText('Não foi possível guardar a cópia agora. Tente de novo.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sim, chegou' })).not.toBeInTheDocument()
    expect(screen.queryByText('A cópia chegou onde você mandou?')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar cópia agora' })).toBeInTheDocument()
    expect(lerUltimaCopia()).toBeNull()
  })

  it('fechar o compartilhar sem escolher nada não grava nem pergunta; o lembrete fica', async () => {
    plataforma.share.mockRejectedValue(new Error('Share canceled'))
    await chegarAoLembrete()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia agora' }))

    await waitFor(() => expect(plataforma.share).toHaveBeenCalledTimes(1))
    expect(lerUltimaCopia()).toBeNull()
    expect(screen.queryByText('A cópia chegou onde você mandou?')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Guardar cópia agora' })).toBeInTheDocument()
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import CopiaDeSeguranca from './CopiaDeSeguranca'
import { exportar } from '../../../armazenamento/backup'
import * as backup from '../../../armazenamento/backup'
import {
  GravacaoIndisponivel,
  obterSnapshot,
  reiniciarCacheParaTestes,
} from '../../../armazenamento/store'
import { storeVazio } from '../../../armazenamento/esquema'
import { storeComDadosFicticio } from '../../../armazenamento/fixtures.test-helpers'
import { lerUltimaCopia } from '../../ultimaCopia'
import { baixarArquivo } from '../../baixarArquivo'

vi.mock('../../baixarArquivo', () => ({ baixarArquivo: vi.fn() }))

// Web × app Android: `ehAppNativo` controlável e plugins do Capacitor falsos (só o caminho do
// app os usa).
const plataforma = vi.hoisted(() => ({
  nativo: false,
  writeFile: vi.fn(),
  share: vi.fn(),
}))
vi.mock('../../../plataforma/nativo', () => ({ ehAppNativo: () => plataforma.nativo }))
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: { rmdir: () => Promise.resolve(), writeFile: plataforma.writeFile },
}))
vi.mock('@capacitor/share', () => ({ Share: { share: plataforma.share } }))

function arquivoDeTexto(texto: string, nome = 'copia.json'): File {
  return new File([texto], nome, { type: 'application/json' })
}

beforeEach(() => {
  localStorage.clear()
  reiniciarCacheParaTestes()
  plataforma.nativo = false
  plataforma.writeFile.mockReset().mockResolvedValue({ uri: 'file:///cache/copias/copia.json' })
  plataforma.share.mockReset().mockResolvedValue({ activityType: 'com.whatsapp' })
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('CopiaDeSeguranca — guardar', () => {
  it('"Guardar cópia de segurança" baixa o envelope correto e registra a data da cópia', async () => {
    const store = storeComDadosFicticio()
    backup.confirmarImportacao(store)

    render(<CopiaDeSeguranca />)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia de segurança' }))

    expect(baixarArquivo).toHaveBeenCalledTimes(1)
    const [conteudo, nomeArquivo, tipo] = (baixarArquivo as ReturnType<typeof vi.fn>).mock
      .calls[0] as [string, string, string]

    const envelope = JSON.parse(conteudo) as ReturnType<typeof exportar>
    expect(envelope.app).toBe('contratos-aluguel')
    expect(envelope.tipo).toBe('backup')
    expect(envelope.schemaVersion).toBe(store.schemaVersion)
    expect(envelope.dados).toEqual(store)
    expect(nomeArquivo).toMatch(/^contratos-aluguel-copia-\d{4}-\d{2}-\d{2}\.json$/)
    expect(tipo).toBe('application/json')

    expect(await screen.findByText('Cópia de segurança baixada.')).toBeInTheDocument()
    expect(lerUltimaCopia()).not.toBeNull()
    expect(
      screen.getByText(/Última cópia guardada em \d{2}\/\d{2}\/\d{4} às \d{2}:\d{2}\./),
    ).toBeInTheDocument()
  })

  it('antes de qualquer cópia, mostra "Você ainda não guardou nenhuma cópia."', () => {
    render(<CopiaDeSeguranca />)
    expect(screen.getByText('Você ainda não guardou nenhuma cópia.')).toBeInTheDocument()
  })

  it('mostra o texto de ajuda literal de UX.md §9', () => {
    render(<CopiaDeSeguranca />)
    expect(
      screen.getByText(
        'Depois de baixar, envie este arquivo para o seu e-mail ou copie para um pendrive. Ele fica só neste aparelho, e se o aparelho tiver algum problema, você perde essa cópia também. O arquivo tem os seus documentos e os dos inquilinos: guarde como guardaria o contrato em papel e não envie para outras pessoas.',
      ),
    ).toBeInTheDocument()
  })
})

describe('CopiaDeSeguranca — guardar no app Android', () => {
  beforeEach(() => {
    plataforma.nativo = true
  })

  it('texto de ajuda fala do compartilhar, não de baixar nem de pendrive', () => {
    render(<CopiaDeSeguranca />)
    expect(
      screen.getByText(/Ao tocar, o celular pergunta para onde mandar o arquivo/),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Depois de baixar/)).not.toBeInTheDocument()
  })

  it('"Guardar cópia de segurança" abre o compartilhar com o envelope e pergunta se chegou, sem gravar ainda', async () => {
    const store = storeComDadosFicticio()
    backup.confirmarImportacao(store)
    render(<CopiaDeSeguranca />)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia de segurança' }))

    expect(await screen.findByText('A cópia chegou onde você mandou?')).toBeInTheDocument()
    expect(baixarArquivo).not.toHaveBeenCalled()
    const { data, path } = plataforma.writeFile.mock.calls[0][0] as { data: string; path: string }
    expect((JSON.parse(data) as ReturnType<typeof exportar>).dados).toEqual(store)
    expect(path).toMatch(/^copias\/contratos-aluguel-copia-\d{4}-\d{2}-\d{2}\.json$/)
    expect(plataforma.share).toHaveBeenCalledTimes(1)
    // Escolher um app no compartilhar não prova que a cópia chegou.
    expect(lerUltimaCopia()).toBeNull()
    expect(screen.queryByText('Cópia de segurança enviada.')).not.toBeInTheDocument()
  })

  it('"Sim, chegou" grava a data da cópia e mostra o sucesso', async () => {
    render(<CopiaDeSeguranca />)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia de segurança' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Sim, chegou' }))

    expect(screen.getByText('Cópia de segurança enviada.')).toBeInTheDocument()
    expect(lerUltimaCopia()).not.toBeNull()
    expect(screen.getByText(/Última cópia guardada em/)).toBeInTheDocument()
    expect(screen.queryByText('A cópia chegou onde você mandou?')).not.toBeInTheDocument()
  })

  it('"Não, tentar de novo" abre o compartilhar outra vez e continua sem gravar', async () => {
    render(<CopiaDeSeguranca />)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia de segurança' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Não, tentar de novo' }))

    await waitFor(() => expect(plataforma.share).toHaveBeenCalledTimes(2))
    expect(await screen.findByText('A cópia chegou onde você mandou?')).toBeInTheDocument()
    expect(lerUltimaCopia()).toBeNull()
  })

  it('"Não, tentar de novo" que falha mostra o erro e sai da pergunta: sem "Sim, chegou"', async () => {
    render(<CopiaDeSeguranca />)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia de segurança' }))
    const tentarDeNovo = await screen.findByRole('button', { name: 'Não, tentar de novo' })
    // A segunda tentativa falha (o compartilhar não abre).
    plataforma.share.mockRejectedValueOnce(new Error('No Activity found to handle Intent'))
    fireEvent.click(tentarDeNovo)

    expect(
      await screen.findByText('Não foi possível guardar a cópia agora. Tente de novo.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sim, chegou' })).not.toBeInTheDocument()
    expect(screen.queryByText('A cópia chegou onde você mandou?')).not.toBeInTheDocument()
    expect(lerUltimaCopia()).toBeNull()
  })

  it('fechar o compartilhar sem escolher nada não grava nem pergunta', async () => {
    plataforma.share.mockRejectedValue(new Error('Share canceled'))
    render(<CopiaDeSeguranca />)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia de segurança' }))

    await waitFor(() => expect(plataforma.share).toHaveBeenCalledTimes(1))
    expect(lerUltimaCopia()).toBeNull()
    expect(screen.getByText('Você ainda não guardou nenhuma cópia.')).toBeInTheDocument()
    expect(screen.queryByText('A cópia chegou onde você mandou?')).not.toBeInTheDocument()
    expect(screen.queryByText('Cópia de segurança enviada.')).not.toBeInTheDocument()
  })

  it('falha ao gravar o arquivo mostra mensagem sem termo técnico', async () => {
    plataforma.writeFile.mockRejectedValue(new Error('ENOSPC'))
    render(<CopiaDeSeguranca />)
    fireEvent.click(screen.getByRole('button', { name: 'Guardar cópia de segurança' }))

    expect(
      await screen.findByText('Não foi possível guardar a cópia agora. Tente de novo.'),
    ).toBeInTheDocument()
    expect(lerUltimaCopia()).toBeNull()
  })
})

describe('CopiaDeSeguranca — trazer de volta', () => {
  it('arquivo inválido mostra a mensagem literal de UX.md §10 e não altera o Store', async () => {
    const storeOriginal = storeComDadosFicticio()
    backup.confirmarImportacao(storeOriginal)
    const arquivo = arquivoDeTexto('isto não é um JSON de cópia de segurança')

    render(<CopiaDeSeguranca />)
    const input = screen.getByLabelText('Arquivo de cópia de segurança')
    fireEvent.change(input, { target: { files: [arquivo] } })

    await waitFor(() =>
      expect(
        screen.getByText(
          'Esse arquivo não parece ser uma cópia deste site. Confira se escolheu o arquivo certo (termina em .json) e tente de novo.',
        ),
      ).toBeInTheDocument(),
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(obterSnapshot()).toEqual(storeOriginal)
  })

  it('arquivo grande demais mostra a mensagem correspondente, sem alterar o Store', async () => {
    const storeOriginal = storeComDadosFicticio()
    backup.confirmarImportacao(storeOriginal)
    const arquivoGrande = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'grande.json', {
      type: 'application/json',
    })

    render(<CopiaDeSeguranca />)
    const input = screen.getByLabelText('Arquivo de cópia de segurança')
    fireEvent.change(input, { target: { files: [arquivoGrande] } })

    await waitFor(() =>
      expect(
        screen.getByText(/Esse arquivo é grande demais para ser uma cópia deste site/),
      ).toBeInTheDocument(),
    )
    expect(obterSnapshot()).toEqual(storeOriginal)
  })

  it('arquivo válido mostra o resumo e pede confirmação antes de substituir — nada muda antes disso', async () => {
    const storeAtual = storeComDadosFicticio()
    backup.confirmarImportacao(storeAtual)

    const storeNoArquivo = { ...storeVazio(), rascunho: null }
    const arquivo = arquivoDeTexto(JSON.stringify(exportar(storeNoArquivo)))

    render(<CopiaDeSeguranca />)
    const input = screen.getByLabelText('Arquivo de cópia de segurança')
    fireEvent.change(input, { target: { files: [arquivo] } })

    await waitFor(() =>
      expect(
        screen.getByText(
          'Trazer esta cópia vai substituir tudo o que está aqui agora (imóveis, contratos, configurações). Quer continuar?',
        ),
      ).toBeInTheDocument(),
    )
    // Resumo do arquivo trazido (store vazio: 0 donos, 0 imóveis, 0 contratos).
    expect(screen.getByText(/0 donos, 0 imóveis e 0 contratos/)).toBeInTheDocument()
    // Nada foi alterado ainda — o Store de verdade continua o atual.
    expect(obterSnapshot()).toEqual(storeAtual)
  })

  it('resumo singular: "1 dono, 1 imóvel e 1 contrato"', async () => {
    backup.confirmarImportacao(storeVazio())
    const arquivo = arquivoDeTexto(JSON.stringify(exportar(storeComDadosFicticio())))

    render(<CopiaDeSeguranca />)
    fireEvent.change(screen.getByLabelText('Arquivo de cópia de segurança'), {
      target: { files: [arquivo] },
    })

    await waitFor(() =>
      expect(screen.getByText(/1 dono, 1 imóvel e 1 contrato, feito em/)).toBeInTheDocument(),
    )
  })

  it('cancelar a confirmação não altera o Store', async () => {
    const storeAtual = storeComDadosFicticio()
    backup.confirmarImportacao(storeAtual)
    const arquivo = arquivoDeTexto(JSON.stringify(exportar({ ...storeVazio(), rascunho: null })))

    render(<CopiaDeSeguranca />)
    fireEvent.change(screen.getByLabelText('Arquivo de cópia de segurança'), {
      target: { files: [arquivo] },
    })
    await waitFor(() => screen.getByRole('button', { name: 'Cancelar' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(obterSnapshot()).toEqual(storeAtual)
  })

  it('confirmar substitui o Store pelo arquivo trazido', async () => {
    backup.confirmarImportacao(storeComDadosFicticio())
    const storeNoArquivo = { ...storeVazio(), rascunho: null }
    const arquivo = arquivoDeTexto(JSON.stringify(exportar(storeNoArquivo)))

    render(<CopiaDeSeguranca />)
    fireEvent.change(screen.getByLabelText('Arquivo de cópia de segurança'), {
      target: { files: [arquivo] },
    })
    await waitFor(() => screen.getByRole('button', { name: 'Sim, substituir' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sim, substituir' }))

    await waitFor(() => expect(obterSnapshot()).toEqual(storeNoArquivo))
    expect(
      screen.getByText('Cópia trazida de volta. Seus dados foram substituídos.'),
    ).toBeInTheDocument()
  })

  it('falha ao gravar depois da confirmação mostra a mensagem sem termo técnico', async () => {
    backup.confirmarImportacao(storeComDadosFicticio())
    const arquivo = arquivoDeTexto(JSON.stringify(exportar({ ...storeVazio(), rascunho: null })))

    render(<CopiaDeSeguranca />)
    fireEvent.change(screen.getByLabelText('Arquivo de cópia de segurança'), {
      target: { files: [arquivo] },
    })
    await waitFor(() => screen.getByRole('button', { name: 'Sim, substituir' }))

    const espiao = vi
      .spyOn(backup, 'confirmarImportacao')
      .mockReturnValueOnce(new GravacaoIndisponivel())
    fireEvent.click(screen.getByRole('button', { name: 'Sim, substituir' }))

    await waitFor(() =>
      expect(
        screen.getByText('Não foi possível salvar os dados importados neste navegador.'),
      ).toBeInTheDocument(),
    )
    expect(espiao).toHaveBeenCalled()
  })
})

describe('CopiaDeSeguranca — integração (RF-09)', () => {
  it('exportar → zerar localStorage (simula limpeza do navegador) → importar → Store idêntico', async () => {
    const storeOriginal = storeComDadosFicticio()
    backup.confirmarImportacao(storeOriginal)

    const envelope = exportar(obterSnapshot())
    const arquivo = arquivoDeTexto(JSON.stringify(envelope))

    // Simula o navegador apagando os dados.
    localStorage.clear()
    reiniciarCacheParaTestes()
    expect(obterSnapshot()).toEqual(storeVazio())

    render(<CopiaDeSeguranca />)
    fireEvent.change(screen.getByLabelText('Arquivo de cópia de segurança'), {
      target: { files: [arquivo] },
    })
    await waitFor(() => screen.getByRole('button', { name: 'Sim, substituir' }))
    fireEvent.click(screen.getByRole('button', { name: 'Sim, substituir' }))

    await waitFor(() => expect(obterSnapshot()).toEqual(storeOriginal))
  })
})

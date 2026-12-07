import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  nativo: false,
  baixarArquivo: vi.fn(),
  rmdir: vi.fn(),
  writeFile: vi.fn(),
  share: vi.fn(),
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => mocks.nativo },
}))
vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Encoding: { UTF8: 'utf8' },
  Filesystem: { rmdir: mocks.rmdir, writeFile: mocks.writeFile },
}))
vi.mock('@capacitor/share', () => ({ Share: { share: mocks.share } }))
vi.mock('../ui/baixarArquivo', () => ({ baixarArquivo: mocks.baixarArquivo }))

const { guardarArquivo } = await import('./guardarArquivo')

const URI = 'file:///data/user/0/com.nodechat.aluguel/cache/copias/copia.json'

beforeEach(() => {
  mocks.nativo = false
  for (const fn of [mocks.baixarArquivo, mocks.rmdir, mocks.writeFile, mocks.share]) fn.mockReset()
  mocks.rmdir.mockResolvedValue(undefined)
  mocks.writeFile.mockResolvedValue({ uri: URI })
  mocks.share.mockResolvedValue({ activityType: 'com.whatsapp' })
})

describe('guardarArquivo', () => {
  it('no site baixa o arquivo por download e não toca nos plugins nativos', async () => {
    const resultado = await guardarArquivo('{"a":1}', 'copia.json', 'application/json', 'Título')
    expect(resultado).toBe('baixado')
    expect(mocks.baixarArquivo).toHaveBeenCalledWith('{"a":1}', 'copia.json', 'application/json')
    expect(mocks.writeFile).not.toHaveBeenCalled()
    expect(mocks.share).not.toHaveBeenCalled()
  })

  it('no app Android grava no cache e abre o compartilhar com o arquivo', async () => {
    mocks.nativo = true
    const resultado = await guardarArquivo('{"a":1}', 'copia.json', 'application/json', 'Título')

    // Escolher um app no "Compartilhar" não prova que a cópia chegou: quem chama confirma.
    expect(resultado).toBe('compartilhado')
    expect(mocks.baixarArquivo).not.toHaveBeenCalled()
    expect(mocks.writeFile).toHaveBeenCalledWith({
      path: 'copias/copia.json',
      data: '{"a":1}',
      directory: 'CACHE',
      encoding: 'utf8',
      recursive: true,
    })
    expect(mocks.share).toHaveBeenCalledWith({
      title: 'Título',
      files: [URI],
      dialogTitle: 'Título',
    })
  })

  it('no app Android apaga as cópias antigas do cache antes de gravar a nova', async () => {
    mocks.nativo = true
    await guardarArquivo('x', 'copia.json', 'application/json', 'Título')
    expect(mocks.rmdir).toHaveBeenCalledWith({
      path: 'copias',
      directory: 'CACHE',
      recursive: true,
    })
    expect(mocks.rmdir.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.writeFile.mock.invocationCallOrder[0],
    )
  })

  it('primeira cópia (pasta ainda não existe): segue e grava', async () => {
    mocks.nativo = true
    mocks.rmdir.mockRejectedValue(new Error('Folder does not exist.'))
    await expect(guardarArquivo('x', 'copia.json', 'application/json', 'T')).resolves.toBe(
      'compartilhado',
    )
    expect(mocks.share).toHaveBeenCalledTimes(1)
  })

  it('pessoa fecha o compartilhar sem escolher: "cancelado", sem erro', async () => {
    mocks.nativo = true
    mocks.share.mockRejectedValue(new Error('Share canceled'))
    await expect(guardarArquivo('x', 'copia.json', 'application/json', 'T')).resolves.toBe(
      'cancelado',
    )
  })

  it('falha de verdade (gravar ou compartilhar) chega a quem chamou', async () => {
    mocks.nativo = true
    mocks.writeFile.mockRejectedValue(new Error('No space left'))
    await expect(guardarArquivo('x', 'copia.json', 'application/json', 'T')).rejects.toThrow(
      'No space left',
    )
    expect(mocks.share).not.toHaveBeenCalled()
  })
})

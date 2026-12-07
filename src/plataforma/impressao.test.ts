import { beforeEach, describe, expect, it, vi } from 'vitest'

// Capacitor mockado: `isNativePlatform` decide o caminho e `registerPlugin` devolve o plugin
// local `Impressao` falso, para conferir o que o lado web manda ao Android.
const capacitor = vi.hoisted(() => ({
  nativo: false,
  imprimir: vi.fn<(opcoes: { nomeDoArquivo: string }) => Promise<void>>(),
  registrados: [] as string[],
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: { isNativePlatform: () => capacitor.nativo },
  registerPlugin: (nome: string) => {
    capacitor.registrados.push(nome)
    return { imprimir: capacitor.imprimir }
  },
}))

const { abrirImpressao, nomeDoArquivoDoContrato } = await import('./impressao')

beforeEach(() => {
  capacitor.nativo = false
  capacitor.imprimir.mockReset()
  capacitor.imprimir.mockResolvedValue(undefined)
  vi.stubGlobal('print', vi.fn())
})

describe('abrirImpressao', () => {
  it('registra o plugin nativo com o nome que o Android usa (@CapacitorPlugin name)', () => {
    expect(capacitor.registrados).toEqual(['Impressao'])
  })

  it('no site chama window.print e não fala com o plugin nativo', async () => {
    await abrirImpressao('Contrato - Maria - 03-12-2026')
    expect(window.print).toHaveBeenCalledTimes(1)
    expect(capacitor.imprimir).not.toHaveBeenCalled()
  })

  it('no app Android abre o diálogo do sistema pelo plugin, com o nome do arquivo', async () => {
    capacitor.nativo = true
    await abrirImpressao('Contrato - Maria - 03-12-2026')
    expect(capacitor.imprimir).toHaveBeenCalledWith({
      nomeDoArquivo: 'Contrato - Maria - 03-12-2026',
    })
    expect(window.print).not.toHaveBeenCalled()
  })

  it('no app Android só resolve quando o plugin responde (diálogo fechado)', async () => {
    capacitor.nativo = true
    let fecharDialogo: () => void = () => undefined
    capacitor.imprimir.mockReturnValue(new Promise<void>((r) => (fecharDialogo = r)))
    let terminou = false
    const promessa = abrirImpressao('x').then(() => (terminou = true))
    await Promise.resolve()
    expect(terminou).toBe(false)
    fecharDialogo()
    await promessa
    expect(terminou).toBe(true)
  })

  it('no site sem window.print (jsdom, navegador antigo) não quebra', async () => {
    vi.stubGlobal('print', undefined)
    await expect(abrirImpressao('x')).resolves.toBeUndefined()
  })
})

describe('nomeDoArquivoDoContrato', () => {
  it('"Contrato - <inquilino> - <data>", com a data local em dd-mm-aaaa', () => {
    expect(nomeDoArquivoDoContrato('Maria Souza', new Date(2026, 11, 3, 23, 59))).toBe(
      'Contrato - Maria Souza - 03-12-2026',
    )
  })

  it('troca caracteres proibidos em nome de arquivo e junta espaços e quebras de linha', () => {
    expect(nomeDoArquivoDoContrato(' Ana/Paula:  "Lima"\nSilva ', new Date(2026, 0, 9))).toBe(
      'Contrato - Ana Paula Lima Silva - 09-01-2026',
    )
  })
})

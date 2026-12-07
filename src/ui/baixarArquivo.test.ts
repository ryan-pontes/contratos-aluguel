import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { baixarArquivo } from './baixarArquivo'

// jsdom não implementa `URL.createObjectURL`/`revokeObjectURL` (confirmado: lança
// "is not a function") — stub local só para este arquivo de teste.
beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:mock-url')
  URL.revokeObjectURL = vi.fn()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('baixarArquivo', () => {
  it('cria um link temporário com o nome e o blob corretos, clica e remove do DOM', () => {
    const cliqueSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click')

    baixarArquivo('{"a":1}', 'arquivo-teste.json', 'application/json')

    expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
    const blobCriado = (URL.createObjectURL as ReturnType<typeof vi.fn>).mock.calls[0][0] as Blob
    expect(blobCriado.type).toBe('application/json')
    expect(cliqueSpy).toHaveBeenCalledTimes(1)
    // O link não fica no DOM depois do clique.
    expect(document.querySelector('a[download="arquivo-teste.json"]')).not.toBeInTheDocument()
  })

  it('revoga a URL do objeto depois do clique (no próximo tick)', async () => {
    baixarArquivo('conteudo', 'nome.json', 'application/json')
    expect(URL.revokeObjectURL).not.toHaveBeenCalled()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:mock-url')
  })
})

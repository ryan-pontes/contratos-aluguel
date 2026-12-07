import { describe, expect, it } from 'vitest'
import { selecionar } from './selecionar'
import type { Conteudo } from './tipos'

type Campo = 'nome'
type Condicao = 'ligada' | 'desligada'

/**
 * Conteúdo fictício mínimo, local ao teste: exercita variante (casa/kitnet), condição de
 * cláusula, condição de parágrafo e trecho condicional inline, sem depender do conteúdo
 * real de `src/conteudo/` (que tem seus próprios testes de integração).
 */
function conteudo(): Conteudo<Campo, Condicao> {
  return {
    titulo: 'Contrato de teste',
    preambulo: [{ t: 'texto', valor: 'Preâmbulo.' }],
    localEData: [{ t: 'texto', valor: 'Local e data.' }],
    rotulosDePartes: {},
    clausulas: [
      {
        id: 'ambas',
        titulo: 'Cláusula sem variante',
        caput: [
          { t: 'texto', valor: 'Caput sempre presente, mesmo com ' },
          { t: 'condicional', condicao: 'desligada', segmentos: [{ t: 'texto', valor: 'A' }] },
          { t: 'condicional', condicao: 'ligada', segmentos: [{ t: 'texto', valor: 'B' }] },
          { t: 'texto', valor: '.' },
        ],
        paragrafos: [],
      },
      {
        id: 'so-casa',
        titulo: 'Cláusula exclusiva de casa',
        variante: 'casa',
        caput: [{ t: 'texto', valor: 'Só em casa.' }],
        paragrafos: [],
      },
      {
        id: 'so-kitnet',
        titulo: 'Cláusula exclusiva de kitnet',
        variante: 'kitnet',
        caput: [{ t: 'texto', valor: 'Só em kitnet.' }],
        paragrafos: [],
      },
      {
        id: 'condicional-ligada',
        titulo: 'Cláusula que só existe quando "ligada"',
        condicao: 'ligada',
        caput: [{ t: 'texto', valor: 'Cláusula condicional.' }],
        paragrafos: [],
      },
      {
        id: 'paragrafos',
        titulo: 'Cláusula com parágrafos condicionais',
        caput: [{ t: 'texto', valor: 'Caput.' }],
        paragrafos: [
          { condicao: 'ligada', segmentos: [{ t: 'texto', valor: 'Só quando ligada.' }] },
          { condicao: 'desligada', segmentos: [{ t: 'texto', valor: 'Só quando desligada.' }] },
          { segmentos: [{ t: 'texto', valor: 'Sempre presente.' }] },
        ],
      },
    ],
  }
}

describe('selecionar', () => {
  it('cláusula sem variante aparece em casa e em kitnet', () => {
    const casa = selecionar(conteudo(), 'casa', { ligada: true, desligada: false })
    const kitnet = selecionar(conteudo(), 'kitnet', { ligada: true, desligada: false })
    expect(casa.clausulas.map((c) => c.id)).toContain('ambas')
    expect(kitnet.clausulas.map((c) => c.id)).toContain('ambas')
  })

  it('cláusula de variante "casa" não aparece em kitnet, e vice-versa', () => {
    const casa = selecionar(conteudo(), 'casa', { ligada: true, desligada: false })
    const kitnet = selecionar(conteudo(), 'kitnet', { ligada: true, desligada: false })
    expect(casa.clausulas.map((c) => c.id)).toContain('so-casa')
    expect(casa.clausulas.map((c) => c.id)).not.toContain('so-kitnet')
    expect(kitnet.clausulas.map((c) => c.id)).toContain('so-kitnet')
    expect(kitnet.clausulas.map((c) => c.id)).not.toContain('so-casa')
  })

  it('cláusula com condição desligada é removida inteira (RF-08, renumeração sem buracos)', () => {
    const resultado = selecionar(conteudo(), 'casa', { ligada: false, desligada: false })
    expect(resultado.clausulas.map((c) => c.id)).not.toContain('condicional-ligada')
  })

  it('cláusula com condição ligada permanece', () => {
    const resultado = selecionar(conteudo(), 'casa', { ligada: true, desligada: false })
    expect(resultado.clausulas.map((c) => c.id)).toContain('condicional-ligada')
  })

  it('trecho condicional inline: só o segmento da condição ativa entra, sem a embalagem', () => {
    const resultado = selecionar(conteudo(), 'casa', { ligada: true, desligada: false })
    const ambas = resultado.clausulas.find((c) => c.id === 'ambas')!
    expect(ambas.caput).toEqual([
      { t: 'texto', valor: 'Caput sempre presente, mesmo com ' },
      { t: 'texto', valor: 'B' },
      { t: 'texto', valor: '.' },
    ])
  })

  it('parágrafo condicional: só os parágrafos cuja condição está ativa (ou sem condição) sobrevivem', () => {
    const resultado = selecionar(conteudo(), 'casa', { ligada: true, desligada: false })
    const clausula = resultado.clausulas.find((c) => c.id === 'paragrafos')!
    expect(clausula.paragrafos).toEqual([
      { segmentos: [{ t: 'texto', valor: 'Só quando ligada.' }] },
      { segmentos: [{ t: 'texto', valor: 'Sempre presente.' }] },
    ])
  })

  it('caput nunca desaparece, mesmo quando todas as condições estão desligadas', () => {
    const resultado = selecionar(conteudo(), 'casa', { ligada: false, desligada: false })
    const clausula = resultado.clausulas.find((c) => c.id === 'paragrafos')!
    expect(clausula.caput).toEqual([{ t: 'texto', valor: 'Caput.' }])
  })
})

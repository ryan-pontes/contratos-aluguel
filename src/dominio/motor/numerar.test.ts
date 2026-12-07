import { describe, expect, it } from 'vitest'
import { numerar, rotulosDeParagrafosExtras } from './numerar'
import type { ConteudoSelecionado } from './selecionar'

type Campo = 'nome'

function conteudoComTresClausulas(): ConteudoSelecionado<Campo> {
  return {
    titulo: 'Contrato de teste',
    preambulo: [],
    localEData: [],
    clausulas: [
      { id: 'a', titulo: 'Primeira', caput: [{ t: 'texto', valor: 'A' }], paragrafos: [] },
      { id: 'b', titulo: 'Segunda', caput: [{ t: 'texto', valor: 'B' }], paragrafos: [] },
      { id: 'c', titulo: 'Terceira', caput: [{ t: 'texto', valor: 'C' }], paragrafos: [] },
    ],
  }
}

describe('rotulosDeParagrafosExtras', () => {
  const casos: Array<[quantidade: number, esperado: string[]]> = [
    [0, []],
    [1, ['Parágrafo único']],
    [2, ['Parágrafo primeiro', 'Parágrafo segundo']],
    [3, ['Parágrafo primeiro', 'Parágrafo segundo', 'Parágrafo terceiro']],
  ]

  it.each(casos)('%i parágrafo(s) extra(s) → %j', (quantidade, esperado) => {
    expect(rotulosDeParagrafosExtras(quantidade)).toEqual(esperado)
  })
})

describe('numerar', () => {
  it('numera cláusulas em ordinal por extenso, por extenso, sem buracos, a partir da lista já filtrada', () => {
    const resultado = numerar(conteudoComTresClausulas())
    expect(resultado.clausulas.map((c) => c.ordinal)).toEqual(['Primeira', 'Segunda', 'Terceira'])
  })

  it('preserva id, título e caput de cada cláusula', () => {
    const resultado = numerar(conteudoComTresClausulas())
    expect(resultado.clausulas[0]).toMatchObject({
      id: 'a',
      titulo: 'Primeira',
      caput: [{ t: 'texto', valor: 'A' }],
    })
  })

  it('cláusula com 1 parágrafo extra recebe rótulo "Parágrafo único"', () => {
    const conteudo: ConteudoSelecionado<Campo> = {
      titulo: 't',
      preambulo: [],
      localEData: [],
      clausulas: [
        {
          id: 'a',
          titulo: 'X',
          caput: [],
          paragrafos: [{ segmentos: [{ t: 'texto', valor: 'único' }] }],
        },
      ],
    }
    const resultado = numerar(conteudo)
    expect(resultado.clausulas[0].paragrafos).toEqual([
      { rotulo: 'Parágrafo único', segmentos: [{ t: 'texto', valor: 'único' }] },
    ])
  })

  it('cláusula com 2 parágrafos extras recebe "Parágrafo primeiro"/"Parágrafo segundo"', () => {
    const conteudo: ConteudoSelecionado<Campo> = {
      titulo: 't',
      preambulo: [],
      localEData: [],
      clausulas: [
        {
          id: 'a',
          titulo: 'X',
          caput: [],
          paragrafos: [
            { segmentos: [{ t: 'texto', valor: '1' }] },
            { segmentos: [{ t: 'texto', valor: '2' }] },
          ],
        },
      ],
    }
    const resultado = numerar(conteudo)
    expect(resultado.clausulas[0].paragrafos.map((p) => p.rotulo)).toEqual([
      'Parágrafo primeiro',
      'Parágrafo segundo',
    ])
  })

  it('cláusula sem parágrafo extra não recebe rótulo nenhum', () => {
    const resultado = numerar(conteudoComTresClausulas())
    expect(resultado.clausulas[0].paragrafos).toEqual([])
  })
})

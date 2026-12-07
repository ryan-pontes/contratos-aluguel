import { describe, expect, it } from 'vitest'
import { resolverRefs, resolverVars } from './resolver'
import type { ConteudoNumerado } from './numerar'
import type { ConteudoSemRef } from './resolver'

type Campo = 'nome' | 'cidade'

describe('resolverRefs', () => {
  function conteudo(refPara: string): ConteudoNumerado<Campo> {
    return {
      titulo: 't',
      preambulo: [],
      localEData: [],
      clausulas: [
        { id: 'garantia', ordinal: 'Primeira', titulo: 'Da Garantia', caput: [], paragrafos: [] },
        {
          id: 'prazo',
          ordinal: 'Segunda',
          titulo: 'Do Prazo',
          caput: [
            { t: 'texto', valor: 'Nos termos da Cláusula ' },
            { t: 'ref', clausula: refPara },
            { t: 'texto', valor: '.' },
          ],
          paragrafos: [],
        },
      ],
    }
  }

  it('ref para cláusula existente vira o ordinal por extenso dela', () => {
    const resultado = resolverRefs(conteudo('garantia'))
    expect(resultado.status).toBe('ok')
    if (resultado.status === 'erro') throw new Error('esperava sucesso')
    expect(resultado.valor.clausulas[1].caput).toEqual([
      { t: 'texto', valor: 'Nos termos da Cláusula ' },
      { t: 'texto', valor: 'Primeira' },
      { t: 'texto', valor: '.' },
    ])
  })

  it('ref para cláusula excluída (não numerada por selecionar) é erro "ref-invalida"', () => {
    const resultado = resolverRefs(conteudo('fiador-inexistente'))
    expect(resultado.status).toBe('erro')
    if (resultado.status === 'ok') throw new Error('esperava falha')
    expect(resultado.erros).toEqual([
      { tipo: 'ref-invalida', clausula: 'prazo', referenciaPara: 'fiador-inexistente' },
    ])
  })

  it('ref inválida no preâmbulo usa "(preâmbulo)" como contexto do erro', () => {
    const base = conteudo('garantia')
    base.preambulo = [{ t: 'ref', clausula: 'inexistente' }]
    const resultado = resolverRefs(base)
    expect(resultado.status).toBe('erro')
    if (resultado.status === 'ok') throw new Error('esperava falha')
    expect(resultado.erros).toEqual([
      { tipo: 'ref-invalida', clausula: '(preâmbulo)', referenciaPara: 'inexistente' },
    ])
  })
})

describe('resolverVars', () => {
  function conteudo(): ConteudoSemRef<Campo> {
    return {
      titulo: 't',
      preambulo: [
        { t: 'texto', valor: 'Entre ' },
        { t: 'parte', parte: 'LOCADOR' },
        { t: 'texto', valor: ' e ' },
        { t: 'parte', parte: 'LOCATARIO' },
        { t: 'texto', valor: '.' },
      ],
      localEData: [],
      clausulas: [
        {
          id: 'objeto',
          ordinal: 'Primeira',
          titulo: 'Do Objeto',
          caput: [
            { t: 'texto', valor: 'O imóvel em ' },
            { t: 'var', campo: 'cidade' },
            { t: 'texto', valor: '.' },
          ],
          paragrafos: [],
        },
      ],
    }
  }

  const ROTULOS = { LOCADOR: 'LOCADOR(A)', LOCATARIO: 'LOCATÁRIO(A)' }

  it('var com campo preenchido vira texto com o valor', () => {
    const resultado = resolverVars(conteudo(), { cidade: 'Cidade Exemplo' }, ROTULOS)
    expect(resultado.status).toBe('ok')
    if (resultado.status === 'erro') throw new Error('esperava sucesso')
    expect(resultado.valor.resolvido.clausulas[0].caput).toEqual([
      { t: 'texto', valor: 'O imóvel em ' },
      { t: 'texto', valor: 'Cidade Exemplo' },
      { t: 'texto', valor: '.' },
    ])
  })

  it('campo ausente é erro "campo-vazio" apontando o campo', () => {
    const resultado = resolverVars(conteudo(), {}, ROTULOS)
    expect(resultado.status).toBe('erro')
    if (resultado.status === 'ok') throw new Error('esperava falha')
    expect(resultado.erros).toEqual([{ tipo: 'campo-vazio', campo: 'cidade' }])
  })

  it('campo com string vazia é erro "campo-vazio" (não um PDF com lacuna)', () => {
    const resultado = resolverVars(conteudo(), { cidade: '' }, ROTULOS)
    expect(resultado.status).toBe('erro')
    if (resultado.status === 'ok') throw new Error('esperava falha')
    expect(resultado.erros).toEqual([{ tipo: 'campo-vazio', campo: 'cidade' }])
  })

  it('parte citada vira o rótulo do catálogo e é coletada em partesCitadas', () => {
    const resultado = resolverVars(conteudo(), { cidade: 'Cidade Exemplo' }, ROTULOS)
    expect(resultado.status).toBe('ok')
    if (resultado.status === 'erro') throw new Error('esperava sucesso')
    expect(resultado.valor.resolvido.preambulo).toEqual([
      { t: 'texto', valor: 'Entre ' },
      { t: 'texto', valor: 'LOCADOR(A)' },
      { t: 'texto', valor: ' e ' },
      { t: 'texto', valor: 'LOCATÁRIO(A)' },
      { t: 'texto', valor: '.' },
    ])
    expect(resultado.valor.partesCitadas).toEqual(new Set(['LOCADOR', 'LOCATARIO']))
  })

  it('parte fora do catálogo de rótulos é erro "parte-desconhecida"', () => {
    const resultado = resolverVars(
      conteudo(),
      { cidade: 'Cidade Exemplo' },
      {
        LOCADOR: 'LOCADOR(A)',
      },
    )
    expect(resultado.status).toBe('erro')
    if (resultado.status === 'ok') throw new Error('esperava falha')
    expect(resultado.erros).toEqual([{ tipo: 'parte-desconhecida', parte: 'LOCATARIO' }])
  })
})

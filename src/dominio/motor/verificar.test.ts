import { describe, expect, it } from 'vitest'
import { gerarContrato, lintarReferenciasCondicionais, verificar } from './verificar'
import type { Clausula, Conteudo, EntradaMotor } from './tipos'

type Campo = 'endereco' | 'prazo'
type Condicao = 'temFiador'

/**
 * Conteúdo fictício local ao teste (variante ausente = ambas, 1 cláusula condicional por
 * cláusula inteira, 1 referência cruzada, 1 var, partes citadas no preâmbulo e na
 * cláusula condicional) — exercita `gerarContrato` de ponta a ponta sem depender do
 * conteúdo real de `src/conteudo/` (que tem seu próprio teste de integração).
 */
function conteudo(): Conteudo<Campo, Condicao> {
  return {
    titulo: 'Contrato de Teste',
    rotulosDePartes: {
      LOCADOR: 'LOCADOR(A)',
      LOCATARIO: 'LOCATÁRIO(A)',
      FIADOR: 'FIADOR(A)',
      TESTEMUNHA: 'TESTEMUNHA',
    },
    preambulo: [
      { t: 'texto', valor: 'Entre ' },
      { t: 'parte', parte: 'LOCADOR' },
      { t: 'texto', valor: ' e ' },
      { t: 'parte', parte: 'LOCATARIO' },
      { t: 'texto', valor: '.' },
    ],
    localEData: [{ t: 'texto', valor: 'Local e data.' }],
    clausulas: [
      {
        id: 'objeto',
        titulo: 'Do Objeto',
        caput: [
          { t: 'texto', valor: 'O imóvel em ' },
          { t: 'var', campo: 'endereco' },
          { t: 'texto', valor: '.' },
        ],
        paragrafos: [],
      },
      {
        id: 'fiador',
        titulo: 'Do Fiador',
        condicao: 'temFiador',
        caput: [
          { t: 'texto', valor: 'O fiador ' },
          { t: 'parte', parte: 'FIADOR' },
          { t: 'texto', valor: ' responde solidariamente.' },
        ],
        paragrafos: [],
      },
      {
        id: 'prazo',
        titulo: 'Do Prazo',
        caput: [
          { t: 'texto', valor: 'Prazo de ' },
          { t: 'var', campo: 'prazo' },
          { t: 'texto', valor: ' meses, nos termos da Cláusula ' },
          { t: 'ref', clausula: 'garantia' },
          { t: 'texto', valor: '.' },
        ],
        paragrafos: [],
      },
      {
        id: 'garantia',
        titulo: 'Da Garantia',
        caput: [{ t: 'texto', valor: 'Garantia conforme pactuado.' }],
        paragrafos: [],
      },
    ],
  }
}

function entradaBase(): EntradaMotor<Campo, Condicao> {
  return {
    conteudo: conteudo(),
    variante: 'casa',
    condicoes: { temFiador: true },
    campos: { endereco: 'Rua Exemplo, 1', prazo: '12' },
    partesQueAssinam: ['LOCADOR', 'LOCATARIO', 'FIADOR'],
  }
}

describe('gerarContrato', () => {
  it('AST limpo com todas as condições ativas: numera, resolve refs e vars, monta assinaturas', () => {
    const resultado = gerarContrato(entradaBase())
    expect(resultado.status).toBe('ok')
    if (resultado.status === 'erro') throw new Error('esperava sucesso')

    expect(resultado.valor.clausulas.map((c) => [c.ordinal, c.id])).toEqual([
      ['Primeira', 'objeto'],
      ['Segunda', 'fiador'],
      ['Terceira', 'prazo'],
      ['Quarta', 'garantia'],
    ])
    // referência cruzada resolvida: "garantia" é a Quarta nesta configuração (com fiador)
    expect(resultado.valor.clausulas[2].caput).toEqual([
      { t: 'texto', valor: 'Prazo de ' },
      { t: 'texto', valor: '12' },
      { t: 'texto', valor: ' meses, nos termos da Cláusula ' },
      { t: 'texto', valor: 'Quarta' },
      { t: 'texto', valor: '.' },
    ])
    expect(resultado.valor.assinaturas).toEqual([
      { parte: 'LOCADOR', rotulo: 'LOCADOR(A)' },
      { parte: 'LOCATARIO', rotulo: 'LOCATÁRIO(A)' },
      { parte: 'FIADOR', rotulo: 'FIADOR(A)' },
    ])
  })

  it('renumeração sem buracos: sem fiador, "garantia" sobe de Quarta para Terceira', () => {
    const entrada = entradaBase()
    entrada.condicoes = { temFiador: false }
    entrada.partesQueAssinam = ['LOCADOR', 'LOCATARIO']
    const resultado = gerarContrato(entrada)
    expect(resultado.status).toBe('ok')
    if (resultado.status === 'erro') throw new Error('esperava sucesso')
    expect(resultado.valor.clausulas.map((c) => c.id)).toEqual(['objeto', 'prazo', 'garantia'])
    expect(resultado.valor.clausulas[1].caput).toContainEqual({ t: 'texto', valor: 'Terceira' })
  })

  it('campo vazio (ausente) bloqueia a geração e aponta o campo', () => {
    const entrada = entradaBase()
    entrada.campos = { prazo: '12' } // "endereco" ausente
    const resultado = gerarContrato(entrada)
    expect(resultado.status).toBe('erro')
    if (resultado.status === 'ok') throw new Error('esperava falha')
    expect(resultado.erros).toContainEqual({ tipo: 'campo-vazio', campo: 'endereco' })
  })

  it('ref para cláusula excluída bloqueia a geração', () => {
    const entrada = entradaBase()
    entrada.conteudo = conteudo()
    entrada.conteudo.clausulas[2].caput[3] = { t: 'ref', clausula: 'clausula-que-nao-existe' }
    const resultado = gerarContrato(entrada)
    expect(resultado.status).toBe('erro')
    if (resultado.status === 'ok') throw new Error('esperava falha')
    expect(resultado.erros).toContainEqual({
      tipo: 'ref-invalida',
      clausula: 'prazo',
      referenciaPara: 'clausula-que-nao-existe',
    })
  })

  it('parte citada sem assinatura bloqueia a geração (fiador citado, mas não assina)', () => {
    const entrada = entradaBase()
    entrada.partesQueAssinam = ['LOCADOR', 'LOCATARIO']
    const resultado = gerarContrato(entrada)
    expect(resultado.status).toBe('erro')
    if (resultado.status === 'ok') throw new Error('esperava falha')
    expect(resultado.erros).toContainEqual({ tipo: 'parte-sem-assinatura', parte: 'FIADOR' })
  })

  it('parte que assina mas nunca é citada bloqueia a geração (vice-versa)', () => {
    const entrada = entradaBase()
    entrada.partesQueAssinam = ['LOCADOR', 'LOCATARIO', 'FIADOR', 'TESTEMUNHA']
    const resultado = gerarContrato(entrada)
    expect(resultado.status).toBe('erro')
    if (resultado.status === 'ok') throw new Error('esperava falha')
    expect(resultado.erros).toContainEqual({ tipo: 'parte-sem-citacao', parte: 'TESTEMUNHA' })
  })

  it('parte que assina mas não existe no catálogo de rótulos é erro "parte-desconhecida"', () => {
    const entrada = entradaBase()
    entrada.partesQueAssinam = ['LOCADOR', 'LOCATARIO', 'FIADOR', 'ALGUEM_FORA_DO_CATALOGO']
    const resultado = gerarContrato(entrada)
    expect(resultado.status).toBe('erro')
    if (resultado.status === 'ok') throw new Error('esperava falha')
    expect(resultado.erros).toContainEqual({
      tipo: 'parte-desconhecida',
      parte: 'ALGUEM_FORA_DO_CATALOGO',
    })
  })
})

describe('verificar (marcador residual — cinto e suspensório)', () => {
  it('texto com marcador "{{" residual bloqueia, mesmo sem var/ref no tipo', () => {
    const resultado = verificar(
      {
        titulo: 't',
        preambulo: [],
        localEData: [],
        clausulas: [
          {
            id: 'x',
            ordinal: 'Primeira',
            titulo: 'X',
            caput: [{ t: 'texto', valor: 'Valor residual: {{campo}}.' }],
            paragrafos: [],
          },
        ],
      },
      new Set(),
      [],
      {},
    )
    expect(resultado.status).toBe('erro')
    if (resultado.status === 'ok') throw new Error('esperava falha')
    expect(resultado.erros).toContainEqual({
      tipo: 'marcador-residual',
      trecho: 'Valor residual: {{campo}}.',
    })
  })
})

describe('lintarReferenciasCondicionais', () => {
  it('conteúdo fictício válido (sem violação): ref de clausula incondicional para incondicional', () => {
    const erros = lintarReferenciasCondicionais(conteudo().clausulas)
    expect(erros).toEqual([])
  })

  it('ref implicada pela condição da própria cláusula referenciadora: sem violação', () => {
    const clausulas: Clausula<Campo, Condicao>[] = [
      {
        id: 'alvo',
        titulo: 'Alvo',
        condicao: 'temFiador',
        caput: [{ t: 'texto', valor: 'Alvo condicional.' }],
        paragrafos: [],
      },
      {
        id: 'origem',
        titulo: 'Origem',
        condicao: 'temFiador',
        caput: [{ t: 'ref', clausula: 'alvo' }],
        paragrafos: [],
      },
    ]
    expect(lintarReferenciasCondicionais(clausulas)).toEqual([])
  })

  it('ref implicada por trecho condicional ancestral (não pela cláusula): sem violação', () => {
    const clausulas: Clausula<Campo, Condicao>[] = [
      {
        id: 'alvo',
        titulo: 'Alvo',
        condicao: 'temFiador',
        caput: [{ t: 'texto', valor: 'Alvo condicional.' }],
        paragrafos: [],
      },
      {
        id: 'origem',
        titulo: 'Origem',
        caput: [{ t: 'texto', valor: 'Caput incondicional.' }],
        paragrafos: [
          {
            condicao: 'temFiador',
            segmentos: [{ t: 'ref', clausula: 'alvo' }],
          },
        ],
      },
    ]
    expect(lintarReferenciasCondicionais(clausulas)).toEqual([])
  })

  it('ref de contexto incondicional para cláusula condicional é violação', () => {
    const clausulas: Clausula<Campo, Condicao>[] = [
      {
        id: 'alvo',
        titulo: 'Alvo',
        condicao: 'temFiador',
        caput: [{ t: 'texto', valor: 'Alvo condicional.' }],
        paragrafos: [],
      },
      {
        id: 'origem',
        titulo: 'Origem',
        caput: [
          { t: 'texto', valor: 'Sem condição nenhuma, mas referencia ' },
          { t: 'ref', clausula: 'alvo' },
        ],
        paragrafos: [],
      },
    ]
    expect(lintarReferenciasCondicionais(clausulas)).toEqual([
      {
        tipo: 'ref-condicional-nao-implicada',
        clausula: 'origem',
        referenciaPara: 'alvo',
        condicoesImplicadas: [],
        condicaoDoAlvo: 'temFiador',
      },
    ])
  })
})

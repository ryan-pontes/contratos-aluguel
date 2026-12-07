import { afterEach, describe, expect, it } from 'vitest'
import {
  gravarRascunhoLocal,
  lerRascunhoLocal,
  limparTodosOsRascunhosLocais,
} from './rascunhoLocal'

const PREFIXO = 'contratos-aluguel.v1.rascunho-formulario.'

afterEach(() => localStorage.clear())

describe('rascunhoLocal', () => {
  it('lê de volta o que gravou', () => {
    gravarRascunhoLocal('teste', { nome: 'Pessoa Fictícia' })
    expect(lerRascunhoLocal('teste')).toEqual({ nome: 'Pessoa Fictícia' })
  })

  it.each(['null', '[1,2]', '"texto"', '42', '{quebrado'])(
    'descarta rascunho que não é um objeto de campos: %s',
    (bruto) => {
      localStorage.setItem(PREFIXO + 'teste', bruto)
      expect(lerRascunhoLocal('teste')).toBeNull()
    },
  )

  it('limpar todos apaga só os rascunhos de formulário', () => {
    gravarRascunhoLocal('a', { x: 1 })
    gravarRascunhoLocal('b', { y: 2 })
    localStorage.setItem('contratos-aluguel.v1', '{"guardado":true}')
    limparTodosOsRascunhosLocais()
    expect(lerRascunhoLocal('a')).toBeNull()
    expect(lerRascunhoLocal('b')).toBeNull()
    expect(localStorage.getItem('contratos-aluguel.v1')).toBe('{"guardado":true}')
  })
})

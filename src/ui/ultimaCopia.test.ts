import { beforeEach, describe, expect, it } from 'vitest'
import { lerUltimaCopia, registrarUltimaCopia } from './ultimaCopia'

beforeEach(() => {
  localStorage.clear()
})

describe('ultimaCopia', () => {
  it('devolve null quando nunca foi registrada nenhuma cópia', () => {
    expect(lerUltimaCopia()).toBeNull()
  })

  it('registra e lê a data da última cópia', () => {
    registrarUltimaCopia('2026-11-20T10:15:00.000Z')
    expect(lerUltimaCopia()).toBe('2026-11-20T10:15:00.000Z')
  })

  it('sem argumento, registra a data/hora atual', () => {
    registrarUltimaCopia()
    const lida = lerUltimaCopia()
    expect(lida).not.toBeNull()
    expect(Number.isNaN(new Date(lida as string).getTime())).toBe(false)
  })

  it('uma nova chamada substitui o registro anterior', () => {
    registrarUltimaCopia('2026-01-01T00:00:00.000Z')
    registrarUltimaCopia('2026-11-20T10:15:00.000Z')
    expect(lerUltimaCopia()).toBe('2026-11-20T10:15:00.000Z')
  })
})

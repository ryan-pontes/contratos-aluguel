/**
 * Estado de formulário + conversão + validação dos blocos "Regras deste contrato" e
 * "Testemunhas" da conferência (decisão do coordenador — ver desvio registrado no fechamento
 * da story: UX §4 descrevia animais/veículo dentro de "Outras condições" do passo 3; aqui
 * ganham limite de moradores e foro e viram um bloco próprio na conferência, ao lado de
 * testemunhas, ambos opcionais e com os padrões já aplicados desde o passo 1).
 */
import {
  regrasEfetivasSchema,
  testemunhaSchema,
  type RegraOpcional,
  type RegrasEfetivas,
  type Testemunha,
  type UF,
} from '../../../armazenamento/esquema'
import { erroDoCampo, MSG_CAMPO_OBRIGATORIO } from '../../validacaoCampos'

// ---------------------------------------------------------------------------
// Regras deste contrato
// ---------------------------------------------------------------------------

export interface RegrasCampos {
  animais: RegraOpcional
  veiculoVisitante: RegraOpcional
  limiteMoradores: string
  foroCidade: string
  foroUf: UF | ''
}

export type ErrosRegras = Partial<Record<keyof RegrasCampos, string>>

export function regrasCamposDoRascunho(regras: RegrasEfetivas | undefined): RegrasCampos {
  return {
    animais: regras?.animais ?? 'nao-mencionar',
    veiculoVisitante: regras?.veiculoVisitante ?? 'nao-mencionar',
    limiteMoradores: regras?.limiteMoradores !== undefined ? String(regras.limiteMoradores) : '',
    foroCidade: regras?.foro.cidade ?? '',
    foroUf: regras?.foro.uf ?? '',
  }
}

export function regrasCandidato(campos: RegrasCampos): unknown {
  return {
    animais: campos.animais,
    veiculoVisitante: campos.veiculoVisitante,
    limiteMoradores: campos.limiteMoradores === '' ? undefined : Number(campos.limiteMoradores),
    foro: { cidade: campos.foroCidade, uf: campos.foroUf },
  }
}

export function erroDoCampoRegras(campos: RegrasCampos, campo: keyof RegrasCampos): string | null {
  switch (campo) {
    case 'foroUf':
      return campos.foroUf === '' ? MSG_CAMPO_OBRIGATORIO : null
    case 'foroCidade':
      return erroDoCampo(campos.foroCidade, regrasEfetivasSchema, regrasCandidato(campos), [
        'foro',
        'cidade',
      ])
    case 'limiteMoradores':
      if (campos.limiteMoradores === '') return null // opcional.
      return erroDoCampo(
        Number(campos.limiteMoradores),
        regrasEfetivasSchema,
        regrasCandidato(campos),
        ['limiteMoradores'],
      )
    case 'animais':
    case 'veiculoVisitante':
      return null
  }
}

export function regrasValidas(campos: RegrasCampos): boolean {
  return regrasEfetivasSchema.safeParse(regrasCandidato(campos)).success
}

const RESUMO_ANIMAIS: Record<RegraOpcional, string | null> = {
  'nao-mencionar': null,
  proibido: 'sem animais',
  permitido: 'animais permitidos',
}

const RESUMO_VEICULO: Record<RegraOpcional, string | null> = {
  'nao-mencionar': null,
  proibido: 'sem veículo de visitante',
  permitido: 'veículo de visitante permitido',
}

/** Resumo de uma linha (bloco fechado) — não há frase literal em `docs/UX.md` para este bloco
 * (decisão do coordenador, ver cabeçalho do arquivo). Regra em "Não incluir" não aparece,
 * como não aparece no contrato. */
export function resumoRegras(campos: RegrasCampos): string {
  const partes = [
    RESUMO_ANIMAIS[campos.animais],
    RESUMO_VEICULO[campos.veiculoVisitante],
    campos.limiteMoradores !== '' ? `até ${campos.limiteMoradores} moradores` : null,
    campos.foroCidade !== '' && campos.foroUf !== ''
      ? `foro em ${campos.foroCidade}/${campos.foroUf}`
      : null,
  ].filter((p): p is string => p !== null)
  return partes.join(', ')
}

// ---------------------------------------------------------------------------
// Testemunhas (0 a 2)
// ---------------------------------------------------------------------------

export interface TestemunhaCampos {
  nome: string
  cpf: string
}

export type ErrosTestemunha = Partial<Record<keyof TestemunhaCampos, string>>

export const MAX_TESTEMUNHAS = 2

export function testemunhaCamposVazia(): TestemunhaCampos {
  return { nome: '', cpf: '' }
}

export function testemunhasCamposDoRascunho(
  testemunhas: Testemunha[] | undefined,
): TestemunhaCampos[] {
  return (testemunhas ?? []).map((t) => ({ nome: t.nome, cpf: t.cpf }))
}

export function testemunhaCandidato(campos: TestemunhaCampos): unknown {
  return { nome: campos.nome, cpf: campos.cpf }
}

export function erroDoCampoTestemunha(
  campos: TestemunhaCampos,
  campo: keyof TestemunhaCampos,
): string | null {
  return erroDoCampo(campos[campo], testemunhaSchema, testemunhaCandidato(campos), [campo])
}

export function testemunhaValida(campos: TestemunhaCampos): boolean {
  return testemunhaSchema.safeParse(testemunhaCandidato(campos)).success
}

/** "Todas" têm que ser válidas para o array inteiro poder ser gravado (`esquema.ts`:
 * `testemunhas` é um item de cada vez, não parcial por campo). */
export function todasTestemunhasValidas(lista: TestemunhaCampos[]): boolean {
  return lista.every(testemunhaValida)
}

export function resumoTestemunhas(lista: TestemunhaCampos[]): string {
  if (lista.length === 0) return 'Nenhuma testemunha adicionada'
  return lista.length === 1 ? '1 testemunha adicionada' : `${lista.length} testemunhas adicionadas`
}

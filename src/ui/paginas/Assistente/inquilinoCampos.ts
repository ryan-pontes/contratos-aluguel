/**
 * Estado de formulário + conversão + validação de `Inquilino` (`armazenamento/esquema.ts`) —
 * estende `PessoaCampos` (decisão do coordenador: inquilino reusa `FormularioPessoa`) com data de
 * nascimento e telefone, os dois opcionais e recolhidos (decisão do coordenador para a story 08,
 * substituindo a lista fixa de 6 campos da story original — UX não lista os dois, mas o esquema
 * os tem em `inquilinoSchema`).
 */
import { inquilinoSchema, type Inquilino } from '../../../armazenamento/esquema'
import type { DataCivil } from '../../../dominio/datas'
import { erroDoCampo } from '../../validacaoCampos'
import {
  erroDoCampoPessoa,
  pessoaCamposVazios,
  pessoaCandidato,
  pessoaParaCampos,
  type ErrosPessoa,
  type PessoaCampos,
} from '../../componentes/pessoaCampos'

export interface InquilinoCampos extends PessoaCampos {
  dataNascimento: DataCivil | null
  telefone: string
}

export type ErrosInquilino = ErrosPessoa & { dataNascimento?: string; telefone?: string }

export function inquilinoCamposVazios(): InquilinoCampos {
  return { ...pessoaCamposVazios(), dataNascimento: null, telefone: '' }
}

export function inquilinoParaCampos(inquilino: Inquilino): InquilinoCampos {
  return {
    ...pessoaParaCampos(inquilino),
    dataNascimento: inquilino.dataNascimento ?? null,
    telefone: inquilino.telefone ?? '',
  }
}

export function inquilinoCandidato(campos: InquilinoCampos): unknown {
  return {
    ...(pessoaCandidato(campos) as Record<string, unknown>),
    dataNascimento: campos.dataNascimento ?? undefined,
    telefone: campos.telefone === '' ? undefined : campos.telefone,
  }
}

/** `dataNascimento`/`telefone` são opcionais: vazio nunca é erro, só valor preenchido inválido. */
export function erroDoCampoInquilino(
  campos: InquilinoCampos,
  campo: keyof InquilinoCampos,
): string | null {
  if (campo === 'dataNascimento') {
    if (campos.dataNascimento === null) return null
    return erroDoCampo(campos.dataNascimento, inquilinoSchema, inquilinoCandidato(campos), [
      'dataNascimento',
    ])
  }
  if (campo === 'telefone') return null
  return erroDoCampoPessoa(campos, campo)
}

export function inquilinoValido(campos: InquilinoCampos): boolean {
  return inquilinoSchema.safeParse(inquilinoCandidato(campos)).success
}

/**
 * Estado de formulário + conversão + validação de `Fiador` (`armazenamento/esquema.ts`) — reusa
 * `PessoaCampos`/`EnderecoCampos` (`FormularioPessoa`/`FormularioEndereco`). O cônjuge não tem
 * pergunta sim/não própria (decisão do coordenador, diferente do texto literal de
 * `docs/UX.md` §5): `FormularioPessoa` já pergunta o estado civil do fiador, então "casado" ou
 * "união estável" ali já é o sinal de que o cônjuge assina também — perguntar de novo seria
 * repetir a mesma informação duas vezes.
 */
import { fiadorSchema, type EstadoCivil, type Fiador } from '../../../armazenamento/esquema'
import { erroDoCampo, MSG_CAMPO_OBRIGATORIO } from '../../validacaoCampos'
import {
  enderecoCamposVazios,
  enderecoCandidato,
  enderecoParaCampos,
  erroDoCampoEndereco,
  type EnderecoCampos,
  type ErrosEndereco,
} from '../../componentes/enderecoCampos'
import {
  erroDoCampoPessoa,
  pessoaCamposVazios,
  pessoaCandidato,
  pessoaParaCampos,
  type ErrosPessoa,
  type PessoaCampos,
} from '../../componentes/pessoaCampos'

export interface FiadorCampos {
  pessoa: PessoaCampos
  endereco: EnderecoCampos
  conjugeNome: string
  conjugeCpf: string
}

export interface ErrosFiador {
  pessoa: ErrosPessoa
  endereco: ErrosEndereco
  conjugeNome?: string
  conjugeCpf?: string
}

const ESTADOS_CIVIS_COM_CONJUGE: EstadoCivil[] = ['casado', 'uniao_estavel']

export function precisaDeConjuge(pessoa: PessoaCampos): boolean {
  return pessoa.estadoCivil !== null && ESTADOS_CIVIS_COM_CONJUGE.includes(pessoa.estadoCivil)
}

export function fiadorCamposVazios(): FiadorCampos {
  return {
    pessoa: pessoaCamposVazios(),
    endereco: enderecoCamposVazios(),
    conjugeNome: '',
    conjugeCpf: '',
  }
}

export function fiadorParaCampos(fiador: Fiador): FiadorCampos {
  return {
    pessoa: pessoaParaCampos(fiador),
    endereco: enderecoParaCampos(fiador.endereco),
    conjugeNome: fiador.conjuge?.nome ?? '',
    conjugeCpf: fiador.conjuge?.cpf ?? '',
  }
}

export function fiadorCandidato(campos: FiadorCampos): unknown {
  return {
    ...(pessoaCandidato(campos.pessoa) as Record<string, unknown>),
    endereco: enderecoCandidato(campos.endereco),
    conjuge: precisaDeConjuge(campos.pessoa)
      ? { nome: campos.conjugeNome, cpf: campos.conjugeCpf }
      : undefined,
  }
}

/** Nenhum campo preenchido ainda (usado para decidir se a troca de tipo de garantia precisa de
 * confirmação antes de descartar). */
export function fiadorVazio(campos: FiadorCampos): boolean {
  return (
    campos.pessoa.nome === '' &&
    campos.pessoa.cpf === '' &&
    campos.pessoa.rg === '' &&
    campos.pessoa.profissao === '' &&
    campos.endereco.logradouro === '' &&
    campos.conjugeNome === '' &&
    campos.conjugeCpf === ''
  )
}

type CampoFiador = 'conjugeNome' | 'conjugeCpf'

export function erroDoCampoFiador(campos: FiadorCampos, campo: CampoFiador): string | null {
  if (!precisaDeConjuge(campos.pessoa)) return null
  if (campo === 'conjugeNome') {
    return campos.conjugeNome === ''
      ? MSG_CAMPO_OBRIGATORIO
      : erroDoCampo(campos.conjugeNome, fiadorSchema, fiadorCandidato(campos), ['conjuge', 'nome'])
  }
  return campos.conjugeCpf === ''
    ? MSG_CAMPO_OBRIGATORIO
    : erroDoCampo(campos.conjugeCpf, fiadorSchema, fiadorCandidato(campos), ['conjuge', 'cpf'])
}

export { erroDoCampoPessoa, erroDoCampoEndereco }

export function fiadorValido(campos: FiadorCampos): boolean {
  return fiadorSchema.safeParse(fiadorCandidato(campos)).success
}

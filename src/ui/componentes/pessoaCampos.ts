/**
 * Estado de formulário + conversão + validação de `Pessoa` (`armazenamento/esquema.ts`) — separado
 * de `FormularioPessoa.tsx` porque só arquivo de componente pode exportar função não-componente
 * sem quebrar o Fast Refresh (`react-refresh/only-export-components`, mesmo padrão de
 * `ui/mascaras.ts` ao lado de `CampoMascarado.tsx`).
 */
import {
  nacionalidadeSchema,
  pessoaSchema,
  type EstadoCivil,
  type Genero,
  type Pessoa,
} from '../../armazenamento/esquema'
import { erroDoCampo, MSG_CAMPO_OBRIGATORIO } from '../validacaoCampos'

export interface PessoaCampos {
  genero: Genero | null
  nome: string
  estadoCivil: EstadoCivil | null
  profissao: string
  rg: string
  cpf: string
  nacionalidadeOutra: boolean
  nacionalidadeValor: string
}

export type ErrosPessoa = Partial<
  Record<
    'genero' | 'nome' | 'estadoCivil' | 'profissao' | 'rg' | 'cpf' | 'nacionalidadeValor',
    string
  >
>

export function pessoaCamposVazios(): PessoaCampos {
  return {
    genero: null,
    nome: '',
    estadoCivil: null,
    profissao: '',
    rg: '',
    cpf: '',
    nacionalidadeOutra: false,
    nacionalidadeValor: '',
  }
}

export function pessoaParaCampos(pessoa: Pessoa): PessoaCampos {
  return {
    genero: pessoa.genero,
    nome: pessoa.nome,
    estadoCivil: pessoa.estadoCivil,
    profissao: pessoa.profissao,
    rg: pessoa.rg,
    cpf: pessoa.cpf,
    nacionalidadeOutra: pessoa.nacionalidade.tipo === 'outra',
    nacionalidadeValor: pessoa.nacionalidade.tipo === 'outra' ? pessoa.nacionalidade.valor : '',
  }
}

/** Candidato para validar contra `pessoaSchema` (ou um esquema que o estenda, ex.: inquilino). */
export function pessoaCandidato(campos: PessoaCampos): unknown {
  return {
    genero: campos.genero,
    nome: campos.nome,
    estadoCivil: campos.estadoCivil,
    profissao: campos.profissao,
    rg: campos.rg,
    cpf: campos.cpf,
    nacionalidade: campos.nacionalidadeOutra
      ? { tipo: 'outra', valor: campos.nacionalidadeValor }
      : { tipo: 'brasileira' },
  }
}

/** `genero` (campo fora do mapa de UX, só para a concordância do contrato) decide a forma do
 * estado civil: escolher "Senhora" troca os rótulos para o feminino. "União estável" não varia. */
export const ESTADO_CIVIL_ROTULO: Record<EstadoCivil, { m: string; f: string }> = {
  solteiro: { m: 'Solteiro', f: 'Solteira' },
  casado: { m: 'Casado', f: 'Casada' },
  divorciado: { m: 'Divorciado', f: 'Divorciada' },
  viuvo: { m: 'Viúvo', f: 'Viúva' },
  separado: { m: 'Separado', f: 'Separada' },
  uniao_estavel: { m: 'União estável', f: 'União estável' },
}

export function opcoesEstadoCivil(genero: Genero | null): { valor: EstadoCivil; rotulo: string }[] {
  const g = genero ?? 'm'
  return (Object.keys(ESTADO_CIVIL_ROTULO) as EstadoCivil[]).map((valor) => ({
    valor,
    rotulo: ESTADO_CIVIL_ROTULO[valor][g],
  }))
}

/** Erro de um campo da pessoa, contra `pessoaSchema` (ou `nacionalidadeSchema`, para o campo
 * de texto da nacionalidade "outra"). `genero`/`estadoCivil` são escolha única — sem como
 * "digitar errado" — por isso só checam presença; os demais reaproveitam a mensagem do Zod. */
export function erroDoCampoPessoa(campos: PessoaCampos, campo: keyof PessoaCampos): string | null {
  switch (campo) {
    case 'genero':
      return campos.genero === null ? MSG_CAMPO_OBRIGATORIO : null
    case 'estadoCivil':
      return campos.estadoCivil === null ? MSG_CAMPO_OBRIGATORIO : null
    case 'nacionalidadeOutra':
      return null
    case 'nacionalidadeValor':
      if (!campos.nacionalidadeOutra) return null
      return erroDoCampo(
        campos.nacionalidadeValor,
        nacionalidadeSchema,
        { tipo: 'outra', valor: campos.nacionalidadeValor },
        ['valor'],
      )
    case 'nome':
    case 'profissao':
    case 'rg':
    case 'cpf':
      return erroDoCampo(campos[campo], pessoaSchema, pessoaCandidato(campos), [campo])
  }
}

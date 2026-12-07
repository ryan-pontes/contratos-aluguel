/**
 * Estado de formulário + conversão + validação de `Endereco` (`armazenamento/esquema.ts`) —
 * separado de `FormularioEndereco.tsx` pelo mesmo motivo de `pessoaCampos.ts` ao lado de
 * `FormularioPessoa.tsx` (Fast Refresh).
 */
import { enderecoSchema, ufSchema, type Endereco, type UF } from '../../armazenamento/esquema'
import { erroDoCampo, MSG_CAMPO_OBRIGATORIO } from '../validacaoCampos'

export interface EnderecoCampos {
  cep: string
  logradouro: string
  numero: string
  complemento: string
  bairro: string
  cidade: string
  uf: UF | ''
}

export type ErrosEndereco = Partial<Record<keyof EnderecoCampos, string>>

export function enderecoCamposVazios(): EnderecoCampos {
  return { cep: '', logradouro: '', numero: '', complemento: '', bairro: '', cidade: '', uf: '' }
}

export function enderecoParaCampos(endereco: Endereco): EnderecoCampos {
  return { ...endereco, complemento: endereco.complemento ?? '' }
}

/** Candidato para validar contra `enderecoSchema` — campos vazios continuam vazios de propósito
 * (é assim que `erroDoCampo` detecta "obrigatório vazio" sem chamar o Zod). */
export function enderecoCandidato(campos: EnderecoCampos): unknown {
  return {
    cep: campos.cep,
    logradouro: campos.logradouro,
    numero: campos.numero,
    complemento: campos.complemento === '' ? undefined : campos.complemento,
    bairro: campos.bairro,
    cidade: campos.cidade,
    uf: campos.uf,
  }
}

/** Resumo curto "Rua das Flores, 100" — usado no cartão da lista e na confirmação de remoção. */
export function enderecoResumido(campos: EnderecoCampos): string {
  return `${campos.logradouro}, ${campos.numero}`
}

export const OPCOES_UF = ufSchema.options.map((uf) => ({ valor: uf, rotulo: uf }))

/** Erro de um campo do endereço, contra `enderecoSchema` — `uf` é escolha única (sem como
 * "digitar errado"), por isso só checa presença; os demais reaproveitam a mensagem do Zod. */
export function erroDoCampoEndereco(
  campos: EnderecoCampos,
  campo: keyof EnderecoCampos,
): string | null {
  if (campo === 'uf') return campos.uf === '' ? MSG_CAMPO_OBRIGATORIO : null
  if (campo === 'complemento') return null // único campo opcional do grupo.
  return erroDoCampo(campos[campo], enderecoSchema, enderecoCandidato(campos), [campo])
}

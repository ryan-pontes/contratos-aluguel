/**
 * Funções de formatação compostas, que o adaptador (fora desta story — conteúdo fictício
 * registrado na story 03) vai usar para transformar dados salvos nos campos de texto já
 * formatados que o motor recebe (ver "Fronteira do motor" na story 03). Zero import de
 * React/Vite.
 */

import { cardinalPorExtenso } from './extenso'
import { cpfFormatado } from './cpf'

/**
 * Percentual formatado + extenso entre parênteses (ex.: 10 → "10% (dez por cento)",
 * 1.5 → "1,5% (um vírgula cinco por cento)", 0.05 → "0,05% (zero vírgula zero cinco por
 * cento)"). Domínio: 0–100 com até duas casas decimais — juros de mora costumam ser frações
 * (0,33% ao mês). A parte decimal é lida como número depois da vírgula, com cada zero à
 * esquerda dito como "zero", como se escreve em contrato. Fora do domínio: `RangeError`.
 */
export function percentualPorExtenso(valor: number): string {
  const centesimos = Math.round(valor * 100)
  if (
    !Number.isFinite(valor) ||
    valor < 0 ||
    valor > 100 ||
    Math.abs(valor * 100 - centesimos) > 1e-6
  ) {
    throw new RangeError(
      `percentualPorExtenso: ${valor} está fora da faixa suportada (0–100, até duas casas).`,
    )
  }
  const inteiro = Math.trunc(centesimos / 100)
  const decimais = String(centesimos % 100)
    .padStart(2, '0')
    .replace(/0+$/, '')
  if (decimais === '') return `${inteiro}% (${cardinalPorExtenso(inteiro)} por cento)`

  const zerosAEsquerda = decimais.match(/^0*/)![0].length
  const extensoDecimal = [
    ...Array<string>(zerosAEsquerda).fill('zero'),
    cardinalPorExtenso(Number(decimais)),
  ].join(' ')
  return `${inteiro},${decimais}% (${cardinalPorExtenso(inteiro)} vírgula ${extensoDecimal} por cento)`
}

/** Formata um CEP (com ou sem máscara) como "88000-000". Tamanho ≠ 8 dígitos: `RangeError`. */
export function cepFormatado(cep: string): string {
  const digitos = cep.replace(/\D/g, '')
  if (digitos.length !== 8) {
    throw new RangeError(`cepFormatado: "${cep}" não tem 8 dígitos.`)
  }
  return `${digitos.slice(0, 5)}-${digitos.slice(5)}`
}

/** Gênero gramatical da pessoa — define a flexão de nacionalidade/estado civil/documentos. */
export type Genero = 'm' | 'f'

/**
 * Estado civil como valor enumerado (nunca pré-flexionado): `qualificarPessoa` escolhe a
 * forma correta ("casado"/"casada") a partir de `genero`.
 */
export type EstadoCivilId =
  'solteiro' | 'casado' | 'divorciado' | 'viuvo' | 'separado' | 'uniaoEstavel'

export type Endereco = {
  logradouro: string
  numero: string
  bairro: string
  cidade: string
  uf: string
  /** Com ou sem máscara — formatado internamente via `cepFormatado`. */
  cep: string
}

export type Pessoa = {
  nome: string
  genero: Genero
  /** "brasileiro" flexiona para "brasileira" no feminino; qualquer outro valor passa literal
   * (nacionalidades livres chegam já na forma certa, o motor não tenta flexionar o que não conhece). */
  nacionalidade: string
  estadoCivil: EstadoCivilId
  /** Já na forma certa de gênero (ex.: "aposentada") — profissões não entram num enum fechado. */
  profissao: string
  rg: string
  /** Com ou sem máscara — formatado internamente via `cpfFormatado`. */
  cpf: string
  /** Omitido = qualificação sem o trecho de residência (ex.: pessoa sem endereço cadastrado). */
  endereco?: Endereco
}

const ESTADO_CIVIL_POR_GENERO: Record<EstadoCivilId, Record<Genero, string>> = {
  solteiro: { m: 'solteiro', f: 'solteira' },
  casado: { m: 'casado', f: 'casada' },
  divorciado: { m: 'divorciado', f: 'divorciada' },
  viuvo: { m: 'viúvo', f: 'viúva' },
  separado: { m: 'separado judicialmente', f: 'separada judicialmente' },
  uniaoEstavel: { m: 'em união estável', f: 'em união estável' },
}

/**
 * Monta a qualificação completa de uma pessoa para o preâmbulo do contrato, com
 * concordância de gênero (ex.: "Maria Souza, brasileira, casada, aposentada, portadora
 * do RG nº 1.234.567 e inscrita no CPF sob o nº 123.456.789-09, residente e domiciliada
 * na Rua das Acácias, nº 10, Centro, Cidade Exemplo/SC, CEP 88000-000").
 */
export function qualificarPessoa(pessoa: Pessoa): string {
  const nacionalidade =
    pessoa.nacionalidade === 'brasileiro' && pessoa.genero === 'f'
      ? 'brasileira'
      : pessoa.nacionalidade
  const estadoCivil = ESTADO_CIVIL_POR_GENERO[pessoa.estadoCivil][pessoa.genero]
  const portador = pessoa.genero === 'f' ? 'portadora' : 'portador'
  const inscrito = pessoa.genero === 'f' ? 'inscrita' : 'inscrito'

  const documentos = `${portador} do RG nº ${pessoa.rg} e ${inscrito} no CPF sob o nº ${cpfFormatado(pessoa.cpf)}`

  const partes = [pessoa.nome, nacionalidade, estadoCivil, pessoa.profissao, documentos]

  if (pessoa.endereco) {
    const domiciliado = pessoa.genero === 'f' ? 'domiciliada' : 'domiciliado'
    const e = pessoa.endereco
    partes.push(
      `residente e ${domiciliado} na ${e.logradouro}, nº ${e.numero}, ${e.bairro}, ${e.cidade}/${e.uf}, CEP ${cepFormatado(e.cep)}`,
    )
  }

  return partes.join(', ')
}

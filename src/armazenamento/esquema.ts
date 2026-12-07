/**
 * Esquema Zod — fonte única de verdade dos tipos de dados do produto (ARCHITECTURE §Modelo de
 * dados local, decisão 3; §Entidades e relações; PRD §Dados e campos do contrato, grupos A/B/C/D).
 * Zero import de React/Vite. Importa apenas funções puras de `src/dominio/` (cpf, datas) —
 * o armazenamento não conhece o motor do contrato (`src/dominio/motor/`, `src/conteudo/`).
 *
 * Dinheiro: sempre centavos inteiros (nunca float em reais). Datas: sempre `DataCivil`
 * (nunca `Date` nativo nem string ISO com fuso) nos campos que entram no texto do contrato.
 */
import { z } from 'zod'
import { validarCPF } from '../dominio/cpf'
import { diasNoMes, type DataCivil } from '../dominio/datas'

/**
 * Sem isto o Zod testa `new Function('')` para decidir se compila validadores. A CSP do site
 * (`script-src 'self'`, sem `unsafe-eval`) bloqueia o teste e registra uma violação a cada
 * carga de página. `jitless` pula o teste; o volume de dados aqui não precisa do modo compilado.
 */
z.config({ jitless: true })

// ---------------------------------------------------------------------------
// Primitivas
// ---------------------------------------------------------------------------

/** Texto obrigatório, com máximo de tamanho (RNF segurança — string sem limite vira vetor de DoS). */
function textoCurto(max: number) {
  return z.string().trim().min(1, 'Falta preencher este campo para continuar.').max(max)
}

/** Texto opcional, com máximo de tamanho. String vazia é tratada como ausente. */
function textoOpcional(max: number) {
  return z
    .string()
    .trim()
    .max(max)
    .transform((valor) => (valor === '' ? undefined : valor))
    .optional()
}

const MSG_NUMERO = 'Digite só números.'
const MSG_PERCENTUAL = 'Use um número de 0 a 100.'
const MSG_PRAZO = 'O prazo vai de 1 a 120 meses.'
const MSG_DIA = 'O dia do vencimento vai de 1 a 31.'
const MSG_MORADORES = 'O limite de moradores vai de 1 a 50.'
const MSG_COMODOS = 'Use um número de 0 a 20.'

function inteiroEntre(minimo: number, maximo: number, mensagem: string) {
  return z
    .number({ error: mensagem })
    .int({ error: mensagem })
    .min(minimo, { error: mensagem })
    .max(maximo, { error: mensagem })
}

function prazoEmMeses() {
  return inteiroEntre(1, 120, MSG_PRAZO)
}

function diaDoMes() {
  return inteiroEntre(1, 31, MSG_DIA)
}

function limiteDeMoradores() {
  return inteiroEntre(1, 50, MSG_MORADORES)
}

function quantidadeDeComodos() {
  return inteiroEntre(0, 20, MSG_COMODOS)
}

/**
 * Teto de qualquer valor em dinheiro: o mesmo de `valorPorExtenso` (`dominio/extenso.ts`), que
 * lança erro acima de R$ 999.999,99. Sem o teto aqui, um valor maior passava na validação e
 * quebrava a tela na hora de escrever o contrato.
 */
const MAX_CENTAVOS = 99_999_999

/** Limites de quantidade e de tamanho de identificador: só existem para um arquivo de cópia
 * adulterado não travar a tela nem estourar o armazenamento. */
const MAX_IMOVEIS = 100
const MAX_CONTRATOS = 1000
const MAX_TEXTO_TECNICO = 100

/** Valor monetário em centavos, estritamente positivo (aluguel, caução, taxa de pintura). */
function centavosPositivos() {
  return z
    .number({ error: MSG_NUMERO })
    .int({ error: MSG_NUMERO })
    .positive({ error: 'Informe um valor maior que zero.' })
    .max(MAX_CENTAVOS, { error: 'O valor máximo é R$ 999.999,99.' })
}

/** Percentual (multa, juros): número não negativo, aceita fração (ex.: 10.5). */
function percentual() {
  return z
    .number({ error: MSG_NUMERO })
    .min(0, { error: MSG_PERCENTUAL })
    .max(100, { error: MSG_PERCENTUAL })
}

const UFS = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
] as const

export const ufSchema = z.enum(UFS)
export type UF = z.infer<typeof ufSchema>

export const cepSchema = z
  .string()
  .transform((valor) => valor.replace(/\D/g, ''))
  .pipe(z.string().length(8, 'Esse CEP não parece completo. Confira os 8 números.'))

/** Data civil (`{ano,mes,dia}`), validada contra o calendário real via `diasNoMes`. */
export const dataCivilSchema: z.ZodType<DataCivil> = z
  .object({
    ano: z.number().int().min(1900).max(2200),
    mes: z.number().int().min(1).max(12),
    dia: z.number().int().min(1).max(31),
  })
  .refine((data) => data.dia <= diasNoMes(data.ano, data.mes), {
    error: 'Essa data não existe. Confira o dia, o mês e o ano.',
  })

export const cpfSchema = z
  .string()
  .trim()
  .max(14)
  .refine(validarCPF, 'Esse CPF não confere. Confira os números.')

// ---------------------------------------------------------------------------
// Endereço
// ---------------------------------------------------------------------------

export const enderecoSchema = z.object({
  logradouro: textoCurto(120),
  numero: textoCurto(10),
  complemento: textoOpcional(60),
  bairro: textoCurto(80),
  cidade: textoCurto(80),
  uf: ufSchema,
  cep: cepSchema,
})
export type Endereco = z.infer<typeof enderecoSchema>

// ---------------------------------------------------------------------------
// Pessoa (locador, inquilino, fiador — qualificação civil comum)
// ---------------------------------------------------------------------------

export const nacionalidadeSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('brasileira') }),
  z.object({ tipo: z.literal('outra'), valor: textoCurto(60) }),
])
export type Nacionalidade = z.infer<typeof nacionalidadeSchema>

export const estadoCivilSchema = z.enum([
  'solteiro',
  'casado',
  'divorciado',
  'viuvo',
  'separado',
  'uniao_estavel',
])
export type EstadoCivil = z.infer<typeof estadoCivilSchema>

/**
 * `genero` existe só para a concordância do texto do contrato ("brasileira, casada,
 * portadora" vs. "brasileiro, casado, portador"); na interface aparece como "Senhor / Senhora".
 */
export const generoSchema = z.enum(['m', 'f'])
export type Genero = z.infer<typeof generoSchema>

export const pessoaSchema = z.object({
  nome: textoCurto(120),
  genero: generoSchema,
  nacionalidade: nacionalidadeSchema,
  estadoCivil: estadoCivilSchema,
  profissao: textoCurto(80),
  rg: textoCurto(20),
  cpf: cpfSchema,
})
export type Pessoa = z.infer<typeof pessoaSchema>

// ---------------------------------------------------------------------------
// Meus dados (locador/casal)
// ---------------------------------------------------------------------------

export const recebimentoSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('pix'), chave: textoCurto(140) }),
  z.object({
    tipo: z.literal('conta'),
    banco: textoCurto(80),
    agencia: textoCurto(20),
    conta: textoCurto(20),
    titular: textoCurto(120),
  }),
])
export type Recebimento = z.infer<typeof recebimentoSchema>

export const meusDadosSchema = z.object({
  locadores: z.array(pessoaSchema).min(1).max(2),
  endereco: enderecoSchema,
  cidadeAssinatura: textoCurto(80),
  recebimento: recebimentoSchema,
})
export type MeusDados = z.infer<typeof meusDadosSchema>
/** Nome usado em `ARCHITECTURE.md §Entidades e relações` para cada dono do imóvel. */
export type Locador = Pessoa

// ---------------------------------------------------------------------------
// Imóvel
// ---------------------------------------------------------------------------

export const tipoImovelSchema = z.enum(['casa', 'kitnet'])
export type TipoImovel = z.infer<typeof tipoImovelSchema>

export const cozinhaSchema = z.enum(['separada', 'conjugada'])
export type Cozinha = z.infer<typeof cozinhaSchema>

export const descricaoImovelSchema = z.object({
  quartos: quantidadeDeComodos(),
  banheiros: quantidadeDeComodos(),
  cozinha: cozinhaSchema,
  sala: z.boolean(),
  vagaGaragem: z.boolean(),
  observacao: textoOpcional(300),
})
export type DescricaoImovel = z.infer<typeof descricaoImovelSchema>

/**
 * Quem paga cada conta. `nao-se-aplica` (desde a v2): o imóvel não tem essa cobrança (ex.: água
 * de poço, sem taxa de lixo) — a conta não aparece em nenhuma lista do contrato.
 */
export const statusContaSchema = z.enum([
  'inquilino-individual',
  'rateada',
  'dono',
  'nao-se-aplica',
])
export type StatusConta = z.infer<typeof statusContaSchema>

/**
 * `iptu` é a chave interna do imposto sobre o imóvel, qualquer que seja ele: com
 * `impostoTerritorial === 'ITR'` a mesma conta vira ITR no texto e na tela. Renomear a chave
 * obrigaria a migração a reescrever toda cópia do imóvel (lista, rascunho e cada contrato
 * gerado) sem nenhum ganho para quem usa.
 */
export const contasImovelSchema = z.object({
  luz: statusContaSchema,
  agua: statusContaSchema,
  lixo: statusContaSchema,
  iptu: statusContaSchema,
})
export type ContasImovel = z.infer<typeof contasImovelSchema>

/**
 * Imposto sobre o imóvel (desde a v2): `IPTU` na área urbana, `ITR` na área rural (cobrado com o
 * cadastro do INCRA). Muda só o nome da conta `contas.iptu` no contrato e na tela.
 */
export const impostoTerritorialSchema = z.enum(['IPTU', 'ITR'])
export type ImpostoTerritorial = z.infer<typeof impostoTerritorialSchema>

export const imovelSchema = z.object({
  id: z.string().min(1).max(MAX_TEXTO_TECNICO),
  tipo: tipoImovelSchema,
  apelido: textoCurto(60),
  endereco: enderecoSchema,
  /** Só relevante quando `tipo === 'kitnet'` (UX §3), ex.: "kitnet 03". */
  identificacaoUnidade: textoOpcional(40),
  descricao: descricaoImovelSchema,
  aluguelReferenciaCentavos: centavosPositivos(),
  impostoTerritorial: impostoTerritorialSchema,
  contas: contasImovelSchema,
})
export type Imovel = z.infer<typeof imovelSchema>

// ---------------------------------------------------------------------------
// Padrões (condições habituais do casal — pré-preenchem o assistente)
// ---------------------------------------------------------------------------

export const indiceReajusteSchema = z.enum(['IGPM', 'IPCA'])
export type IndiceReajuste = z.infer<typeof indiceReajusteSchema>

export const garantiaHabitualSchema = z.enum(['fiador', 'caucao', 'antecipado', 'nenhuma'])
export type GarantiaHabitual = z.infer<typeof garantiaHabitualSchema>

export const foroSchema = z.object({
  cidade: textoCurto(80),
  uf: ufSchema,
})
export type Foro = z.infer<typeof foroSchema>

/**
 * Regra opcional do contrato (desde a v2): `nao-mencionar` (padrão) deixa o contrato calado
 * sobre o assunto; `proibido` e `permitido` escrevem a regra. Na v1 eram booleanos
 * `animaisPermitidos`/`veiculoVisitantePermitido` (true → permitido, false → proibido).
 */
export const regraOpcionalSchema = z.enum(['nao-mencionar', 'proibido', 'permitido'])
export type RegraOpcional = z.infer<typeof regraOpcionalSchema>

export const padroesSchema = z.object({
  prazoMeses: prazoEmMeses(),
  diaVencimento: diaDoMes(),
  multaAtrasoPercentual: percentual(),
  jurosMesPercentual: percentual(),
  indiceReajuste: indiceReajusteSchema,
  garantiaHabitual: garantiaHabitualSchema,
  animais: regraOpcionalSchema,
  veiculoVisitante: regraOpcionalSchema,
  limiteMoradores: limiteDeMoradores().optional(),
  foro: foroSchema,
})
export type Padroes = z.infer<typeof padroesSchema>

// ---------------------------------------------------------------------------
// Inquilino, fiador, testemunha (vivem dentro do contrato/rascunho)
// ---------------------------------------------------------------------------

export const inquilinoSchema = pessoaSchema.extend({
  dataNascimento: dataCivilSchema.optional(),
  telefone: textoOpcional(20),
})
export type Inquilino = z.infer<typeof inquilinoSchema>

export const conjugeFiadorSchema = z.object({
  nome: textoCurto(120),
  cpf: cpfSchema,
})
export type ConjugeFiador = z.infer<typeof conjugeFiadorSchema>

export const fiadorSchema = pessoaSchema.extend({
  endereco: enderecoSchema,
  conjuge: conjugeFiadorSchema.optional(),
})
export type Fiador = z.infer<typeof fiadorSchema>

export const testemunhaSchema = z.object({
  nome: textoCurto(120),
  cpf: cpfSchema,
})
export type Testemunha = z.infer<typeof testemunhaSchema>

// ---------------------------------------------------------------------------
// Garantia deste contrato (escolha exclusiva — UX §5)
// ---------------------------------------------------------------------------

export const garantiaSchema = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('fiador'), fiador: fiadorSchema }),
  z.object({ tipo: z.literal('caucao'), valorCentavos: centavosPositivos() }),
  z.object({ tipo: z.literal('antecipado') }),
  z.object({ tipo: z.literal('nenhuma') }),
])
export type Garantia = z.infer<typeof garantiaSchema>

export const taxaPinturaSchema = z.object({
  totalCentavos: centavosPositivos(),
  parcelaCentavos: centavosPositivos(),
})
export type TaxaPintura = z.infer<typeof taxaPinturaSchema>

/**
 * Regras efetivas deste contrato: nascem do `Padroes` habitual, mas são editáveis só para
 * este contrato (UX §4, passo 3, "Outras condições deste contrato") — por isso é uma cópia,
 * não uma referência a `Padroes`.
 */
export const regrasEfetivasSchema = z.object({
  animais: regraOpcionalSchema,
  veiculoVisitante: regraOpcionalSchema,
  limiteMoradores: limiteDeMoradores().optional(),
  foro: foroSchema,
})
export type RegrasEfetivas = z.infer<typeof regrasEfetivasSchema>

// ---------------------------------------------------------------------------
// Dados completos de um contrato (rascunho terminado ou snapshot gerado)
// ---------------------------------------------------------------------------

const CAUCAO_MAX_MESES = 3

const contratoDadosBase = z.object({
  /** Retrato de "Meus dados" no momento da geração: donos, endereço e forma de recebimento. */
  meusDados: meusDadosSchema,
  imovel: imovelSchema,
  inquilino: inquilinoSchema,
  dataInicio: dataCivilSchema,
  prazoMeses: prazoEmMeses(),
  aluguelCentavos: centavosPositivos(),
  diaVencimento: diaDoMes(),
  multaAtrasoPercentual: percentual(),
  jurosMesPercentual: percentual(),
  indiceReajuste: indiceReajusteSchema,
  garantia: garantiaSchema,
  taxaPintura: taxaPinturaSchema.optional(),
  regrasEfetivas: regrasEfetivasSchema,
  testemunhas: z.array(testemunhaSchema).max(2).default([]),
  cidadeAssinatura: textoCurto(80),
  /**
   * Só nos contratos gerados até `templateVersion` 2, que imprimiam a data. Contrato novo não
   * traz data: ela é escrita à mão ou registrada pela assinatura eletrônica (`docs/UX.md` §7).
   * Opcional sem subir `schemaVersion`: todo arquivo v2 continua válido como está.
   */
  dataAssinatura: dataCivilSchema.optional(),
})

/** Limite legal da caução (Lei 8.245/91, art. 38, §2º): no máximo 3 aluguéis. */
function validarTetoCaucao(dados: z.infer<typeof contratoDadosBase>, ctx: z.RefinementCtx): void {
  if (dados.garantia.tipo !== 'caucao') return
  const teto = dados.aluguelCentavos * CAUCAO_MAX_MESES
  if (dados.garantia.valorCentavos > teto) {
    ctx.addIssue({
      code: 'custom',
      message: `O valor da caução não pode passar de ${CAUCAO_MAX_MESES} aluguéis.`,
      path: ['garantia', 'valorCentavos'],
    })
  }
}

/** Dados completos de um contrato — exige todo campo (ao contrário do rascunho). */
export const contratoDadosSchema = contratoDadosBase.superRefine(validarTetoCaucao)
export type ContratoDados = z.infer<typeof contratoDadosSchema>

// ---------------------------------------------------------------------------
// Contrato gerado (snapshot imutável) e rascunho (parcial, salvo a cada passo)
// ---------------------------------------------------------------------------

export const contratoGeradoSchema = z.object({
  id: z.string().min(1).max(MAX_TEXTO_TECNICO),
  /** Momento da geração (timestamp, não data civil — serve para ordenar o histórico). */
  geradoEm: z.string().min(1).max(MAX_TEXTO_TECNICO),
  templateVersion: z.number().int().positive(),
  dados: contratoDadosSchema,
})
export type ContratoGerado = z.infer<typeof contratoGeradoSchema>

/**
 * Rascunho: mesmo formato do contrato completo, mas parcial — cada passo do assistente salva
 * só o que já tem (RF-12). `.partial()` é raso de propósito: cada seção (`imovel`, `inquilino`,
 * `garantia`...) é salva de uma vez quando o passo correspondente termina, nunca aos pedaços.
 * Por isso aqui não se valida o teto da caução nem outras regras cruzadas — elas só fazem
 * sentido quando o contrato está completo (`contratoDadosSchema`), antes de gerar.
 */
export const rascunhoSchema = z.object({
  passoAtual: z.number().int().min(1).max(6),
  dados: contratoDadosBase.partial(),
})
export type Rascunho = z.infer<typeof rascunhoSchema>

// ---------------------------------------------------------------------------
// Store — raiz persistida no localStorage
// ---------------------------------------------------------------------------

export const SCHEMA_VERSION_ATUAL = 2

export const storeSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION_ATUAL),
  meusDados: meusDadosSchema.nullable(),
  imoveis: z.array(imovelSchema).max(MAX_IMOVEIS),
  padroes: padroesSchema.nullable(),
  contratos: z.array(contratoGeradoSchema).max(MAX_CONTRATOS),
  rascunho: rascunhoSchema.nullable(),
})
export type Store = z.infer<typeof storeSchema>

/** Store vazio — estado inicial de quem nunca usou o site (sem config, sem imóvel, sem histórico). */
export function storeVazio(): Store {
  return {
    schemaVersion: SCHEMA_VERSION_ATUAL,
    meusDados: null,
    imoveis: [],
    padroes: null,
    contratos: [],
    rascunho: null,
  }
}

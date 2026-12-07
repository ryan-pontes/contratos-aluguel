/**
 * Ponte entre os dados salvos de um contrato e o motor do template: calcula as condições,
 * formata cada variável como texto (valores por extenso, datas, qualificações) e monta as
 * linhas de assinatura. É o único lugar que conhece os dois lados; o motor não sabe o
 * formato dos dados, e o armazenamento não sabe o texto do contrato.
 */

import type {
  ContasImovel,
  ContratoDados,
  DescricaoImovel,
  Endereco,
  ImpostoTerritorial,
  MeusDados,
  Pessoa,
  Recebimento,
  StatusConta,
} from '../armazenamento/esquema'
import { cpfFormatado } from '../dominio/cpf'
import { calcularTerminoContrato, dataPorExtenso } from '../dominio/datas'
import { cardinalPorExtenso, moedaPorExtenso } from '../dominio/extenso'
import { cepFormatado, percentualPorExtenso, qualificarPessoa } from '../dominio/formatacao'
import type { EstadoCivilId } from '../dominio/formatacao'
import type { EntradaMotor } from '../dominio/motor/tipos'
import type { CondicaoId } from './condicoes'
import { contratoResidencial } from './contrato-residencial'
import type { CampoId } from './contrato-residencial'

/** Uma linha do bloco de assinaturas: quem assina, em qual papel. */
export type LinhaDeAssinatura = { papel: string; nome: string; cpf: string }

export type EntradaDoContrato = {
  entrada: EntradaMotor<CampoId, CondicaoId>
  linhasDeAssinatura: LinhaDeAssinatura[]
}

const ESTADO_CIVIL: Record<Pessoa['estadoCivil'], EstadoCivilId> = {
  solteiro: 'solteiro',
  casado: 'casado',
  divorciado: 'divorciado',
  viuvo: 'viuvo',
  separado: 'separado',
  uniao_estavel: 'uniaoEstavel',
}

const NOME_DA_CONTA: Record<Exclude<keyof ContasImovel, 'iptu'>, string> = {
  luz: 'energia elétrica',
  agua: 'água e esgoto',
  lixo: 'taxa de coleta de lixo',
}

/** A conta `iptu` é o imposto sobre o imóvel: IPTU na área urbana, ITR na rural. */
const NOME_DO_IMPOSTO: Record<ImpostoTerritorial, string> = {
  IPTU: 'IPTU (Imposto Predial e Territorial Urbano)',
  ITR: 'ITR (Imposto sobre a Propriedade Territorial Rural)',
}

function nomeDaConta(conta: keyof ContasImovel, imposto: ImpostoTerritorial): string {
  return conta === 'iptu' ? NOME_DO_IMPOSTO[imposto] : NOME_DA_CONTA[conta]
}

const ORDEM_DAS_CONTAS: (keyof ContasImovel)[] = ['luz', 'agua', 'lixo', 'iptu']

const INDICE_POR_EXTENSO: Record<ContratoDados['indiceReajuste'], string> = {
  IGPM: 'IGP-M (Índice Geral de Preços do Mercado), calculado pela Fundação Getulio Vargas',
  IPCA: 'IPCA (Índice Nacional de Preços ao Consumidor Amplo), calculado pelo IBGE',
}

/** "a", "a e b", "a, b e c". */
export function listar(itens: string[]): string {
  if (itens.length <= 1) return itens.join('')
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`
}

/** Cardinal concordando com substantivo feminino: "uma", "duas", "vinte e uma". */
export function cardinalFeminino(n: number): string {
  return cardinalPorExtenso(n)
    .replace(/\bum$/, 'uma')
    .replace(/\bdois$/, 'duas')
}

function comExtenso(n: number, feminino = false): string {
  return `${n} (${feminino ? cardinalFeminino(n) : cardinalPorExtenso(n)})`
}

function contar(n: number, singular: string, plural: string, feminino = false): string {
  return `${comExtenso(n, feminino)} ${n === 1 ? singular : plural}`
}

export function enderecoPorExtenso(endereco: Endereco): string {
  const complemento = endereco.complemento ? `, ${endereco.complemento}` : ''
  return `${endereco.logradouro}, nº ${endereco.numero}${complemento}, ${endereco.bairro}, ${endereco.cidade}/${endereco.uf}, CEP ${cepFormatado(endereco.cep)}`
}

/** "Professora" vira "professora" no meio da frase; siglas como "CEO" ficam como estão. */
function profissaoEmMinuscula(profissao: string): string {
  const [primeira, segunda] = profissao
  if (segunda !== undefined && segunda === segunda.toLocaleUpperCase('pt-BR')) return profissao
  return primeira.toLocaleLowerCase('pt-BR') + profissao.slice(1)
}

function qualificar(pessoa: Pessoa): string {
  return qualificarPessoa({
    nome: pessoa.nome,
    genero: pessoa.genero,
    nacionalidade:
      pessoa.nacionalidade.tipo === 'brasileira' ? 'brasileiro' : pessoa.nacionalidade.valor,
    estadoCivil: ESTADO_CIVIL[pessoa.estadoCivil],
    profissao: profissaoEmMinuscula(pessoa.profissao),
    rg: pessoa.rg,
    cpf: pessoa.cpf,
  })
}

function residencia(pessoa: Pessoa, endereco: Endereco): string {
  const domiciliado = pessoa.genero === 'f' ? 'domiciliada' : 'domiciliado'
  return `residente e ${domiciliado} na ${enderecoPorExtenso(endereco)}`
}

function qualificarLocadores(meusDados: MeusDados): string {
  const [primeiro, segundo] = meusDados.locadores
  if (segundo === undefined) {
    return `${qualificar(primeiro)}, ${residencia(primeiro, meusDados.endereco)}`
  }
  const todasMulheres = primeiro.genero === 'f' && segundo.genero === 'f'
  const ambos = todasMulheres ? 'ambas' : 'ambos'
  const domiciliados = todasMulheres ? 'domiciliadas' : 'domiciliados'
  return `${qualificar(primeiro)}; e ${qualificar(segundo)}; ${ambos} residentes e ${domiciliados} na ${enderecoPorExtenso(meusDados.endereco)}`
}

function designarImovel(dados: ContratoDados): string {
  const tipo = dados.imovel.tipo === 'casa' ? 'a casa' : 'a kitnet'
  const unidade = dados.imovel.identificacaoUnidade
  return unidade ? `${tipo} identificada como “${unidade}”` : tipo
}

function descreverComodos(descricao: DescricaoImovel): string {
  const comodos: string[] = []
  if (descricao.quartos > 0) comodos.push(contar(descricao.quartos, 'quarto', 'quartos'))
  if (descricao.sala) comodos.push('sala')
  comodos.push(descricao.cozinha === 'conjugada' ? 'cozinha conjugada' : 'cozinha')
  if (descricao.banheiros > 0) comodos.push(contar(descricao.banheiros, 'banheiro', 'banheiros'))
  return listar(comodos)
}

/** Contas com `nao-se-aplica` nunca entram: nenhuma chamada pede esse status. */
function contasCom(
  contas: ContasImovel,
  status: Exclude<StatusConta, 'nao-se-aplica'>,
  imposto: ImpostoTerritorial,
): string[] {
  return ORDEM_DAS_CONTAS.filter((conta) => contas[conta] === status).map((conta) =>
    nomeDaConta(conta, imposto),
  )
}

function formaDePagamento(recebimento: Recebimento): string {
  if (recebimento.tipo === 'pix') return `Pix, para a chave ${recebimento.chave}`
  return `depósito ou transferência para a conta ${recebimento.conta}, agência ${recebimento.agencia}, ${recebimento.banco}, em nome de ${recebimento.titular}`
}

function comPontoFinal(texto: string): string {
  const limpo = texto.trim()
  return /[.!?]$/.test(limpo) ? limpo : `${limpo}.`
}

/**
 * Lacunas da data escrita à mão no fecho (`docs/UX.md` §7, `templateVersion` 3): contrato novo
 * não traz data de assinatura; ela entra à caneta ou pela assinatura eletrônica do gov.br. As
 * partes são ligadas por espaço não separável (U+00A0) para "___ de ___ de ___" nunca quebrar
 * no meio da linha: se não couber depois da cidade, desce inteiro. Larguras pensadas para
 * escrever à mão em 12pt no A4: dia ~1 cm, mês ~4 cm, ano ~1,7 cm.
 */
export const DATA_EM_BRANCO = ['_____', 'de', '____________________', 'de', '________'].join(
  '\u00a0',
)

/** Monta tudo o que o motor precisa para gerar o contrato a partir dos dados salvos. */
export function montarEntrada(dados: ContratoDados): EntradaDoContrato {
  const { meusDados, imovel, inquilino, garantia, regrasEfetivas, taxaPintura } = dados
  const fiador = garantia.tipo === 'fiador' ? garantia.fiador : undefined
  const conjuge = fiador?.conjuge

  const doInquilino = contasCom(imovel.contas, 'inquilino-individual', imovel.impostoTerritorial)
  const rateadas = contasCom(imovel.contas, 'rateada', imovel.impostoTerritorial)
  const doLocador = contasCom(imovel.contas, 'dono', imovel.impostoTerritorial)

  const condicoes: Record<CondicaoId, boolean> = {
    temFiador: garantia.tipo === 'fiador',
    temCaucao: garantia.tipo === 'caucao',
    aluguelAntecipado: garantia.tipo === 'antecipado',
    semGarantia: garantia.tipo === 'nenhuma',
    aluguelMesVencido: garantia.tipo !== 'antecipado',
    fiadorComConjuge: conjuge !== undefined,
    temGaragem: imovel.descricao.vagaGaragem,
    temObservacaoImovel: Boolean(imovel.descricao.observacao),
    temLimiteMoradores: regrasEfetivas.limiteMoradores !== undefined,
    // `nao-mencionar` desliga os dois lados: o contrato não fala do assunto.
    animaisPermitidos: regrasEfetivas.animais === 'permitido',
    animaisProibidos: regrasEfetivas.animais === 'proibido',
    // Veículo permitido nunca teve parágrafo próprio: só a proibição é escrita.
    veiculosVisitantesProibidos: regrasEfetivas.veiculoVisitante === 'proibido',
    temContas: doInquilino.length + rateadas.length + doLocador.length > 0,
    temContasDoInquilino: doInquilino.length > 0,
    temContasRateadas: rateadas.length > 0,
    temContasDoLocador: doLocador.length > 0,
    temMultaAtraso: dados.multaAtrasoPercentual > 0,
    temJurosMora: dados.jurosMesPercentual > 0,
    temTaxaPintura: taxaPintura !== undefined,
    semTaxaPintura: taxaPintura === undefined,
    temTestemunhas: dados.testemunhas.length > 0,
  }

  const campos: Partial<Record<CampoId, string>> = {
    'locador.qualificacao': qualificarLocadores(meusDados),
    'locatario.qualificacao': qualificar(inquilino),
    'imovel.designacao': designarImovel(dados),
    'imovel.endereco': enderecoPorExtenso(imovel.endereco),
    'imovel.comodos': descreverComodos(imovel.descricao),
    'contrato.prazo': contar(dados.prazoMeses, 'mês', 'meses'),
    'contrato.dataInicio': dataPorExtenso(dados.dataInicio),
    'contrato.dataTermino': dataPorExtenso(
      calcularTerminoContrato(dados.dataInicio, dados.prazoMeses),
    ),
    'aluguel.valor': moedaPorExtenso(dados.aluguelCentavos),
    'aluguel.diaVencimento': comExtenso(dados.diaVencimento),
    'pagamento.forma': formaDePagamento(meusDados.recebimento),
    'reajuste.indice': INDICE_POR_EXTENSO[dados.indiceReajuste],
    'foro.comarca': `${regrasEfetivas.foro.cidade}/${regrasEfetivas.foro.uf}`,
    'contrato.vias': comExtenso(fiador ? 3 : 2, true),
    // Snapshot antigo (até `templateVersion` 2) tem a data e sai idêntico; contrato novo, sem
    // data, sai com as lacunas.
    'contrato.localEData': `${dados.cidadeAssinatura}, ${
      dados.dataAssinatura ? dataPorExtenso(dados.dataAssinatura) : DATA_EM_BRANCO
    }`,
  }

  if (imovel.descricao.observacao) {
    campos['imovel.observacao'] = comPontoFinal(imovel.descricao.observacao)
  }
  if (regrasEfetivas.limiteMoradores !== undefined) {
    campos['regras.limiteMoradores'] = contar(
      regrasEfetivas.limiteMoradores,
      'pessoa',
      'pessoas',
      true,
    )
  }
  if (condicoes.temMultaAtraso) {
    campos['atraso.multa'] = percentualPorExtenso(dados.multaAtrasoPercentual)
  }
  if (condicoes.temJurosMora) {
    campos['atraso.juros'] = percentualPorExtenso(dados.jurosMesPercentual)
  }
  if (doInquilino.length > 0) campos['contas.doInquilino'] = listar(doInquilino)
  if (rateadas.length > 0) campos['contas.rateadas'] = listar(rateadas)
  if (doLocador.length > 0) campos['contas.doLocador'] = listar(doLocador)
  if (garantia.tipo === 'caucao') {
    campos['caucao.valor'] = moedaPorExtenso(garantia.valorCentavos)
  }
  if (fiador) {
    campos['fiador.qualificacao'] = `${qualificar(fiador)}, ${residencia(fiador, fiador.endereco)}`
  }
  if (conjuge) {
    campos['fiador.conjuge'] = `${conjuge.nome}, CPF nº ${cpfFormatado(conjuge.cpf)}`
  }
  if (taxaPintura) {
    campos['pintura.total'] = moedaPorExtenso(taxaPintura.totalCentavos)
    campos['pintura.parcela'] = moedaPorExtenso(taxaPintura.parcelaCentavos)
  }

  const linhasDeAssinatura: LinhaDeAssinatura[] = [
    ...meusDados.locadores.map((locador) => ({
      papel: 'LOCADOR',
      nome: locador.nome,
      cpf: cpfFormatado(locador.cpf),
    })),
    { papel: 'LOCATÁRIO', nome: inquilino.nome, cpf: cpfFormatado(inquilino.cpf) },
  ]
  if (fiador) {
    linhasDeAssinatura.push({ papel: 'FIADOR', nome: fiador.nome, cpf: cpfFormatado(fiador.cpf) })
  }
  if (conjuge) {
    linhasDeAssinatura.push({
      papel: 'CÔNJUGE DO FIADOR',
      nome: conjuge.nome,
      cpf: cpfFormatado(conjuge.cpf),
    })
  }
  dados.testemunhas.forEach((testemunha) => {
    linhasDeAssinatura.push({
      papel: 'TESTEMUNHA',
      nome: testemunha.nome,
      cpf: cpfFormatado(testemunha.cpf),
    })
  })

  return {
    entrada: {
      conteudo: contratoResidencial,
      variante: imovel.tipo,
      condicoes,
      campos,
      partesQueAssinam: fiador ? ['LOCADOR', 'LOCATARIO', 'FIADOR'] : ['LOCADOR', 'LOCATARIO'],
    },
    linhasDeAssinatura,
  }
}

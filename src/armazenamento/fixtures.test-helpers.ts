/**
 * Fixtures fictícias compartilhadas pelos testes de `src/armazenamento/` — não é código de
 * produção (por isso o sufixo `.test-helpers`, fora da lista de arquivos da story). Evita
 * repetir CPF fictício e os builders de `Store` em quatro arquivos de teste diferentes.
 *
 * Nenhum dado real: nomes genéricos, CPF gerado pelo próprio algoritmo de dígito verificador
 * (nunca copiado de pessoa real).
 */
import type {
  ContratoDados,
  Imovel,
  MeusDados,
  Padroes,
  Pessoa,
  RegraOpcional,
  RegrasEfetivas,
  Store,
} from './esquema'
import { storeVazio } from './esquema'

function calcularDigitoVerificador(digitos: number[], pesoInicial: number): number {
  const soma = digitos.reduce((acc, d, i) => acc + d * (pesoInicial - i), 0)
  const resto = soma % 11
  return resto < 2 ? 0 : 11 - resto
}

/** Gera um CPF fictício válido a partir de 9 dígitos arbitrários (nunca de pessoa real). */
export function gerarCPF(base9: number[]): string {
  const dv1 = calcularDigitoVerificador(base9, 10)
  const dv2 = calcularDigitoVerificador([...base9, dv1], 11)
  return [...base9, dv1, dv2].join('')
}

export const CPF_LOCADOR = gerarCPF([1, 2, 3, 4, 5, 6, 7, 8, 9])
export const CPF_INQUILINO = gerarCPF([9, 8, 7, 6, 5, 4, 3, 2, 1])

export function enderecoFicticio() {
  return {
    logradouro: 'Rua das Acácias',
    numero: '10',
    bairro: 'Centro',
    cidade: 'Cidade Fictícia',
    uf: 'SP' as const,
    cep: '01311000',
  }
}

export function pessoaFicticia(cpf: string, overrides: Partial<Pessoa> = {}): Pessoa {
  return {
    nome: 'Maria da Silva Fictícia',
    genero: 'f' as const,
    nacionalidade: { tipo: 'brasileira' as const },
    estadoCivil: 'casado' as const,
    profissao: 'Professora',
    rg: '1234567',
    cpf,
    ...overrides,
  }
}

export function meusDadosFicticio(): MeusDados {
  return {
    locadores: [pessoaFicticia(CPF_LOCADOR)],
    endereco: enderecoFicticio(),
    cidadeAssinatura: 'Cidade Fictícia',
    recebimento: { tipo: 'pix', chave: 'chave@exemplo-ficticio.br' },
  }
}

export function imovelFicticio(id = 'imovel-1'): Imovel {
  return {
    id,
    tipo: 'kitnet',
    apelido: 'Kitnet 3',
    endereco: enderecoFicticio(),
    identificacaoUnidade: 'kitnet 03',
    descricao: {
      quartos: 1,
      banheiros: 1,
      cozinha: 'conjugada',
      sala: false,
      vagaGaragem: false,
      observacao: undefined,
    },
    aluguelReferenciaCentavos: 90000,
    impostoTerritorial: 'IPTU',
    contas: {
      luz: 'inquilino-individual',
      agua: 'inquilino-individual',
      lixo: 'rateada',
      iptu: 'dono',
    },
  }
}

export function padroesFicticio(): Padroes {
  return {
    prazoMeses: 12,
    diaVencimento: 5,
    multaAtrasoPercentual: 10,
    jurosMesPercentual: 1,
    indiceReajuste: 'IGPM',
    garantiaHabitual: 'caucao',
    animais: 'proibido',
    veiculoVisitante: 'proibido',
    foro: { cidade: 'Cidade Fictícia', uf: 'SP' },
  }
}

/** Dados completos e válidos de um contrato — base para round-trip e testes de limite. */
export function contratoDadosFicticio(overrides: Partial<ContratoDados> = {}): ContratoDados {
  return {
    meusDados: meusDadosFicticio(),
    imovel: imovelFicticio(),
    inquilino: pessoaFicticia(CPF_INQUILINO, { nome: 'João de Souza Fictício', genero: 'm' }),
    dataInicio: { ano: 2026, mes: 3, dia: 1 },
    prazoMeses: 12,
    aluguelCentavos: 90000,
    diaVencimento: 5,
    multaAtrasoPercentual: 10,
    jurosMesPercentual: 1,
    indiceReajuste: 'IGPM',
    garantia: { tipo: 'caucao', valorCentavos: 180000 },
    regrasEfetivas: {
      animais: 'proibido',
      veiculoVisitante: 'proibido',
      foro: { cidade: 'Cidade Fictícia', uf: 'SP' },
    },
    testemunhas: [],
    cidadeAssinatura: 'Cidade Fictícia',
    dataAssinatura: { ano: 2026, mes: 3, dia: 1 },
    ...overrides,
  }
}

export function storeComDadosFicticio(): Store {
  return {
    ...storeVazio(),
    meusDados: meusDadosFicticio(),
    imoveis: [imovelFicticio()],
    padroes: padroesFicticio(),
    contratos: [
      {
        id: 'contrato-1',
        geradoEm: '2026-03-01T12:00:00.000Z',
        templateVersion: 1,
        dados: contratoDadosFicticio(),
      },
    ],
    rascunho: null,
  }
}

/**
 * Mesmo `Store` com um rascunho pela metade (passo 5) que já tem o imóvel escolhido e regras
 * próprias deste contrato (animais permitidos, veículo de visitante proibido).
 */
export function storeComRascunhoFicticio(): Store {
  return {
    ...storeComDadosFicticio(),
    rascunho: {
      passoAtual: 5,
      dados: {
        imovel: imovelFicticio(),
        aluguelCentavos: 90000,
        regrasEfetivas: {
          animais: 'permitido',
          veiculoVisitante: 'proibido',
          foro: { cidade: 'Cidade Fictícia', uf: 'SP' },
        },
      },
    },
  }
}

/** Imóvel como a v1 gravava: sem `impostoTerritorial` (o contrato sempre dizia IPTU). */
export function imovelV1Ficticio(imovel: Imovel = imovelFicticio()): Record<string, unknown> {
  const copia: Record<string, unknown> = { ...imovel }
  delete copia.impostoTerritorial
  return copia
}

/** Regra como a v1 gravava: booleano. A v1 não tinha "não mencionar". */
function regraV1(regra: RegraOpcional): boolean {
  if (regra === 'nao-mencionar') throw new Error('A v1 não tinha "nao-mencionar".')
  return regra === 'permitido'
}

/** Padrões ou regras do contrato como a v1 gravava (`animaisPermitidos`, booleanos). */
export function regrasV1Ficticias(
  regras: Pick<RegrasEfetivas, 'animais' | 'veiculoVisitante'>,
): Record<string, unknown> {
  const { animais, veiculoVisitante, ...resto } = regras
  return {
    ...resto,
    animaisPermitidos: regraV1(animais),
    veiculoVisitantePermitido: regraV1(veiculoVisitante),
  }
}

/**
 * Store como a v1 gravava no localStorage e no arquivo de cópia (`schemaVersion: 1`), com o
 * imóvel e as regras copiados na lista, nos padrões, no contrato gerado e no rascunho. Passa
 * por `JSON` como o armazenamento real, para não carregar `undefined` que um arquivo nunca teria.
 */
export function storeV1Ficticio(): Record<string, unknown> {
  const atual = storeComRascunhoFicticio()
  const rascunho = atual.rascunho
  const v1 = {
    ...atual,
    schemaVersion: 1,
    imoveis: atual.imoveis.map((imovel) => imovelV1Ficticio(imovel)),
    padroes: atual.padroes && regrasV1Ficticias(atual.padroes),
    contratos: atual.contratos.map((contrato) => ({
      ...contrato,
      dados: {
        ...contrato.dados,
        imovel: imovelV1Ficticio(contrato.dados.imovel),
        regrasEfetivas: regrasV1Ficticias(contrato.dados.regrasEfetivas),
      },
    })),
    rascunho: rascunho && {
      ...rascunho,
      dados: {
        ...rascunho.dados,
        imovel: rascunho.dados.imovel && imovelV1Ficticio(rascunho.dados.imovel),
        regrasEfetivas:
          rascunho.dados.regrasEfetivas && regrasV1Ficticias(rascunho.dados.regrasEfetivas),
      },
    },
  }
  return JSON.parse(JSON.stringify(v1)) as Record<string, unknown>
}

import { describe, expect, it } from 'vitest'
import type { ContratoDados, Fiador, Garantia, RegraOpcional } from '../armazenamento/esquema'
import { migrarEValidar } from '../armazenamento/migracoes'
import {
  CPF_INQUILINO,
  contratoDadosFicticio,
  enderecoFicticio,
  gerarCPF,
  imovelFicticio,
  meusDadosFicticio,
  pessoaFicticia,
  storeV1Ficticio,
} from '../armazenamento/fixtures.test-helpers'
import { gerarContrato, lintarReferenciasCondicionais } from '../dominio/motor/verificar'
import type { ContratoResolvido, Segmento } from '../dominio/motor/tipos'
import { cardinalFeminino, listar, montarEntrada } from './adaptador'
import { CONDICOES } from './condicoes'
import type { CondicaoId } from './condicoes'
import { CAMPOS, contratoResidencial, templateVersion } from './contrato-residencial'
import type { CampoId } from './contrato-residencial'

type Seg = Segmento<CampoId, CondicaoId>

const CPF_FIADOR = gerarCPF([1, 1, 2, 2, 3, 3, 4, 4, 5])
const CPF_CONJUGE = gerarCPF([5, 4, 4, 3, 3, 2, 2, 1, 1])
const CPF_SEGUNDO_LOCADOR = gerarCPF([2, 4, 6, 8, 1, 3, 5, 7, 9])
const CPF_TESTEMUNHA_1 = gerarCPF([3, 1, 4, 1, 5, 9, 2, 6, 5])
const CPF_TESTEMUNHA_2 = gerarCPF([2, 7, 1, 8, 2, 8, 1, 8, 2])

function fiadorFicticio(comConjuge: boolean): Fiador {
  return {
    ...pessoaFicticia(CPF_FIADOR, {
      nome: 'Carlos Pereira Fictício',
      genero: 'm',
      profissao: 'Comerciante',
    }),
    endereco: { ...enderecoFicticio(), logradouro: 'Avenida dos Ipês', numero: '250' },
    conjuge: comConjuge ? { nome: 'Ana Pereira Fictícia', cpf: CPF_CONJUGE } : undefined,
  }
}

const GARANTIAS: Array<[nome: string, garantia: Garantia]> = [
  ['fiador casado', { tipo: 'fiador', fiador: fiadorFicticio(true) }],
  ['fiador sem cônjuge', { tipo: 'fiador', fiador: fiadorFicticio(false) }],
  ['caução', { tipo: 'caucao', valorCentavos: 180000 }],
  ['aluguel antecipado', { tipo: 'antecipado' }],
  ['sem garantia', { tipo: 'nenhuma' }],
]

/** Contrato com todos os opcionais ligados (`cheio`) ou todos desligados. */
function dadosDeTeste(tipo: 'casa' | 'kitnet', garantia: Garantia, cheio: boolean): ContratoDados {
  const imovel = imovelFicticio()
  return contratoDadosFicticio({
    meusDados: cheio
      ? {
          ...meusDadosFicticio(),
          locadores: [
            pessoaFicticia(gerarCPF([1, 2, 3, 4, 5, 6, 7, 8, 9])),
            pessoaFicticia(CPF_SEGUNDO_LOCADOR, {
              nome: 'José da Silva Fictício',
              genero: 'm',
              profissao: 'Aposentado',
            }),
          ],
          recebimento: {
            tipo: 'conta',
            banco: 'Banco Fictício',
            agencia: '0001',
            conta: '12345-6',
            titular: 'Maria da Silva Fictícia',
          },
        }
      : meusDadosFicticio(),
    imovel: {
      ...imovel,
      tipo,
      identificacaoUnidade: cheio ? 'Unidade 03' : undefined,
      descricao: {
        quartos: cheio ? 2 : 0,
        banheiros: 1,
        cozinha: cheio ? 'separada' : 'conjugada',
        sala: cheio,
        vagaGaragem: cheio,
        observacao: cheio ? 'O imóvel é entregue com fogão e geladeira' : undefined,
      },
      contas: cheio
        ? { luz: 'inquilino-individual', agua: 'rateada', lixo: 'rateada', iptu: 'dono' }
        : { luz: 'dono', agua: 'dono', lixo: 'dono', iptu: 'dono' },
    },
    garantia,
    multaAtrasoPercentual: cheio ? 10 : 0,
    jurosMesPercentual: cheio ? 1 : 0,
    taxaPintura: cheio ? { totalCentavos: 80000, parcelaCentavos: 10000 } : undefined,
    regrasEfetivas: {
      // Mesmo significado da v1 (`animaisPermitidos: !cheio`): o snapshot do texto não muda.
      animais: cheio ? 'proibido' : 'permitido',
      veiculoVisitante: cheio ? 'proibido' : 'permitido',
      limiteMoradores: cheio ? 2 : undefined,
      foro: { cidade: 'Cidade Fictícia', uf: 'SP' },
    },
    testemunhas: cheio
      ? [
          { nome: 'Paula Testemunha Fictícia', cpf: CPF_TESTEMUNHA_1 },
          { nome: 'Rui Testemunha Fictício', cpf: CPF_TESTEMUNHA_2 },
        ]
      : [],
  })
}

function gerar(dados: ContratoDados): ContratoResolvido {
  const resultado = gerarContrato(montarEntrada(dados).entrada)
  if (resultado.status === 'erro') {
    throw new Error(`Geração falhou: ${JSON.stringify(resultado.erros)}`)
  }
  return resultado.valor
}

function paragrafosDe(contrato: ContratoResolvido): string[] {
  const juntar = (segmentos: { valor: string }[]) => segmentos.map((seg) => seg.valor).join('')
  return [
    juntar(contrato.preambulo),
    ...contrato.clausulas.flatMap((clausula) => [
      juntar(clausula.caput),
      ...clausula.paragrafos.map((paragrafo) => juntar(paragrafo.segmentos)),
    ]),
    juntar(contrato.localEData),
  ]
}

/**
 * Contrato inteiro como texto, para comparar com a referência da v1: título, preâmbulo, cada
 * cláusula com ordinal e título, cada parágrafo com o seu rótulo, local e data e o bloco de
 * assinaturas (parte e rótulo). Qualquer mudança em numeração, título ou rótulo aparece no diff.
 */
function contratoComoTexto(contrato: ContratoResolvido): string {
  const juntar = (segmentos: { valor: string }[]) => segmentos.map((seg) => seg.valor).join('')
  const linhas = [`# ${contrato.titulo}`, juntar(contrato.preambulo)]
  for (const clausula of contrato.clausulas) {
    linhas.push(`## Cláusula ${clausula.ordinal} [${clausula.id}] — ${clausula.titulo}`)
    linhas.push(juntar(clausula.caput))
    for (const paragrafo of clausula.paragrafos) {
      linhas.push(`${paragrafo.rotulo ?? '(sem rótulo)'} ${juntar(paragrafo.segmentos)}`)
    }
  }
  linhas.push(juntar(contrato.localEData))
  for (const assinatura of contrato.assinaturas) {
    linhas.push(`assinatura: ${assinatura.parte} / ${assinatura.rotulo}`)
  }
  return linhas.join('\n')
}

function percorrer(segmentos: Seg[], visitar: (segmento: Seg) => void): void {
  for (const segmento of segmentos) {
    visitar(segmento)
    if (segmento.t === 'condicional') percorrer(segmento.segmentos, visitar)
  }
}

function todosOsSegmentos(): Seg[] {
  const saida: Seg[] = []
  const coletar = (segmentos: Seg[]) => percorrer(segmentos, (seg) => saida.push(seg))
  coletar(contratoResidencial.preambulo)
  coletar(contratoResidencial.localEData)
  for (const clausula of contratoResidencial.clausulas) {
    coletar(clausula.caput)
    clausula.paragrafos.forEach((paragrafo) => coletar(paragrafo.segmentos))
  }
  return saida
}

describe('contrato residencial: toda combinação gera um texto limpo', () => {
  const combinacoes = (['casa', 'kitnet'] as const).flatMap((tipo) =>
    GARANTIAS.flatMap(([nome, garantia]) =>
      [true, false].map((cheio) => ({
        nome: `${tipo}, ${nome}, opcionais ${cheio ? 'ligados' : 'desligados'}`,
        dados: dadosDeTeste(tipo, garantia, cheio),
      })),
    ),
  )

  it.each(combinacoes)('$nome', ({ dados }) => {
    const paragrafos = paragrafosDe(gerar(dados))
    for (const paragrafo of paragrafos) {
      expect(paragrafo.trim()).not.toBe('')
      expect(paragrafo).not.toMatch(/undefined|null|NaN|\{\{|\[\[/)
      expect(paragrafo).not.toMatch(/ {2}| [,.;:]|,,|\.\.|;\.|,\./)
      expect(paragrafo.trim()).toMatch(/[.:]$/)
    }
  })
})

/**
 * Referência da v1: o arquivo de snapshot foi gerado com o código de `main` @ 6d75514
 * (templateVersion 1), com estes mesmos blocos de teste. Com IPTU, as quatro contas preenchidas
 * e regras equivalentes às da v1, o contrato inteiro — títulos, ordinais, rótulos de parágrafo e
 * assinaturas incluídos — precisa sair idêntico. Nunca regerar este snapshot com o código novo.
 */
describe('contrato residencial: texto da v1 preservado com IPTU', () => {
  const casos = (['casa', 'kitnet'] as const).flatMap((tipo) =>
    GARANTIAS.flatMap(([nome, garantia]) =>
      [true, false].map((cheio) => ({
        nome: `${tipo}, ${nome}, opcionais ${cheio ? 'ligados' : 'desligados'}`,
        dados: dadosDeTeste(tipo, garantia, cheio),
      })),
    ),
  )

  it.each(casos)('$nome', ({ dados }) => {
    expect(contratoComoTexto(gerar(dados))).toMatchSnapshot()
  })
})

describe('contrato residencial: contrato gerado pela v1', () => {
  it('lido depois da migração, sai com o mesmo texto', () => {
    const store = migrarEValidar(storeV1Ficticio())
    if (!('contratos' in store)) throw new Error('A migração da v1 falhou.')
    expect(contratoComoTexto(gerar(store.contratos[0].dados))).toMatchSnapshot()
  })
})

describe('contrato residencial: estrutura do conteúdo', () => {
  it('nenhuma referência aponta para cláusula que pode não existir', () => {
    expect(lintarReferenciasCondicionais(contratoResidencial.clausulas)).toEqual([])
  })

  it('ids de cláusula são únicos e toda referência aponta para um id existente', () => {
    const ids = contratoResidencial.clausulas.map((clausula) => clausula.id)
    expect(new Set(ids).size).toBe(ids.length)
    const referencias = todosOsSegmentos().flatMap((seg) => (seg.t === 'ref' ? [seg.clausula] : []))
    expect(referencias.length).toBeGreaterThan(0)
    for (const referencia of referencias) expect(ids).toContain(referencia)
  })

  it('todo campo e toda condição declarados são usados no texto', () => {
    const segmentos = todosOsSegmentos()
    const camposUsados = new Set(segmentos.flatMap((seg) => (seg.t === 'var' ? [seg.campo] : [])))
    const condicoesUsadas = new Set<string>(
      segmentos.flatMap((seg) => (seg.t === 'condicional' ? [seg.condicao] : [])),
    )
    for (const clausula of contratoResidencial.clausulas) {
      if (clausula.condicao) condicoesUsadas.add(clausula.condicao)
      for (const paragrafo of clausula.paragrafos) {
        if (paragrafo.condicao) condicoesUsadas.add(paragrafo.condicao)
      }
    }
    expect([...CAMPOS].filter((campo) => !camposUsados.has(campo))).toEqual([])
    expect([...CONDICOES].filter((condicao) => !condicoesUsadas.has(condicao))).toEqual([])
  })

  it('as partes só aparecem como segmento de parte, nunca como texto solto', () => {
    const textos = todosOsSegmentos().flatMap((seg) => (seg.t === 'texto' ? [seg.valor] : []))
    for (const texto of textos) expect(texto).not.toMatch(/LOCADOR|LOCATÁRIO|FIADOR/)
  })

  it('a versão do texto é a 3 (contrato novo sem data de assinatura)', () => {
    expect(templateVersion).toBe(3)
  })
})

describe('contrato residencial: data de assinatura escrita à mão', () => {
  const fecho = (dados: ContratoDados) => {
    const contrato = gerar(dados)
    return contrato.localEData.map((seg) => seg.valor).join('')
  }

  it('contrato novo, sem data: cidade e lacunas, que nunca quebram no meio', () => {
    const dados = contratoDadosFicticio()
    delete dados.dataAssinatura
    expect(fecho(dados)).toMatch(
      /^E, por estarem de acordo, .* de igual teor\. Cidade Fictícia, _____\u00a0de\u00a0_{20}\u00a0de\u00a0________\.$/,
    )
    expect(fecho(dados)).not.toMatch(/\d{4}/)
  })

  it('contrato antigo, com data no snapshot: o fecho continua com a data impressa', () => {
    expect(fecho(contratoDadosFicticio())).toMatch(/Cidade Fictícia, 1º de março de 2026\.$/)
  })
})

describe('contrato residencial: casos conferidos à mão', () => {
  it('casa sem fiador: 19 cláusulas, sem a palavra fiador e sem áreas comuns', () => {
    const contrato = gerar(dadosDeTeste('casa', { tipo: 'nenhuma' }, false))
    const texto = paragrafosDe(contrato).join('\n')
    expect(contrato.clausulas).toHaveLength(19)
    expect(contrato.clausulas.map((c) => c.titulo)).not.toContain('Das Áreas Comuns')
    expect(texto).not.toMatch(/fiador|fiança/i)
    expect(contrato.assinaturas.map((a) => a.rotulo)).toEqual(['LOCADOR', 'LOCATÁRIO'])
    expect(contrato.clausulas.at(-1)).toMatchObject({ titulo: 'Do Foro', ordinal: 'Décima Nona' })
  })

  it('juros e multa com fração saem com vírgula e por extenso, nunca multiplicados', () => {
    const dados = {
      ...dadosDeTeste('casa', { tipo: 'caucao', valorCentavos: 180000 }, true),
      multaAtrasoPercentual: 2.5,
      jurosMesPercentual: 0.33,
    }
    const texto = contratoComoTexto(gerar(dados))
    expect(texto).toContain('2,5% (dois vírgula cinco por cento)')
    expect(texto).toContain('0,33% (zero vírgula trinta e três por cento)')
    expect(texto).not.toMatch(/[^\d,](25|33)% /)
  })

  it('kitnet com fiador: 21 cláusulas e o fiador na assinatura', () => {
    const contrato = gerar(dadosDeTeste('kitnet', GARANTIAS[0][1], true))
    expect(contrato.clausulas).toHaveLength(21)
    expect(contrato.clausulas.at(-1)?.ordinal).toBe('Vigésima Primeira')
    expect(contrato.assinaturas.map((a) => a.rotulo)).toEqual(['LOCADOR', 'LOCATÁRIO', 'FIADOR'])
  })

  it('valores, datas e referências saem calculados', () => {
    const dados = dadosDeTeste('kitnet', { tipo: 'caucao', valorCentavos: 180000 }, true)
    const texto = paragrafosDe(gerar(dados)).join('\n')
    expect(texto).toContain('R$\u00a0900,00 (novecentos reais)')
    expect(texto).toContain(
      'caução em dinheiro no valor de R$\u00a01.800,00 (mil e oitocentos reais)',
    )
    expect(texto).toContain('prazo de 12 (doze) meses')
    expect(texto).toContain(
      'pela variação do IGP-M (Índice Geral de Preços do Mercado), calculado pela Fundação Getulio Vargas, acumulada no período.',
    )
    expect(texto).toContain('início em 1º de março de 2026 e término em 28 de fevereiro de 2027')
    expect(texto).toContain(
      'até o dia 5 (cinco) de cada mês, referente ao mês de locação já vencido',
    )
    expect(texto).toContain(
      'correção monetária pelo índice previsto na Cláusula Quinta, de multa de 10% (dez por cento) sobre o valor devido e de juros de mora de 1% (um por cento) ao mês',
    )
    expect(texto).toContain('no máximo, 2 (duas) pessoas.')
    expect(texto).toContain('em 2 (duas) vias de igual teor, na presença das testemunhas abaixo.')
    expect(texto).toContain('a kitnet identificada como “Unidade 03” situada na Rua das Acácias')
    expect(texto).toContain('composta de 2 (dois) quartos, sala, cozinha e 1 (um) banheiro.')
    expect(texto).toContain(
      'Observações sobre o imóvel: O imóvel é entregue com fogão e geladeira.',
    )
    expect(texto).toContain('junto com o aluguel: água e esgoto e taxa de coleta de lixo.')
  })

  it('sem multa e sem juros, o atraso cobra só a correção', () => {
    const texto = paragrafosDe(gerar(dadosDeTeste('casa', { tipo: 'nenhuma' }, false))).join('\n')
    expect(texto).toContain('correção monetária pelo índice previsto na Cláusula Quinta.')
  })

  it('aluguel antecipado cita o art. 42 e a cláusula do aluguel', () => {
    const texto = paragrafosDe(gerar(dadosDeTeste('casa', { tipo: 'antecipado' }, false))).join(
      '\n',
    )
    expect(texto).toContain('referente ao mês de locação a vencer')
    expect(texto).toContain('até o dia de vencimento previsto na Cláusula Quarta.')
  })

  it('dois donos entram juntos na qualificação e cada um tem a sua linha de assinatura', () => {
    const dados = dadosDeTeste('kitnet', GARANTIAS[0][1], true)
    const { entrada, linhasDeAssinatura } = montarEntrada(dados)
    expect(entrada.campos['locador.qualificacao']).toContain(
      '; ambos residentes e domiciliados na Rua das Acácias, nº 10, Centro, Cidade Fictícia/SP, CEP 01311-000',
    )
    expect(entrada.campos['locador.qualificacao']).toContain('brasileira, casada, professora')
    expect(entrada.campos['locador.qualificacao']).toContain('brasileiro, casado, aposentado')
    expect(linhasDeAssinatura.map((linha) => linha.papel)).toEqual([
      'LOCADOR',
      'LOCADOR',
      'LOCATÁRIO',
      'FIADOR',
      'CÔNJUGE DO FIADOR',
      'TESTEMUNHA',
      'TESTEMUNHA',
    ])
    expect(entrada.campos['contrato.vias']).toBe('3 (três)')
  })

  it('o inquilino sai qualificado com concordância de gênero', () => {
    const dados = contratoDadosFicticio({
      inquilino: pessoaFicticia(CPF_INQUILINO, {
        nome: 'Joana Lima Fictícia',
        genero: 'f',
        estadoCivil: 'viuvo',
        profissao: 'Costureira',
      }),
    })
    expect(montarEntrada(dados).entrada.campos['locatario.qualificacao']).toMatch(
      /^Joana Lima Fictícia, brasileira, viúva, costureira, portadora do RG nº 1234567 e inscrita no CPF sob o nº \d{3}\.\d{3}\.\d{3}-\d{2}$/,
    )
  })
})

describe('contrato residencial: imposto do imóvel e conta que não existe', () => {
  const ITR = 'ITR (Imposto sobre a Propriedade Territorial Rural)'
  const IPTU = 'IPTU (Imposto Predial e Territorial Urbano)'

  function comImovel(
    imposto: 'IPTU' | 'ITR',
    contas: ContratoDados['imovel']['contas'],
  ): ContratoDados {
    return contratoDadosFicticio({
      imovel: { ...imovelFicticio(), impostoTerritorial: imposto, contas },
    })
  }

  it('imóvel rural com o imposto pago pelo dono escreve ITR, nunca IPTU', () => {
    const dados = comImovel('ITR', {
      luz: 'inquilino-individual',
      agua: 'inquilino-individual',
      lixo: 'rateada',
      iptu: 'dono',
    })
    const texto = paragrafosDe(gerar(dados)).join('\n')
    expect(texto).toContain(`Ficam a cargo do LOCADOR: ${ITR}.`)
    expect(texto).not.toContain('IPTU')
  })

  it('o ITR entra na lista de quem paga, como o IPTU entrava', () => {
    const dados = comImovel('ITR', {
      luz: 'inquilino-individual',
      agua: 'inquilino-individual',
      lixo: 'inquilino-individual',
      iptu: 'inquilino-individual',
    })
    const texto = paragrafosDe(gerar(dados)).join('\n')
    expect(texto).toContain(
      `diretamente nos vencimentos: energia elétrica, água e esgoto, taxa de coleta de lixo e ${ITR}.`,
    )
  })

  it('com IPTU o nome do imposto continua o de antes', () => {
    const dados = comImovel('IPTU', {
      luz: 'inquilino-individual',
      agua: 'inquilino-individual',
      lixo: 'rateada',
      iptu: 'dono',
    })
    const texto = paragrafosDe(gerar(dados)).join('\n')
    expect(texto).toContain(`Ficam a cargo do LOCADOR: ${IPTU}.`)
    expect(texto).not.toContain('ITR')
  })

  it('água e lixo sem cobrança não aparecem no contrato', () => {
    const dados = comImovel('ITR', {
      luz: 'inquilino-individual',
      agua: 'nao-se-aplica',
      lixo: 'nao-se-aplica',
      iptu: 'dono',
    })
    const texto = paragrafosDe(gerar(dados)).join('\n')
    expect(texto).not.toMatch(/água|esgoto|lixo/i)
    expect(texto).toContain('diretamente nos vencimentos: energia elétrica.')
    expect(texto).toContain(`Ficam a cargo do LOCADOR: ${ITR}.`)
    expect(texto).not.toContain('Serão divididas entre as unidades')
  })

  it('lista que fica vazia some junto com o parágrafo dela', () => {
    const dados = comImovel('IPTU', {
      luz: 'inquilino-individual',
      agua: 'nao-se-aplica',
      lixo: 'nao-se-aplica',
      iptu: 'nao-se-aplica',
    })
    const entrada = montarEntrada(dados).entrada
    expect(entrada.condicoes.temContasDoInquilino).toBe(true)
    expect(entrada.condicoes.temContasRateadas).toBe(false)
    expect(entrada.condicoes.temContasDoLocador).toBe(false)
    const texto = paragrafosDe(gerar(dados)).join('\n')
    expect(texto).not.toMatch(/IPTU|ITR|Ficam a cargo do LOCADOR:/)
  })

  it('sem nenhuma conta, a cláusula de encargos some inteira e a numeração não tem buraco', () => {
    const semContas = gerar(
      comImovel('ITR', {
        luz: 'nao-se-aplica',
        agua: 'nao-se-aplica',
        lixo: 'nao-se-aplica',
        iptu: 'nao-se-aplica',
      }),
    )
    const comConta = gerar(
      comImovel('ITR', {
        luz: 'inquilino-individual',
        agua: 'nao-se-aplica',
        lixo: 'nao-se-aplica',
        iptu: 'nao-se-aplica',
      }),
    )
    const titulos = (c: ContratoResolvido) => c.clausulas.map((clausula) => clausula.titulo)
    const ordinais = (c: ContratoResolvido) => c.clausulas.map((clausula) => clausula.ordinal)

    expect(titulos(comConta)).toContain('Das Contas e dos Encargos')
    expect(titulos(semContas)).not.toContain('Das Contas e dos Encargos')
    expect(titulos(semContas)).toEqual(
      titulos(comConta).filter((titulo) => titulo !== 'Das Contas e dos Encargos'),
    )
    expect(semContas.clausulas).toHaveLength(comConta.clausulas.length - 1)
    expect(ordinais(semContas)).toEqual(ordinais(comConta).slice(0, -1))
    const texto = paragrafosDe(semContas).join('\n')
    expect(texto).not.toContain('as despesas do imóvel ficam divididas na forma desta cláusula')
    for (const paragrafo of paragrafosDe(semContas)) expect(paragrafo.trim()).not.toBe('')
  })
})

describe('contrato residencial: regras opcionais de animais e veículo de visitante', () => {
  function comRegras(
    animais: RegraOpcional,
    veiculoVisitante: RegraOpcional,
  ): { texto: string; uso: string[] } {
    const base = contratoDadosFicticio()
    const dados = contratoDadosFicticio({
      regrasEfetivas: { ...base.regrasEfetivas, animais, veiculoVisitante },
    })
    const contrato = gerar(dados)
    const uso = contrato.clausulas.find((c) => c.titulo === 'Das Regras de Uso')
    if (!uso) throw new Error('Cláusula de uso sumiu.')
    const juntar = (segmentos: { valor: string }[]) => segmentos.map((seg) => seg.valor).join('')
    return {
      texto: paragrafosDe(contrato).join('\n'),
      uso: [juntar(uso.caput), ...uso.paragrafos.map((p) => juntar(p.segmentos))],
    }
  }

  it('com as duas em "não mencionar", o contrato não cita animais nem veículos', () => {
    const { texto, uso } = comRegras('nao-mencionar', 'nao-mencionar')
    expect(texto).not.toMatch(/animai|veículo/i)
    expect(uso).toEqual([
      'O LOCATÁRIO usará o imóvel sem perturbar o sossego dos vizinhos, respeitando o silêncio no período da noite e as normas do município.',
      'O LOCATÁRIO responde pelo comportamento das pessoas que receber no imóvel.',
    ])
  })

  it('animais proibidos e veículo sem menção: só a proibição de animais aparece', () => {
    const { texto } = comRegras('proibido', 'nao-mencionar')
    expect(texto).toContain('Não é permitido manter animais no imóvel.')
    expect(texto).not.toMatch(/veículo/i)
  })

  it('animais permitidos escreve a permissão com a responsabilidade do inquilino', () => {
    const { texto } = comRegras('permitido', 'nao-mencionar')
    expect(texto).toContain('É permitido manter animais domésticos no imóvel')
    expect(texto).not.toContain('Não é permitido manter animais')
  })

  it('veículo proibido escreve a proibição; permitido não diz nada, como antes', () => {
    expect(comRegras('nao-mencionar', 'proibido').texto).toContain(
      'Veículos de visitantes não podem entrar nem ficar estacionados no imóvel.',
    )
    expect(comRegras('nao-mencionar', 'permitido').texto).not.toMatch(/veículo/i)
  })
})

describe('auxiliares do adaptador', () => {
  it('listar junta com vírgulas e "e"', () => {
    expect(listar([])).toBe('')
    expect(listar(['a'])).toBe('a')
    expect(listar(['a', 'b'])).toBe('a e b')
    expect(listar(['a', 'b', 'c'])).toBe('a, b e c')
  })

  it.each([
    [1, 'uma'],
    [2, 'duas'],
    [3, 'três'],
    [21, 'vinte e uma'],
    [22, 'vinte e duas'],
  ])('cardinalFeminino(%i) = %s', (n, esperado) => {
    expect(cardinalFeminino(n)).toBe(esperado)
  })
})

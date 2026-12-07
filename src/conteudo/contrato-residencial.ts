/**
 * Texto do contrato de locação residencial (casa e kitnet), redigido para este projeto
 * com base na Lei nº 8.245/91. ATENÇÃO: é um modelo que precisa da revisão de um
 * advogado antes do primeiro contrato real (PRD §Riscos 1). A revisão é feita sobre o
 * texto renderizado na tela de revisão (`#/revisao`), não sobre este arquivo.
 *
 * Como ler: cada cláusula tem um `caput` e parágrafos. `v('campo')` é uma variável
 * preenchida pelos dados do contrato; `ref('id')` vira o número da cláusula citada;
 * `se('condicao', ...)` só entra quando a condição vale; L, T e F são as partes.
 * Nenhum dado pessoal mora aqui.
 */

import type { Clausula, Conteudo } from '../dominio/motor/tipos'
import type { CondicaoId } from './condicoes'
import { criarEscrita } from './escrita'

export const CAMPOS = [
  'locador.qualificacao',
  'locatario.qualificacao',
  'fiador.qualificacao',
  'fiador.conjuge',
  'imovel.designacao',
  'imovel.endereco',
  'imovel.comodos',
  'imovel.observacao',
  'regras.limiteMoradores',
  'contrato.prazo',
  'contrato.dataInicio',
  'contrato.dataTermino',
  'aluguel.valor',
  'aluguel.diaVencimento',
  'pagamento.forma',
  'reajuste.indice',
  'atraso.multa',
  'atraso.juros',
  'contas.doInquilino',
  'contas.rateadas',
  'contas.doLocador',
  'caucao.valor',
  'pintura.total',
  'pintura.parcela',
  'foro.comarca',
  'contrato.vias',
  'contrato.localEData',
] as const

export type CampoId = (typeof CAMPOS)[number]

const { s, v, ref, parte, se } = criarEscrita<CampoId, CondicaoId>()

const L = parte('LOCADOR')
const T = parte('LOCATARIO')
const F = parte('FIADOR')

const CLAUSULAS: Clausula<CampoId, CondicaoId>[] = [
  {
    id: 'objeto',
    titulo: 'Do Imóvel',
    caput: s`O ${L} dá em locação ao ${T} ${v('imovel.designacao')} situada na ${v('imovel.endereco')}, composta de ${v('imovel.comodos')}.${se('temGaragem', s` O imóvel tem vaga de garagem, de uso exclusivo do ${T}.`)}`,
    paragrafos: [
      {
        condicao: 'temObservacaoImovel',
        segmentos: s`Observações sobre o imóvel: ${v('imovel.observacao')}`,
      },
      {
        segmentos: s`O ${T} declara ter visitado o imóvel e o recebe limpo e em condições de uso, com as instalações elétricas e hidráulicas funcionando, obrigando-se a devolvê-lo no mesmo estado, ressalvado o desgaste natural do uso normal.`,
      },
      {
        segmentos: s`Os defeitos existentes na entrega das chaves serão anotados em termo de vistoria assinado pelas partes, que passa a fazer parte deste contrato. O ${L} entregará ao ${T}, sempre que este pedir, a descrição do estado do imóvel (art. 22, V, da Lei nº 8.245/91).`,
      },
    ],
  },
  {
    id: 'destinacao',
    titulo: 'Da Destinação',
    caput: s`O imóvel destina-se exclusivamente à moradia do ${T} e de sua família, sendo proibido usá-lo para comércio, indústria ou qualquer outra finalidade.`,
    paragrafos: [
      {
        segmentos: s`O ${T} não poderá ceder, emprestar ou sublocar o imóvel, no todo ou em parte, sem o consentimento prévio e escrito do ${L} (art. 13 da Lei nº 8.245/91).`,
      },
      {
        condicao: 'temLimiteMoradores',
        segmentos: s`O imóvel poderá ser ocupado por, no máximo, ${v('regras.limiteMoradores')}.`,
      },
    ],
  },
  {
    id: 'prazo',
    titulo: 'Do Prazo',
    caput: s`A locação terá prazo de ${v('contrato.prazo')}, com início em ${v('contrato.dataInicio')} e término em ${v('contrato.dataTermino')}, data em que o ${T} se obriga a devolver o imóvel desocupado, sem necessidade de aviso ou notificação.`,
    paragrafos: [
      {
        segmentos: s`Terminado o prazo, se o ${T} continuar no imóvel sem oposição do ${L}, a locação fica prorrogada por prazo indeterminado, nas condições da Lei nº 8.245/91, mantidas as demais cláusulas deste contrato.`,
      },
    ],
  },
  {
    id: 'aluguel',
    titulo: 'Do Aluguel',
    caput: s`O aluguel mensal é de ${v('aluguel.valor')}, a ser pago até o dia ${v('aluguel.diaVencimento')} de cada mês${se('aluguelMesVencido', s`, referente ao mês de locação já vencido`)}${se('aluguelAntecipado', s`, referente ao mês de locação a vencer`)}.`,
    paragrafos: [
      {
        segmentos: s`O pagamento será feito por ${v('pagamento.forma')}. O comprovante vale como recibo, e o ${L} fornecerá recibo discriminado sempre que o ${T} pedir (art. 22, VI, da Lei nº 8.245/91).`,
      },
      {
        segmentos: s`O primeiro e o último aluguel serão proporcionais aos dias de ocupação, quando o período for menor que um mês.`,
      },
      {
        segmentos: s`Se o ${L} aceitar pagamento fora do prazo ou em valor diferente do devido, isso será mera tolerância e não altera este contrato.`,
      },
    ],
  },
  {
    id: 'reajuste',
    titulo: 'Do Reajuste',
    caput: s`O aluguel será reajustado a cada 12 (doze) meses, contados do início da locação, pela variação do ${v('reajuste.indice')}, acumulada no período.`,
    paragrafos: [
      {
        segmentos: s`Se esse índice for extinto ou deixar de ser divulgado, será usado o índice oficial que o substituir ou, na falta dele, outro que meça a inflação do período, escolhido de comum acordo.`,
      },
      {
        segmentos: s`Se a variação acumulada for negativa, o aluguel permanece no valor em vigor.`,
      },
    ],
  },
  {
    id: 'atraso',
    titulo: 'Do Atraso no Pagamento',
    caput: s`O aluguel ou encargo pago depois do vencimento será acrescido de correção monetária pelo índice previsto na Cláusula ${ref('reajuste')}${se('temMultaAtraso', s`, de multa de ${v('atraso.multa')} sobre o valor devido`)}${se('temJurosMora', s` e de juros de mora de ${v('atraso.juros')} ao mês, calculados proporcionalmente aos dias de atraso`)}.`,
    paragrafos: [
      {
        segmentos: s`A falta de pagamento do aluguel ou dos encargos autoriza a cobrança e a ação de despejo, na forma da Lei nº 8.245/91, ficando a cargo do ${T} as custas e os honorários advocatícios.`,
      },
    ],
  },
  {
    id: 'encargos',
    titulo: 'Das Contas e dos Encargos',
    // Todas as contas em "Não tem essa conta": sem divisão a descrever, a cláusula não existe.
    condicao: 'temContas',
    caput: s`Além do aluguel, as despesas do imóvel ficam divididas na forma desta cláusula.`,
    paragrafos: [
      {
        condicao: 'temContasDoInquilino',
        segmentos: s`Ficam a cargo do ${T}, que as pagará diretamente nos vencimentos: ${v('contas.doInquilino')}. O ${T} apresentará os comprovantes sempre que o ${L} pedir e na devolução do imóvel.`,
      },
      {
        condicao: 'temContasRateadas',
        segmentos: s`Serão divididas entre as unidades do imóvel e cobradas do ${T} junto com o aluguel: ${v('contas.rateadas')}. O ${L} mostrará a conta que deu origem à divisão sempre que o ${T} pedir.`,
      },
      {
        condicao: 'temContasDoLocador',
        segmentos: s`Ficam a cargo do ${L}: ${v('contas.doLocador')}.`,
      },
    ],
  },
  {
    id: 'garantia',
    titulo: 'Da Garantia',
    caput: [
      se(
        'temCaucao',
        s`Em garantia das obrigações deste contrato, o ${T} entrega ao ${L}, neste ato, caução em dinheiro no valor de ${v('caucao.valor')} (art. 38 da Lei nº 8.245/91).`,
      ),
      se(
        'temFiador',
        s`Em garantia das obrigações deste contrato, assina também o ${F}, na forma da Cláusula ${ref('fianca')}.`,
      ),
      se(
        'aluguelAntecipado',
        s`Esta locação não tem nenhuma das garantias do art. 37 da Lei nº 8.245/91. Por isso, na forma do art. 42 da mesma lei, o aluguel e os encargos de cada mês são pagos antecipadamente, até o dia de vencimento previsto na Cláusula ${ref('aluguel')}.`,
      ),
      se(
        'semGarantia',
        s`Esta locação é feita sem nenhuma das garantias previstas no art. 37 da Lei nº 8.245/91.`,
      ),
    ],
    paragrafos: [
      {
        condicao: 'temCaucao',
        segmentos: s`A caução será depositada em caderneta de poupança e devolvida ao ${T} ao final da locação, com os rendimentos do período, depois da entrega das chaves e descontados os débitos de aluguel, de encargos e de reparos que houver (art. 38, § 2º, da Lei nº 8.245/91).`,
      },
      {
        condicao: 'temCaucao',
        segmentos: s`O ${T} não poderá usar a caução para pagar aluguéis, nem mesmo os dos últimos meses da locação.`,
      },
    ],
  },
  {
    id: 'fianca',
    titulo: 'Da Fiança',
    condicao: 'temFiador',
    caput: s`O ${F} assina este contrato como fiador e principal pagador, respondendo solidariamente com o ${T} por todas as obrigações aqui assumidas, incluídos aluguéis, encargos, reajustes, multas, reparos e despesas de cobrança, até a efetiva devolução do imóvel com a entrega das chaves, ainda que a locação seja prorrogada por prazo indeterminado (art. 39 da Lei nº 8.245/91).`,
    paragrafos: [
      {
        segmentos: s`O ${F} renuncia ao benefício de ordem previsto no art. 827 do Código Civil.`,
      },
      {
        condicao: 'fiadorComConjuge',
        segmentos: s`${v('fiador.conjuge')}, cônjuge do ${F}, assina este contrato para dar a sua concordância com a fiança (art. 1.647, III, do Código Civil).`,
      },
      {
        segmentos: s`Em caso de morte, incapacidade, insolvência ou mudança de endereço do ${F} sem aviso ao ${L}, o ${T} apresentará novo fiador ou outra garantia em 30 (trinta) dias, contados da notificação (art. 40 da Lei nº 8.245/91).`,
      },
    ],
  },
  {
    id: 'conservacao',
    titulo: 'Da Conservação e dos Reparos',
    caput: s`O ${T} obriga-se a manter o imóvel limpo e conservado e a consertar de imediato, por sua conta, os danos causados por ele, por seus familiares, dependentes ou visitantes (art. 23, V, da Lei nº 8.245/91).`,
    paragrafos: [
      {
        segmentos: s`Cabem ao ${L} os reparos de defeitos anteriores à locação e os de estrutura do imóvel, como telhado, fundações e instalações embutidas, desde que não tenham sido causados por mau uso (art. 22 da Lei nº 8.245/91).`,
      },
      {
        segmentos: s`O ${T} avisará o ${L}, assim que perceber, de qualquer dano ou defeito cujo conserto caiba a este (art. 23, IV, da Lei nº 8.245/91).`,
      },
    ],
  },
  {
    id: 'benfeitorias',
    titulo: 'Das Obras e Benfeitorias',
    caput: s`O ${T} não poderá fazer obras, reformas ou alterações no imóvel sem autorização prévia e escrita do ${L} (art. 23, VI, da Lei nº 8.245/91).`,
    paragrafos: [
      {
        segmentos: s`As benfeitorias necessárias serão indenizadas pelo ${L}. As demais, mesmo autorizadas, ficam incorporadas ao imóvel sem direito a indenização nem a retenção, salvo acordo escrito em contrário; as que puderem ser retiradas sem dano ao imóvel poderão ser levadas pelo ${T} ao final da locação.`,
      },
    ],
  },
  {
    id: 'vistoria',
    titulo: 'Das Visitas ao Imóvel',
    caput: s`O ${L} poderá vistoriar o imóvel, pessoalmente ou por pessoa que indicar, em dia e hora combinados antes com o ${T} (art. 23, IX, da Lei nº 8.245/91).`,
    paragrafos: [
      {
        segmentos: s`Se o imóvel for posto à venda, o ${T} permitirá a visita dos interessados, também em dia e hora combinados.`,
      },
    ],
  },
  {
    id: 'uso',
    titulo: 'Das Regras de Uso',
    caput: s`O ${T} usará o imóvel sem perturbar o sossego dos vizinhos, respeitando o silêncio no período da noite e as normas do município.`,
    paragrafos: [
      {
        condicao: 'animaisProibidos',
        segmentos: s`Não é permitido manter animais no imóvel.`,
      },
      {
        condicao: 'animaisPermitidos',
        segmentos: s`É permitido manter animais domésticos no imóvel, desde que não causem dano, sujeira ou incômodo aos vizinhos. O ${T} responde pelos prejuízos que eles causarem.`,
      },
      {
        condicao: 'veiculosVisitantesProibidos',
        segmentos: s`Veículos de visitantes não podem entrar nem ficar estacionados no imóvel.`,
      },
      {
        segmentos: s`O ${T} responde pelo comportamento das pessoas que receber no imóvel.`,
      },
    ],
  },
  {
    id: 'areas-comuns',
    titulo: 'Das Áreas Comuns',
    variante: 'kitnet',
    caput: s`As áreas de uso comum, como corredores, pátio, lavanderia e portão de entrada, serão usadas pelo ${T} junto com os demais moradores e devem ficar limpas e desimpedidas, sendo proibido guardar objetos nelas.`,
    paragrafos: [
      {
        segmentos: s`O portão de entrada deve ser mantido fechado, e as chaves ou controles de acesso não podem ser copiados nem entregues a terceiros sem autorização do ${L}.`,
      },
    ],
  },
  {
    id: 'devolucao',
    titulo: 'Da Devolução do Imóvel',
    caput: s`Ao final da locação, o ${T} devolverá o imóvel limpo, desocupado e no estado em que o recebeu, ressalvado o desgaste natural, com as contas sob sua responsabilidade pagas.`,
    paragrafos: [
      {
        segmentos: s`A locação só termina com a entrega das chaves ao ${L}, mediante recibo. Até essa data, continuam devidos o aluguel e os encargos.`,
      },
      {
        segmentos: s`Na devolução, as partes farão vistoria em conjunto. Os danos encontrados serão consertados pelo ${T} ou pagos ao ${L}.`,
      },
      {
        condicao: 'temTaxaPintura',
        segmentos: s`O ${T} pagará ao ${L} o valor de ${v('pintura.total')}, em parcelas mensais de ${v('pintura.parcela')} cobradas junto com o aluguel, destinado à pintura do imóvel ao final da locação. Pago esse valor, o ${T} fica dispensado de pintar o imóvel na devolução.`,
      },
      {
        condicao: 'semTaxaPintura',
        segmentos: s`O ${T} devolverá o imóvel com a pintura no estado em que a recebeu, ressalvado o desgaste natural.`,
      },
    ],
  },
  {
    id: 'rescisao',
    titulo: 'Da Devolução Antes do Prazo',
    caput: s`Se o ${T} devolver o imóvel antes do término do prazo, pagará multa equivalente a 3 (três) aluguéis em vigor, reduzida na proporção do tempo de contrato já cumprido (art. 4º da Lei nº 8.245/91).`,
    paragrafos: [
      {
        segmentos: s`O ${T} fica dispensado dessa multa se a devolução decorrer de transferência de emprego para outra cidade, determinada pelo empregador, desde que avise o ${L} por escrito com 30 (trinta) dias de antecedência (art. 4º, parágrafo único, da Lei nº 8.245/91).`,
      },
      {
        segmentos: s`Prorrogada a locação por prazo indeterminado, o ${T} poderá devolver o imóvel a qualquer tempo, avisando o ${L} por escrito com 30 (trinta) dias de antecedência. Sem esse aviso, pagará o valor de 1 (um) mês de aluguel e encargos (art. 6º da Lei nº 8.245/91).`,
      },
      {
        segmentos: s`Durante o prazo deste contrato, o ${L} não poderá pedir o imóvel de volta, salvo nos casos previstos em lei.`,
      },
    ],
  },
  {
    id: 'infracoes',
    titulo: 'Das Infrações',
    caput: s`A parte que descumprir obrigação deste contrato e não corrigir a falta em 15 (quinze) dias, contados da notificação por escrito, pagará à outra multa de 1 (um) aluguel em vigor, sem prejuízo da rescisão do contrato e da indenização dos prejuízos.`,
    paragrafos: [
      {
        segmentos: s`Essa multa não se soma à multa por atraso de pagamento, prevista na Cláusula ${ref('atraso')}, nem à multa por devolução antes do prazo, prevista na Cláusula ${ref('rescisao')}: cada falta tem uma única penalidade.`,
      },
    ],
  },
  {
    id: 'venda',
    titulo: 'Da Venda do Imóvel',
    caput: s`Se o ${L} decidir vender o imóvel, o ${T} terá preferência para comprá-lo nas mesmas condições oferecidas a terceiros, devendo responder em 30 (trinta) dias, contados da comunicação por escrito (arts. 27 e 28 da Lei nº 8.245/91).`,
    paragrafos: [],
  },
  {
    id: 'sucessao',
    titulo: 'Do Falecimento das Partes',
    caput: s`Se o ${L} falecer, a locação continua com os herdeiros. Se o ${T} falecer, continua com o cônjuge, o companheiro ou os herdeiros que moravam no imóvel (arts. 10 e 11 da Lei nº 8.245/91).`,
    paragrafos: [],
  },
  {
    id: 'comunicacoes',
    titulo: 'Das Comunicações',
    caput: s`As comunicações entre as partes serão feitas por escrito, valendo carta, e-mail ou mensagem de aplicativo, desde que haja confirmação de recebimento.`,
    paragrafos: [],
  },
  {
    id: 'foro',
    titulo: 'Do Foro',
    caput: s`Fica eleito o foro da comarca de ${v('foro.comarca')} para resolver as questões decorrentes deste contrato.`,
    paragrafos: [],
  },
]

export const contratoResidencial: Conteudo<CampoId, CondicaoId> = {
  titulo: 'Contrato de Locação Residencial',
  rotulosDePartes: {
    LOCADOR: 'LOCADOR',
    LOCATARIO: 'LOCATÁRIO',
    FIADOR: 'FIADOR',
  },
  preambulo: s`Pelo presente instrumento particular de locação residencial, são partes: como ${L}, ${v('locador.qualificacao')}; como ${T}, ${v('locatario.qualificacao')}${se('temFiador', s`; e, como ${F}, ${v('fiador.qualificacao')}`)}. As partes têm entre si justo e contratado o que segue, nos termos da Lei nº 8.245, de 18 de outubro de 1991 (Lei do Inquilinato). As palavras ${L} e ${T}${se('temFiador', s`, assim como ${F},`)} designam as pessoas acima qualificadas, no singular ou no plural, no masculino ou no feminino.`,
  clausulas: CLAUSULAS,
  localEData: s`E, por estarem de acordo, as partes assinam este contrato em ${v('contrato.vias')} vias de igual teor${se('temTestemunhas', s`, na presença das testemunhas abaixo`)}. ${v('contrato.localEData')}.`,
}

/**
 * Versão do texto. Aumenta a cada mudança de redação e fica gravada em cada contrato
 * gerado, para saber com qual texto ele saiu.
 *
 * - 1: texto original.
 * - 2: imóvel rural escreve ITR no lugar do IPTU, e conta que o imóvel não tem fica fora das
 *   listas de contas. Com IPTU e as quatro contas preenchidas, o texto é idêntico ao da 1
 *   (snapshot em `__snapshots__/contrato-residencial.test.ts.snap`).
 * - 3: contrato novo não traz data de assinatura: o fecho sai com a cidade e lacunas para a data
 *   escrita à mão ("Cidade, _____ de ____ de ____."). Snapshot antigo, com `dataAssinatura`,
 *   continua saindo com a data, idêntico ao da 1 e da 2.
 */
export const templateVersion = 3

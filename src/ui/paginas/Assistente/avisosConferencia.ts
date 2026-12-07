/**
 * Transforma issues do `contratoDadosSchema.safeParse` (passo 5, `docs/UX.md` §6) em avisos
 * "o que falta, em frase simples, com o caminho para o campo" — RF-04 ("Falta o CPF do
 * inquilino para gerar o contrato."). A mensagem já vem em português de `armazenamento/esquema.ts`
 * (fonte única); aqui só se decide a rota de "Corrigir" a partir do primeiro nível do caminho.
 */
import type { NomeRota } from '../../navegacao'

const ROTA_POR_CAMPO_RAIZ: Record<string, NomeRota> = {
  meusDados: 'meus-dados',
  imovel: 'contrato/imovel',
  inquilino: 'contrato/inquilino',
  dataInicio: 'contrato/datas-valores',
  prazoMeses: 'contrato/datas-valores',
  aluguelCentavos: 'contrato/datas-valores',
  diaVencimento: 'contrato/datas-valores',
  multaAtrasoPercentual: 'contrato/datas-valores',
  jurosMesPercentual: 'contrato/datas-valores',
  indiceReajuste: 'contrato/datas-valores',
  taxaPintura: 'contrato/datas-valores',
  garantia: 'contrato/garantia',
  regrasEfetivas: 'contrato/conferir',
  testemunhas: 'contrato/conferir',
  cidadeAssinatura: 'contrato/conferir',
}

export interface AvisoConferencia {
  chave: string
  mensagem: string
  rota: NomeRota
}

export interface IssueMinima {
  path: PropertyKey[]
  message: string
}

/** Uma issue por combinação única (campo raiz + mensagem) — o mesmo campo pode gerar issues
 * repetidas (ex.: a `superRefine` do teto da caução junto com algum outro refinamento). */
export function avisosDeValidacao(issues: IssueMinima[]): AvisoConferencia[] {
  const vistos = new Set<string>()
  const avisos: AvisoConferencia[] = []
  for (const issue of issues) {
    const campoRaiz = String(issue.path[0] ?? '')
    const chave = `${campoRaiz}:${issue.message}`
    if (vistos.has(chave)) continue
    vistos.add(chave)
    avisos.push({
      chave,
      mensagem: issue.message,
      rota: ROTA_POR_CAMPO_RAIZ[campoRaiz] ?? 'contrato/conferir',
    })
  }
  return avisos
}

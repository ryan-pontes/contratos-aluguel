/**
 * Estado de formulário + conversão + validação do passo 3 (datas e valores, `docs/UX.md` §4).
 * Fonte única de validação: os campos escalares (`dataInicio`, `aluguelCentavos`,
 * `diaVencimento`, `prazoMeses`, `multaAtrasoPercentual`, `jurosMesPercentual`,
 * `indiceReajuste`) são raiz de `Rascunho['dados']` (`contratoDadosBase` em
 * `armazenamento/esquema.ts`) — `rascunhoSchema.shape.dados` já é esse objeto parcial exportado,
 * então validar um campo aqui chama exatamente a mesma regra/mensagem do esquema, sem
 * reescrevê-la (`esquema.ts` não exporta os validadores internos como `diaDoMes()` isolados).
 *
 * `taxaPintura`: o esquema só guarda `{ totalCentavos, parcelaCentavos }` — "número de parcelas"
 * é um campo só de tela (não persistido), usado para calcular `parcelaCentavos` (nunca
 * digitado, UX §4). Reabrir um rascunho com `taxaPintura` já salvo deriva de volta o número de
 * parcelas por `Math.round(total / parcela)` — aproximação aceitável só para continuar editando.
 */
import { rascunhoSchema, type IndiceReajuste, type Rascunho } from '../../../armazenamento/esquema'
import type { DataCivil } from '../../../dominio/datas'
import { erroDoCampo, MSG_CAMPO_OBRIGATORIO } from '../../validacaoCampos'
import { analisarPercentual, erroDoPercentual, formatarPercentual } from '../../percentual'

const SCHEMA_DADOS = rascunhoSchema.shape.dados

export interface DatasValoresCampos {
  dataInicio: DataCivil | null
  aluguelCentavos: number
  diaVencimento: string
  prazoMeses: string
  multaAtrasoPercentual: string
  jurosMesPercentual: string
  indiceReajuste: IndiceReajuste | null
  temTaxaPintura: boolean
  taxaPinturaTotalCentavos: number
  taxaPinturaParcelas: string
}

export type CampoDeDatasValores = keyof DatasValoresCampos
export type ErrosDatasValores = Partial<Record<CampoDeDatasValores, string>>

function paraNumero(texto: string): number | undefined {
  return texto === '' ? undefined : Number(texto)
}

/** Parcela calculada (nunca digitada) — arredonda para o centavo mais próximo. */
export function calcularParcelaPintura(totalCentavos: number, parcelas: number): number {
  if (parcelas <= 0) return 0
  return Math.round(totalCentavos / parcelas)
}

export function datasValoresCamposDoRascunho(
  dados: Partial<Rascunho['dados']>,
): DatasValoresCampos {
  const parcelas =
    dados.taxaPintura && dados.taxaPintura.parcelaCentavos > 0
      ? Math.round(dados.taxaPintura.totalCentavos / dados.taxaPintura.parcelaCentavos)
      : 0
  return {
    dataInicio: dados.dataInicio ?? null,
    aluguelCentavos: dados.aluguelCentavos ?? 0,
    diaVencimento: dados.diaVencimento !== undefined ? String(dados.diaVencimento) : '',
    prazoMeses: dados.prazoMeses !== undefined ? String(dados.prazoMeses) : '',
    multaAtrasoPercentual:
      dados.multaAtrasoPercentual !== undefined
        ? formatarPercentual(dados.multaAtrasoPercentual)
        : '',
    jurosMesPercentual:
      dados.jurosMesPercentual !== undefined ? formatarPercentual(dados.jurosMesPercentual) : '',
    indiceReajuste: dados.indiceReajuste ?? null,
    temTaxaPintura: dados.taxaPintura !== undefined,
    taxaPinturaTotalCentavos: dados.taxaPintura?.totalCentavos ?? 0,
    taxaPinturaParcelas: parcelas > 0 ? String(parcelas) : '',
  }
}

/** Patch pronto para `mesclarDadosRascunho`/`avancarPasso` — `undefined` quando o campo ainda
 * não é um valor válido (evita gravar, por exemplo, `prazoMeses: NaN`). */
export function patchDeDatasValores(campos: DatasValoresCampos): Partial<Rascunho['dados']> {
  const parcelas = paraNumero(campos.taxaPinturaParcelas)
  const taxaPintura =
    campos.temTaxaPintura && campos.taxaPinturaTotalCentavos > 0 && parcelas && parcelas > 0
      ? {
          totalCentavos: campos.taxaPinturaTotalCentavos,
          parcelaCentavos: calcularParcelaPintura(campos.taxaPinturaTotalCentavos, parcelas),
        }
      : undefined

  return {
    dataInicio: campos.dataInicio ?? undefined,
    aluguelCentavos: campos.aluguelCentavos > 0 ? campos.aluguelCentavos : undefined,
    diaVencimento: paraNumero(campos.diaVencimento),
    prazoMeses: paraNumero(campos.prazoMeses),
    multaAtrasoPercentual: analisarPercentual(campos.multaAtrasoPercentual),
    jurosMesPercentual: analisarPercentual(campos.jurosMesPercentual),
    indiceReajuste: campos.indiceReajuste ?? undefined,
    taxaPintura,
  }
}

export function erroDoCampoDatasValores(
  campos: DatasValoresCampos,
  campo: CampoDeDatasValores,
): string | null {
  switch (campo) {
    case 'dataInicio':
      return campos.dataInicio === null
        ? MSG_CAMPO_OBRIGATORIO
        : erroDoCampo(campos.dataInicio, SCHEMA_DADOS, patchDeDatasValores(campos), ['dataInicio'])
    case 'aluguelCentavos':
      return erroDoCampo(
        campos.aluguelCentavos === 0 ? '' : campos.aluguelCentavos,
        SCHEMA_DADOS,
        patchDeDatasValores(campos),
        ['aluguelCentavos'],
      )
    case 'indiceReajuste':
      return campos.indiceReajuste === null ? MSG_CAMPO_OBRIGATORIO : null
    case 'temTaxaPintura':
      return null
    case 'taxaPinturaTotalCentavos':
      if (!campos.temTaxaPintura) return null
      return campos.taxaPinturaTotalCentavos === 0 ? MSG_CAMPO_OBRIGATORIO : null
    case 'taxaPinturaParcelas':
      if (!campos.temTaxaPintura) return null
      return campos.taxaPinturaParcelas === '' ? MSG_CAMPO_OBRIGATORIO : null
    case 'multaAtrasoPercentual':
    case 'jurosMesPercentual':
      return erroDoPercentual(campos[campo], () =>
        erroDoCampo(campos[campo], SCHEMA_DADOS, patchDeDatasValores(campos), [campo]),
      )
    case 'diaVencimento':
    case 'prazoMeses':
      return erroDoCampo(campos[campo], SCHEMA_DADOS, patchDeDatasValores(campos), [campo])
  }
}

const CAMPOS_OBRIGATORIOS: CampoDeDatasValores[] = [
  'dataInicio',
  'aluguelCentavos',
  'diaVencimento',
  'prazoMeses',
  'multaAtrasoPercentual',
  'jurosMesPercentual',
  'indiceReajuste',
  'temTaxaPintura',
  'taxaPinturaTotalCentavos',
  'taxaPinturaParcelas',
]

export function todosOsErrosDatasValores(campos: DatasValoresCampos): ErrosDatasValores {
  const erros: ErrosDatasValores = {}
  for (const campo of CAMPOS_OBRIGATORIOS) {
    const mensagem = erroDoCampoDatasValores(campos, campo)
    if (mensagem) erros[campo] = mensagem
  }
  return erros
}

export function datasValoresValido(campos: DatasValoresCampos): boolean {
  return Object.keys(todosOsErrosDatasValores(campos)).length === 0
}

/**
 * Frases em linguagem do dia a dia para os blocos da conferência (`docs/UX.md` §6) — datas em
 * formato numérico curto (`dd/mm/aaaa`, diferente da data por extenso do passo 3), termo
 * calculado por `calcularTerminoContrato` (nunca reimplementado aqui).
 */
import { cpfFormatado } from '../../../dominio/cpf'
import { calcularTerminoContrato, type DataCivil } from '../../../dominio/datas'
import { valorPorExtenso } from '../../../dominio/extenso'
import type { Garantia, Imovel, Pessoa } from '../../../armazenamento/esquema'
import { formatarCentavos } from '../../mascaras'

function dataCurta(data: DataCivil): string {
  const dia = String(data.dia).padStart(2, '0')
  const mes = String(data.mes).padStart(2, '0')
  return `${dia}/${mes}/${data.ano}`
}

/** `valorPorExtenso` só cobre até R$ 999.999,99 — um aluguel grande o bastante faz o teto legal
 * de 3 aluguéis (caução) passar desse domínio; aqui cai para só o valor formatado, sem o
 * parêntese por extenso, em vez de deixar a tela quebrar (mesma defesa de `Passo3DatasValores`). */
function valorComExtenso(centavos: number): string {
  try {
    return `R$ ${formatarCentavos(centavos)} (${valorPorExtenso(centavos)})`
  } catch {
    return `R$ ${formatarCentavos(centavos)}`
  }
}

/** "Rua das Flores, 100, kitnet 03 — aluguel de R$ 900,00." (UX §6, literal). */
export function resumoImovel(imovel: Imovel, aluguelCentavos: number): string {
  const unidade =
    imovel.tipo === 'kitnet' && imovel.identificacaoUnidade
      ? `, ${imovel.identificacaoUnidade}`
      : ''
  return `${imovel.endereco.logradouro}, ${imovel.endereco.numero}${unidade} — aluguel de R$ ${formatarCentavos(aluguelCentavos)}.`
}

/** "João Lima, CPF 123.456.789-09." (UX §6, literal). */
export function resumoInquilino(inquilino: Pessoa): string {
  return `${inquilino.nome}, CPF ${cpfFormatado(inquilino.cpf)}.`
}

/** "De 01/03/2026 a 28/02/2027, vencimento todo dia 5." (UX §6, literal). */
export function resumoDatasValores(
  dataInicio: DataCivil,
  prazoMeses: number,
  diaVencimento: number,
): string {
  const termino = calcularTerminoContrato(dataInicio, prazoMeses)
  return `De ${dataCurta(dataInicio)} a ${dataCurta(termino)}, vencimento todo dia ${diaVencimento}.`
}

/** "Caução de R$ 2.000,00 (dois mil reais)." (UX §6, literal) — demais tipos não têm frase de
 * UX; seguem o mesmo formato "frase simples", decisão do coordenador. */
export function resumoGarantia(garantia: Garantia, aluguelCentavos: number): string {
  switch (garantia.tipo) {
    case 'fiador':
      return `Fiador: ${garantia.fiador.nome}, CPF ${cpfFormatado(garantia.fiador.cpf)}.`
    case 'caucao':
      return `Caução de ${valorComExtenso(garantia.valorCentavos)}.`
    case 'antecipado':
      return `Aluguel adiantado de ${valorComExtenso(aluguelCentavos)} (um mês).`
    case 'nenhuma':
      return 'Sem garantia.'
  }
}

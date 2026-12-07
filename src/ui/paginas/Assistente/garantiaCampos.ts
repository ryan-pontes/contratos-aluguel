/**
 * Tipo de garantia (`docs/UX.md` §5) — 4 cartões (decisão do coordenador: UX descreve 3, mas o
 * esquema tem 4 valores em `garantiaSchema`; "sem garantia" virou dois cartões distintos,
 * "com aluguel adiantado" e "sem garantia" mesmo, para cobrir os 4 valores sem ambiguidade — ver
 * desvio registrado no fechamento da story). A caução usa `contratoDadosSchema` (não
 * `rascunhoSchema.shape.dados`, que não tem o `superRefine` do teto legal) para o teto de 3
 * aluguéis ser decidido pela mesma regra de `armazenamento/esquema.ts`, nunca reimplementada
 * aqui — só o texto da mensagem (UX §5, literal) e o valor do teto para interpolar nela vêm
 * calculados nesta tela.
 */
import {
  contratoDadosSchema,
  type Garantia,
  type MeusDados,
  type Rascunho,
} from '../../../armazenamento/esquema'

export type TipoGarantia = Garantia['tipo']

export interface CartaoGarantia {
  valor: TipoGarantia
  rotulo: string
  descricao: string
}

export const CARTOES_GARANTIA: CartaoGarantia[] = [
  {
    valor: 'fiador',
    rotulo: 'Fiador',
    descricao: 'Uma pessoa de confiança assume o pagamento se o inquilino não pagar.',
  },
  {
    valor: 'caucao',
    rotulo: 'Caução',
    descricao: 'O inquilino deixa um valor em dinheiro guardado, devolvido no fim do contrato.',
  },
  {
    valor: 'antecipado',
    rotulo: 'Sem garantia, com aluguel adiantado',
    descricao: 'O inquilino paga o primeiro mês de aluguel adiantado, sem fiador nem caução.',
  },
  {
    valor: 'nenhuma',
    rotulo: 'Sem garantia',
    descricao: 'Sem fiador, caução ou aluguel adiantado.',
  },
]

/** `true` quando o valor digitado da caução viola o teto legal (Lei 8.245/91, art. 38 §2º) —
 * decidido pelo mesmo `contratoDadosSchema` que bloqueia a geração, nunca por uma conta própria
 * aqui. Usa `meusDados`/o resto do rascunho só para completar o candidato exigido pelo esquema;
 * qualquer outro campo ausente não interfere (`erroDoCampo`/aqui só olha o issue da caução). */
export function caucaoExcedeLimite(
  valorCentavos: number,
  dadosRascunho: Rascunho['dados'],
  meusDados: MeusDados | null,
): boolean {
  if (valorCentavos <= 0) return false
  const candidato = {
    ...dadosRascunho,
    meusDados,
    garantia: { tipo: 'caucao' as const, valorCentavos },
  }
  const resultado = contratoDadosSchema.safeParse(candidato)
  if (resultado.success) return false
  return resultado.error.issues.some((issue) => issue.path.join('.') === 'garantia.valorCentavos')
}

/** Título do passo 4b por tipo — também usado como `Layout.titulo` para o foco automático
 * (`useFocoDeRota`) refocar o `<h1>` ao trocar de tela dentro da mesma rota (4a → 4b). */
export function tituloDoTipoDeGarantia(tipo: TipoGarantia): string {
  switch (tipo) {
    case 'fiador':
      return 'Dados do fiador'
    case 'caucao':
      return 'Valor da caução'
    case 'antecipado':
      return 'Aluguel adiantado'
    case 'nenhuma':
      return 'Sem garantia'
  }
}

/** Mensagem literal de UX §5, com o teto deste contrato interpolado. */
export function mensagemCaucaoExcedida(
  aluguelCentavos: number,
  formatarReais: (c: number) => string,
): string {
  const teto = aluguelCentavos * 3
  return `O valor da caução não pode passar de 3 aluguéis (neste contrato, R$ ${formatarReais(teto)}). Diminua o valor ou escolha outra garantia.`
}

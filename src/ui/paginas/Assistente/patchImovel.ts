/**
 * Monta o patch do `Rascunho.dados` ao escolher o imóvel no passo 1 (`docs/UX.md` §4, decisão
 * do coordenador): cópia do imóvel, aluguel de referência, e os padrões do casal (prazo, dia de
 * vencimento, multa, juros, índice, regras, foro) — "garantia habitual" não entra aqui porque
 * não é um valor que já complete `Garantia` (precisa dos dados do passo 4); o passo 4a lê
 * `Padroes.garantiaHabitual` direto do `Store` só para pré-marcar o cartão.
 *
 * Sem `Store.padroes` (editado fora do fluxo guiado, raro): cai num padrão de fábrica razoável
 * em vez de bloquear o assistente — decisão do coordenador, já que `docs/UX.md` não cobre esse
 * caso e as stories 08/09 não podem alterar `armazenamento/esquema.ts` para exigi-lo.
 */
import type { Imovel, MeusDados, Padroes, Rascunho } from '../../../armazenamento/esquema'

const PADRAO_DE_FABRICA = {
  prazoMeses: 12,
  diaVencimento: 5,
  multaAtrasoPercentual: 0,
  jurosMesPercentual: 0,
  indiceReajuste: 'IGPM' as const,
  animais: 'nao-mencionar' as const,
  veiculoVisitante: 'nao-mencionar' as const,
}

export function construirPatchImovel(
  imovel: Imovel,
  padroes: Padroes | null,
  meusDados: MeusDados | null,
): Partial<Rascunho['dados']> {
  const foro =
    padroes && padroes.foro.cidade.trim() !== ''
      ? padroes.foro
      : { cidade: imovel.endereco.cidade, uf: imovel.endereco.uf }

  return {
    imovel,
    aluguelCentavos: imovel.aluguelReferenciaCentavos,
    prazoMeses: padroes?.prazoMeses ?? PADRAO_DE_FABRICA.prazoMeses,
    diaVencimento: padroes?.diaVencimento ?? PADRAO_DE_FABRICA.diaVencimento,
    multaAtrasoPercentual:
      padroes?.multaAtrasoPercentual ?? PADRAO_DE_FABRICA.multaAtrasoPercentual,
    jurosMesPercentual: padroes?.jurosMesPercentual ?? PADRAO_DE_FABRICA.jurosMesPercentual,
    indiceReajuste: padroes?.indiceReajuste ?? PADRAO_DE_FABRICA.indiceReajuste,
    regrasEfetivas: {
      animais: padroes?.animais ?? PADRAO_DE_FABRICA.animais,
      veiculoVisitante: padroes?.veiculoVisitante ?? PADRAO_DE_FABRICA.veiculoVisitante,
      limiteMoradores: padroes?.limiteMoradores,
      foro,
    },
    cidadeAssinatura: meusDados?.cidadeAssinatura ?? imovel.endereco.cidade,
  }
}

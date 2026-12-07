/**
 * Leitura/gravação pequena do `Rascunho` do assistente (RF-12) — cada passo mescla só a seção
 * que terminou (nunca o `Rascunho` inteiro à mão), para o "ao sair de campo válido" e o
 * "ao avançar" caírem na mesma função. Zero regra de negócio aqui: só o par merge+gravar.
 */
import type { Rascunho, Store } from '../../../armazenamento/esquema'
import { gravar, type ResultadoGravar } from '../../../armazenamento/store'

export function rascunhoOuNovo(store: Store): Rascunho {
  return store.rascunho ?? { passoAtual: 1, dados: {} }
}

/**
 * Dados do rascunho que entram no contrato gerado: tudo, menos `dataAssinatura`. Contrato novo
 * não traz data (`docs/UX.md` §7), mas um rascunho feito antes desta regra, ou vindo de um
 * arquivo importado, ainda pode ter uma — ela não pode ir para o papel nem para o snapshot.
 */
export function dadosParaGerar(dados: Rascunho['dados']): Rascunho['dados'] {
  const copia = { ...dados }
  delete copia.dataAssinatura
  return copia
}

/** Mescla `patch` nos dados do rascunho atual e grava, sem mudar `passoAtual` (autosave ao sair
 * de um campo válido, UX/decisão RF-12 — a pessoa ainda não clicou "Continuar"). */
export function mesclarDadosRascunho(
  store: Store,
  patch: Partial<Rascunho['dados']>,
): ResultadoGravar {
  const atual = rascunhoOuNovo(store)
  return gravar({ ...store, rascunho: { ...atual, dados: { ...atual.dados, ...patch } } })
}

/** Avança de passo: mescla o patch final da seção e grava `passoAtual` junto. */
export function avancarPasso(
  store: Store,
  proximoPasso: number,
  patch: Partial<Rascunho['dados']>,
): ResultadoGravar {
  const atual = rascunhoOuNovo(store)
  return gravar({
    ...store,
    rascunho: { passoAtual: proximoPasso, dados: { ...atual.dados, ...patch } },
  })
}

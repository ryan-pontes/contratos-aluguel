/**
 * Hook `useStore()` sobre `assinar`/`obterSnapshot` (`armazenamento/store.ts`), no mesmo molde
 * de `useSyncExternalStore` que o módulo já foi desenhado para alimentar (story 04). Nenhuma
 * tela chama `gravar` direto — cada mudança pequena e nomeada vive aqui como função exportada,
 * para o caminho "ler → validar → gravar" não se espalhar pelos componentes.
 */
import { useSyncExternalStore } from 'react'
import { assinar, obterSnapshot, gravar, type ResultadoGravar } from '../armazenamento/store'
import type {
  ContratoDados,
  ContratoGerado,
  Imovel,
  MeusDados,
  Padroes,
  Rascunho,
  Store,
} from '../armazenamento/esquema'

/** Snapshot reativo do Store — o componente re-renderiza a cada `gravar()` bem-sucedido. */
export function useStore(): Store {
  return useSyncExternalStore(assinar, obterSnapshot)
}

/** Descarta o rascunho em andamento (UX §10 "Rascunho recuperado" → "Começar um novo"). */
export function descartarRascunho(store: Store): ResultadoGravar {
  return gravar({ ...store, rascunho: null })
}

/** Grava "Meus dados" (UX §2, cards "Dono(s) do imóvel" + "Como você recebe o aluguel") —
 * `meusDados` chega aqui já validado pelo chamador (`meusDadosSchema.safeParse`); `gravar()`
 * confere de novo antes de escrever, por isso o resultado ainda pode ser `GravacaoInvalida`. */
export function salvarMeusDados(store: Store, meusDados: MeusDados): ResultadoGravar {
  return gravar({ ...store, meusDados })
}

/** Grava "Condições padrão" (UX §2, card "Condições padrão") — pré-preenche o assistente,
 * nunca contratos já gerados (`ContratoGerado` guarda sua própria cópia em `dados`). */
export function salvarPadroes(store: Store, padroes: Padroes): ResultadoGravar {
  return gravar({ ...store, padroes })
}

/** Grava "Meus imóveis" (UX §3) — adicionar/editar grava a lista inteira já com o item
 * alterado; remover (UX §3 "só ele sai da lista para novos contratos") nunca toca em
 * `Store.contratos`, cada `ContratoGerado.dados.imovel` guarda sua própria cópia. */
export function salvarImoveis(store: Store, imoveis: Imovel[]): ResultadoGravar {
  return gravar({ ...store, imoveis })
}

/** Grava o snapshot gerado (UX §7, RF-07) em `Store.contratos` e descarta o rascunho na mesma
 * gravação — "ao confirmar 'Sim, terminei', o rascunho é descartado" (decisão do coordenador,
 * story 10). `contrato.dados` já chega como o resultado de `contratoDadosSchema.safeParse`
 * (Zod reconstrói a árvore inteira ao analisar `z.object`/`z.array`, nunca devolve a mesma
 * referência do rascunho) — por isso o snapshot não compartilha objeto com `Padroes`/`Imovel`
 * atuais e não muda se eles mudarem depois. */
export function registrarContratoGerado(store: Store, contrato: ContratoGerado): ResultadoGravar {
  return gravar({ ...store, contratos: [...store.contratos, contrato], rascunho: null })
}

/** Inicia um rascunho novo a partir do snapshot de um `ContratoGerado` do histórico — usado por
 * "Renovar" (`passoAtual: 3`) e "Duplicar" (`passoAtual: 1`), UX §8/RF-07. Nunca lê ou altera
 * `Store.imoveis`/`Store.meusDados` atuais: copia só o que já está congelado em `dadosDoSnapshot`;
 * nunca toca no `ContratoGerado` original (histórico é read-mostly). Substitui qualquer rascunho
 * em andamento — a tela chamadora confirma com a pessoa antes, quando já existe um. */
export function iniciarRascunhoDoHistorico(
  store: Store,
  dadosDoSnapshot: ContratoDados,
  passoAtual: number,
): ResultadoGravar {
  // A data de assinatura do contrato de origem não passa para o contrato novo (`docs/UX.md` §7).
  const dados: Rascunho['dados'] = { ...dadosDoSnapshot }
  delete dados.dataAssinatura
  return gravar({ ...store, rascunho: { passoAtual, dados } })
}

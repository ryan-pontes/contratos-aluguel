/**
 * Tela "Meus dados" (`docs/UX.md` §2) — três cards independentes, cada um salvando isoladamente
 * ao sair do campo (nunca formulário único, nunca botão "Salvar"): "Dono(s) do imóvel", "Como
 * você recebe o aluguel" (as duas no mesmo documento do esquema, `meusDadosSchema`) e "Condições
 * padrão" (`padroesSchema`, 2 sub-cards).
 *
 * Primeiro preenchimento guiado (`docs/UX.md` §1: "Preencher agora" → Meus dados → Imóveis →
 * Home): quem chega aqui sem nenhum dos dois documentos ainda salvos é levado para "Meus
 * imóveis" assim que os dois ficarem completos — sem isso, a pessoa teria que lembrar de ir lá
 * sozinha. Quem já tinha os dois (está só editando) nunca é redirecionado.
 */
import { useEffect, useRef } from 'react'
import Layout from '../../componentes/Layout'
import { navegarPara } from '../../navegacao'
import { useStore } from '../../useStore'
import CardCondicoesPadrao from './CardCondicoesPadrao'
import CardDonos from './CardDonos'
import CardRecebimento from './CardRecebimento'
import { useRascunhoMeusDados } from './useRascunhoMeusDados'
import { useRascunhoPadroes } from './useRascunhoPadroes'

export default function MeusDados() {
  const store = useStore()
  const donos = useRascunhoMeusDados(store, store.meusDados)
  const padroes = useRascunhoPadroes(store, store.padroes)

  const modoGuiadoRef = useRef(store.meusDados === null && store.padroes === null)

  useEffect(() => {
    if (!modoGuiadoRef.current) return
    if (donos.completo && padroes.completo) {
      navegarPara('imoveis')
    }
  }, [donos.completo, padroes.completo])

  return (
    <Layout titulo="Meus dados">
      <div className="flex flex-col gap-6">
        <CardDonos rascunho={donos} />
        <CardRecebimento rascunho={donos} />
        <CardCondicoesPadrao rascunho={padroes} />
      </div>
    </Layout>
  )
}

import { useEffect, type ReactNode } from 'react'
import AntesDeComecar from './ui/paginas/AntesDeComecar/AntesDeComecar'
import AvisoSemArmazenamento from './ui/paginas/AvisoSemArmazenamento/AvisoSemArmazenamento'
import AvisoVersaoFutura from './ui/paginas/AvisoVersaoFutura/AvisoVersaoFutura'
import CopiaDeSeguranca from './ui/paginas/CopiaDeSeguranca/CopiaDeSeguranca'
import Home from './ui/paginas/Home/Home'
import Imoveis from './ui/paginas/Imoveis/Imoveis'
import MeusDados from './ui/paginas/MeusDados/MeusDados'
import ModoRevisao from './ui/paginas/ModoRevisao/ModoRevisao'
import Passo1Imovel from './ui/paginas/Assistente/Passo1Imovel'
import Passo2Inquilino from './ui/paginas/Assistente/Passo2Inquilino'
import Passo3DatasValores from './ui/paginas/Assistente/Passo3DatasValores'
import Passo4Garantia from './ui/paginas/Assistente/Passo4Garantia'
import Passo5Conferir from './ui/paginas/Assistente/Passo5Conferir'
import Passo6Gerar from './ui/paginas/Assistente/Passo6Gerar'
import Historico from './ui/paginas/Historico/Historico'
import { navegarPara, useRota, type NomeRota } from './ui/navegacao'
import { obterSituacao } from './armazenamento/store'
import { useStore } from './ui/useStore'

/**
 * Tabela das 13 rotas registradas em `ui/navegacao.ts` — as 10 telas do mapa de UX (Antes de
 * começar, Home, Meus dados, Meus imóveis, os 6 passos do assistente) mais Histórico e Cópia de
 * segurança, mais `revisao` (ferramenta interna, story 05 ponto 8).
 *
 * No module scope (não dentro de `App`): cada `render()` sempre devolve elemento do mesmo tipo
 * de componente para a mesma rota, então troca de rota é a única coisa que remonta a tela
 * (dispara o foco/título de `useFocoDeRota`) — recriar esta tabela a cada render de `App`
 * não causaria esse bug aqui (não é usada como tipo de componente, só chamada direta), mas
 * fica em module scope por ser dado estático, não comportamento de render.
 */
const ROTAS: Record<NomeRota, { render: () => ReactNode }> = {
  'antes-de-comecar': { render: () => <AntesDeComecar /> },
  home: { render: () => <Home /> },
  'meus-dados': { render: () => <MeusDados /> },
  imoveis: { render: () => <Imoveis /> },
  'contrato/imovel': { render: () => <Passo1Imovel /> },
  'contrato/inquilino': { render: () => <Passo2Inquilino /> },
  'contrato/datas-valores': { render: () => <Passo3DatasValores /> },
  'contrato/garantia': { render: () => <Passo4Garantia /> },
  'contrato/conferir': { render: () => <Passo5Conferir /> },
  'contrato/gerar': { render: () => <Passo6Gerar /> },
  historico: { render: () => <Historico /> },
  'copia-de-seguranca': { render: () => <CopiaDeSeguranca /> },
  revisao: { render: () => <ModoRevisao /> },
}

function App() {
  const rotaDoHash = useRota()
  const store = useStore()
  const situacao = obterSituacao()

  const rotaInicial: NomeRota = store.meusDados ? 'home' : 'antes-de-comecar'
  // "Antes de começar" é a tela de quem ainda não tem dados. Com dados salvos, o endereço
  // antigo (favorito, aba que ficou aberta) abriria as boas-vindas com "Preencher agora", como
  // se nada tivesse sido cadastrado.
  const boasVindasSemMotivo = rotaDoHash === 'antes-de-comecar' && store.meusDados !== null
  const rotaEfetiva: NomeRota =
    rotaDoHash === null || boasVindasSemMotivo ? rotaInicial : rotaDoHash

  // Hash vazio (primeira abertura, sem navegação explícita ainda): grava a decisão de
  // `rotaEfetiva` no próprio hash, sem criar entrada de histórico — depois disso, Voltar do
  // navegador já tem uma rota real para voltar. Em `useEffect` (não durante o render): chamar
  // `navegarPara` síncrono aqui dispararia `notificar()` e re-renderizaria outros assinantes
  // no meio do render deste componente.
  useEffect(() => {
    if (rotaDoHash === null || boasVindasSemMotivo) {
      navegarPara(rotaEfetiva, { substituir: true })
    }
  }, [rotaDoHash, rotaEfetiva, boasVindasSemMotivo])

  if (situacao.tipo === 'indisponivel') {
    return <AvisoSemArmazenamento />
  }
  if (situacao.tipo === 'versao-futura') {
    return <AvisoVersaoFutura />
  }

  return <>{ROTAS[rotaEfetiva].render()}</>
}

export default App

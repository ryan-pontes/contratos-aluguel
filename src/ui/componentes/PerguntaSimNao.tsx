/**
 * Pergunta sim/não (UX §2, ex.: "Tem um segundo dono do imóvel com você?") — `EscolhaEmBotoes`
 * com as opções "Sim" e "Não": mesmo `radiogroup`, mesma navegação por setas e mesmo erro.
 */
import EscolhaEmBotoes from './EscolhaEmBotoes'

export interface PerguntaSimNaoProps {
  rotulo: string
  valor: boolean | null
  aoMudar: (valor: boolean) => void
  erro?: string
}

const OPCOES = [
  { valor: true, rotulo: 'Sim' },
  { valor: false, rotulo: 'Não' },
] as const

export default function PerguntaSimNao({ rotulo, valor, aoMudar, erro }: PerguntaSimNaoProps) {
  return (
    <EscolhaEmBotoes rotulo={rotulo} opcoes={OPCOES} valor={valor} aoMudar={aoMudar} erro={erro} />
  )
}

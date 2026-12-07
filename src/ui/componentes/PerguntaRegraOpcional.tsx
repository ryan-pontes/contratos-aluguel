/**
 * Regra que o contrato só escreve se o dono quiser (animais, veículo de visitante): "Não
 * incluir" deixa o contrato calado sobre o assunto, "Proibir" e "Permitir" escrevem a regra.
 * Textos em `docs/UX.md` §11 ("Regras opcionais").
 */
import type { RegraOpcional } from '../../armazenamento/esquema'
import EscolhaEmBotoes from './EscolhaEmBotoes'

const OPCOES: readonly { valor: RegraOpcional; rotulo: string }[] = [
  { valor: 'nao-mencionar', rotulo: 'Não incluir' },
  { valor: 'proibido', rotulo: 'Proibir' },
  { valor: 'permitido', rotulo: 'Permitir' },
]

export interface PerguntaRegraOpcionalProps {
  rotulo: string
  valor: RegraOpcional
  aoMudar: (valor: RegraOpcional) => void
}

export default function PerguntaRegraOpcional({
  rotulo,
  valor,
  aoMudar,
}: PerguntaRegraOpcionalProps) {
  return <EscolhaEmBotoes rotulo={rotulo} opcoes={OPCOES} valor={valor} aoMudar={aoMudar} />
}
